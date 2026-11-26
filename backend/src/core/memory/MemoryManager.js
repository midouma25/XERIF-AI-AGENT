import { isDatabaseConnected } from '../../config/db.js';
import { Conversation } from './models/Conversation.js';
import { EpisodicMemory } from './models/EpisodicMemory.js';
import { localVectorStore } from './LocalVectorStore.js';

/**
 * مدير الذاكرة الموحد (Unified Dual-Layer Memory Facade)
 * يدمج الذاكرة المهيكلة (MongoDB) مع الذاكرة الدلالية (Local Vector RAG)
 */
export class MemoryManager {
  constructor() {
    this.fallbackConversations = new Map();
    this.fallbackFacts = new Map();
  }

  async getOrCreateConversation(sessionId, activeWorkspace = process.cwd()) {
    if (isDatabaseConnected()) {
      let conv = await Conversation.findOne({ sessionId });
      if (!conv) {
        conv = await Conversation.create({ sessionId, activeWorkspace, messages: [] });
      }
      return conv;
    }

    if (!this.fallbackConversations.has(sessionId)) {
      this.fallbackConversations.set(sessionId, {
        sessionId,
        title: 'محادثة محلية',
        activeWorkspace,
        messages: [],
        updatedAt: new Date(),
      });
    }
    return this.fallbackConversations.get(sessionId);
  }

  async appendMessage(sessionId, messageObj) {
    if (isDatabaseConnected()) {
      const conv = await this.getOrCreateConversation(sessionId);
      if (conv.messages.length === 0 && messageObj.role === 'user') {
        conv.title = messageObj.content.slice(0, 60);
      }
      conv.messages.push(messageObj);
      await conv.save();
      return conv;
    }

    const conv = await this.getOrCreateConversation(sessionId);
    if (conv.messages.length === 0 && messageObj.role === 'user') {
      conv.title = messageObj.content.slice(0, 60);
    }
    conv.messages.push({ ...messageObj, timestamp: new Date() });
    conv.updatedAt = new Date();
    return conv;
  }

  async getRecentHistory(sessionId, limit = 12) {
    const conv = await this.getOrCreateConversation(sessionId);
    return conv.messages.slice(-limit).map((m) => ({
      role: m.role,
      content: m.content,
    }));
  }

  async listConversations(limit = 20) {
    if (isDatabaseConnected()) {
      return Conversation.find({}, { sessionId: 1, title: 1, activeWorkspace: 1, updatedAt: 1 })
        .sort({ updatedAt: -1 })
        .limit(limit)
        .lean();
    }
    return Array.from(this.fallbackConversations.values())
      .map(({ sessionId, title, activeWorkspace, updatedAt }) => ({
        sessionId,
        title,
        activeWorkspace,
        updatedAt,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async saveEpisodicFact({ key, content, category = 'fact', importance = 7, tags = [] }) {
    const cleanKey = key.trim().toLowerCase().replace(/\s+/g, '_');

    if (isDatabaseConnected()) {
      await EpisodicMemory.findOneAndUpdate(
        { key: cleanKey },
        { category, content, importance, tags, lastAccessedAt: new Date() },
        { upsert: true, new: true }
      );
    } else {
      this.fallbackFacts.set(cleanKey, {
        key: cleanKey,
        category,
        content,
        importance,
        tags,
        updatedAt: new Date(),
      });
    }

    try {
      await localVectorStore.upsertChunk({
        source: `memory:${category}:${cleanKey}`,
        chunkIndex: 0,
        content: `[${category.toUpperCase()}] ${key}: ${content}`,
        metadata: { type: 'episodic_fact', category, key: cleanKey, importance },
      });
    } catch (err) {
      console.warn(`[XERIF-AI MemoryManager] ⚠️ تعذر تضمين الحقيقة دلالياً: ${err.message}`);
    }

    return { saved: true, key: cleanKey, category, content };
  }

  async getTopEpisodicFacts(limit = 10) {
    if (isDatabaseConnected()) {
      return EpisodicMemory.find({}).sort({ importance: -1, updatedAt: -1 }).limit(limit).lean();
    }
    return Array.from(this.fallbackFacts.values())
      .sort((a, b) => b.importance - a.importance)
      .slice(0, limit);
  }

  async semanticSearch(query, topK = 5) {
    try {
      return await localVectorStore.search(query, { topK, minScore: 0.32 });
    } catch {
      return [];
    }
  }

  async buildAugmentedContext(sessionId, userQuery) {
    const [recentMessages, topFacts, ragMatches] = await Promise.all([
      this.getRecentHistory(sessionId, 10),
      this.getTopEpisodicFacts(8),
      this.semanticSearch(userQuery, 4),
    ]);

    let contextBlock = '';

    if (topFacts.length > 0) {
      contextBlock += '### LONG-TERM USER & PROJECT FACTS:\n';
      contextBlock += topFacts.map((f) => `- [${f.category}] ${f.key}: ${f.content}`).join('\n');
      contextBlock += '\n\n';
    }

    if (ragMatches.length > 0) {
      contextBlock += '### RELEVANT SEMANTIC MEMORY & CODEBASE SNIPPETS:\n';
      contextBlock += ragMatches
        .map((m, idx) => `[Match ${idx + 1} | Score: ${m.score.toFixed(2)} | Source: ${m.source}]\n${m.content}`)
        .join('\n---\n');
      contextBlock += '\n\n';
    }

    return {
      recentMessages,
      contextBlock: contextBlock.trim(),
      retrievedCount: ragMatches.length,
    };
  }
}

export const memoryManager = new MemoryManager();