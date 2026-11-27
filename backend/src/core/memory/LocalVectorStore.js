import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { modelRouter } from '../router/ModelRouter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_DIR = path.resolve(__dirname, '../../../vector_store');
const STORE_FILE = path.join(STORE_DIR, 'xerif_vectors.json');

const STOP_WORDS = new Set([
  'في', 'من', 'عن', 'على', 'إلى', 'حول', 'أو', 'و', 'ما', 'هي', 'هو', 'لي', 'لخّص', 'لخص',
  'ابحث', 'ذاكرتك', 'الدلالية', 'المحادثة', 'المستوردة', 'الخلاصة', 'التي', 'توصلت', 'إليها',
  'the', 'and', 'for', 'with', 'about', 'from', 'into', 'summary', 'imported', 'conversation',
]);

export class LocalVectorStore {
  constructor() {
    this.documents = [];
    this.fileHashes = {};
    this.initialized = false;
    this.saveTimer = null;
  }

  async init() {
    if (this.initialized) return;
    try {
      await fs.mkdir(STORE_DIR, { recursive: true });
      const raw = await fs.readFile(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      this.documents = Array.isArray(parsed.documents) ? parsed.documents : [];
      this.fileHashes = parsed.fileHashes || {};
      console.log(`🧠 [XERIF-AI VectorStore]: تم تحميل ${this.documents.length} قطعة معرفية مفهرسة محلياً.`);
    } catch {
      this.documents = [];
      this.fileHashes = {};
      await this.persistNow();
    }
    this.initialized = true;
  }

  schedulePersist() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.persistNow().catch((err) => console.error('[XERIF-AI VectorStore] Save error:', err.message));
    }, 1000);
  }

  async persistNow() {
    await fs.mkdir(STORE_DIR, { recursive: true });
    const payload = JSON.stringify({
      system: 'XERIF-AI AGENT',
      version: 1,
      updatedAt: new Date().toISOString(),
      fileHashes: this.fileHashes,
      documents: this.documents,
    });
    await fs.writeFile(STORE_FILE, payload, 'utf-8');
  }

  static computeHash(text) {
    return crypto.createHash('sha256').update(text).digest('hex');
  }

  static cosineSimilarity(vecA, vecB) {
    if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
      dot += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    const denom = Math.sqrt(normA) * Math.sqrt(normB);
    return denom === 0 ? 0 : dot / denom;
  }

  static computeLexicalScore(query, content) {
    const tokens = query
      .toLowerCase()
      .split(/[\s,.;:!?()[\]{}"'`/\\-]+/)
      .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

    if (tokens.length === 0) return 0;
    const lowerContent = content.toLowerCase();
    let hits = 0;
    for (const token of tokens) {
      if (lowerContent.includes(token)) hits++;
    }
    return hits / tokens.length;
  }

  isSourceUnchanged(source, fullContentHash) {
    return this.fileHashes[source] === fullContentHash;
  }

  setSourceHash(source, fullContentHash) {
    this.fileHashes[source] = fullContentHash;
  }

  removeBySource(source) {
    this.documents = this.documents.filter((doc) => doc.source !== source);
    delete this.fileHashes[source];
    this.schedulePersist();
  }

  async upsertChunk({ source, chunkIndex = 0, content, metadata = {} }) {
    await this.init();
    const cleanText = content.trim();
    if (!cleanText) return null;

    const hash = LocalVectorStore.computeHash(cleanText);
    const id = `${source}::${chunkIndex}`;
    const existing = this.documents.find((d) => d.id === id);

    if (existing && existing.hash === hash) {
      return existing;
    }

    const embedding = await modelRouter.createEmbedding(cleanText);
    const record = {
      id,
      source,
      chunkIndex,
      content: cleanText,
      hash,
      metadata,
      embedding,
      updatedAt: new Date().toISOString(),
    };

    if (existing) {
      Object.assign(existing, record);
    } else {
      this.documents.push(record);
    }

    this.schedulePersist();
    return record;
  }

 async search(query, { topK = 6, minScore = 0.22, sourcePrefix = null, sourceType = 'all' } = {}) {
    await this.init();
    if (this.documents.length === 0) return [];

    const queryEmbedding = await modelRouter.createEmbedding(query, 'search_query');

    const candidates = this.documents
      .filter((doc) => {
        if (sourcePrefix && !doc.source.startsWith(sourcePrefix)) return false;
        if (sourceType && sourceType !== 'all') {
          const docType = doc.metadata?.type || (doc.source.startsWith('repo:') ? 'codebase' : 'memory');
          return docType === sourceType;
        }
        return true;
      })
      .map((doc) => {
        const semantic = LocalVectorStore.cosineSimilarity(queryEmbedding, doc.embedding);
        const lexical = LocalVectorStore.computeLexicalScore(query, doc.content);
        const docType = doc.metadata?.type || '';
        const conversationalBoost =
          sourceType === 'all' && (docType === 'shared_chat' || docType === 'episodic_fact') ? 0.08 : 0;

        const hybridScore = semantic * 0.72 + lexical * 0.28 + conversationalBoost;

        return {
          id: doc.id,
          source: doc.source,
          chunkIndex: doc.chunkIndex,
          content: doc.content,
          metadata: doc.metadata,
          score: hybridScore,
        };
      })
      .filter((item) => item.score >= minScore)
      .sort((a, b) => b.score - a.score)
      .slice(0, Math.max(topK * 2, 10));

    if (candidates.length <= 1) {
      return candidates.slice(0, topK);
    }

    try {
      const reranked = await modelRouter.rerankDocuments(
        query,
        candidates.map((c) => c.content),
        topK
      );
      return reranked.map((r) => {
        const original = candidates[r.index];
        return {
          ...original,
          score: Number((r.relevanceScore * 0.65 + original.score * 0.35).toFixed(4)),
        };
      });
    } catch {
      return candidates.slice(0, topK);
    }
  }

  getStats() {
    return {
      totalChunks: this.documents.length,
      indexedSourcesCount: Object.keys(this.fileHashes).length,
    };
  }
}

export const localVectorStore = new LocalVectorStore();