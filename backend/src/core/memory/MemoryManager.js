import { isDatabaseConnected } from '../../config/db.js';
import { Conversation } from './models/Conversation.js';
import { EpisodicMemory } from './models/EpisodicMemory.js';
import { localVectorStore } from './LocalVectorStore.js';
import { modelRouter } from '../router/ModelRouter.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DEFAULT_USER_WORKSPACE = path.resolve(__dirname, '../../../../workspace');

// إنشاء المجلد تلقائياً إن لم يكن موجوداً
fs.mkdirSync(DEFAULT_USER_WORKSPACE, { recursive: true });
export class MemoryManager {
  constructor() {
    this.fallbackConversations = new Map();
    this.fallbackFacts = new Map();
  }

  async generateSmartArabicTitle(sampleText) {
    const cleanInput = String(sampleText || '')
      .replace(/^You said\s*/i, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 600);

    if (!cleanInput) return 'محادثة جديدة';

    try {
      const res = await modelRouter.generate({
        systemPrompt:
          'أنت مولد عناوين محادثات ذكي. لخص موضوع النص التالي في عنوان عربي احترافي موجز من 3 إلى 5 كلمات فقط بدون علامات تنصيص أو نقاط أو مقدمات.',
        messages: [{ role: 'user', content: cleanInput }],
        taskType: 'fast',
        temperature: 0.2,
        maxTokens: 60,
      });
      const generated = (res.text || '')
        .replace(/["'«».*#:]/g, '')
        .replace(/\n+/g, ' ')
        .trim();
      if (generated && generated.length >= 3 && generated.length <= 65) {
        return generated;
      }
    } catch {
      // احتياطي نظيف في حال تعذر التوليد
    }

    return cleanInput.slice(0, 42);
  }

  async getOrCreateConversation(sessionId, activeWorkspace = process.cwd()) {
    if (isDatabaseConnected()) {
      let conv = await Conversation.findOne({ sessionId });
      if (!conv) {
        conv = await Conversation.create({ sessionId, activeWorkspace, isPinned: false, messages: [] });
      }
      return conv;
    }

    if (!this.fallbackConversations.has(sessionId)) {
      this.fallbackConversations.set(sessionId, {
        sessionId,
        title: 'محادثة جديدة',
        isPinned: false,
        activeWorkspace,
        messages: [],
        updatedAt: new Date(),
      });
    }
    return this.fallbackConversations.get(sessionId);
  }

  async appendMessage(sessionId, messageObj) {
    const conv = await this.getOrCreateConversation(sessionId);
    const isFirstUserTurn =
      conv.messages.filter((m) => m.role === 'user').length === 0 && messageObj.role === 'user';

    if (isDatabaseConnected()) {
      conv.messages.push(messageObj);
      await conv.save();
    } else {
      conv.messages.push({ ...messageObj, timestamp: new Date() });
      conv.updatedAt = new Date();
    }

    // توليد عنوان عربي ذكي تلقائي عند أول رسالة للمستخدم دون تعطيل الاستجابة
    if (isFirstUserTurn && (!conv.title || conv.title === 'محادثة جديدة' || conv.title === 'محادثة محلية')) {
      this.generateSmartArabicTitle(messageObj.content)
        .then((smartTitle) => this.updateConversation(sessionId, { title: smartTitle }))
        .catch(() => {});
    }

    return conv;
  }

  async updateConversation(sessionId, updates = {}) {
    const allowed = {};
    if (typeof updates.title === 'string' && updates.title.trim()) {
      allowed.title = updates.title.trim().slice(0, 80);
    }
    if (typeof updates.isPinned === 'boolean') {
      allowed.isPinned = updates.isPinned;
    }
    if (typeof updates.activeWorkspace === 'string' && updates.activeWorkspace.trim()) {
      allowed.activeWorkspace = updates.activeWorkspace.trim();
    }

    if (isDatabaseConnected()) {
      const updated = await Conversation.findOneAndUpdate(
        { sessionId },
        { $set: allowed },
        { new: true }
      ).lean();
      return updated;
    }

    const conv = await this.getOrCreateConversation(sessionId);
    Object.assign(conv, allowed, { updatedAt: new Date() });
    return conv;
  }

  async deleteConversation(sessionId) {
    if (isDatabaseConnected()) {
      await Conversation.deleteOne({ sessionId });
    } else {
      this.fallbackConversations.delete(sessionId);
    }
    localVectorStore.removeBySource(`shared_chat:${sessionId}`);
    return { deleted: true, sessionId };
  }

  async truncateConversationFromIndex(sessionId, fromIndex) {
    const conv = await this.getOrCreateConversation(sessionId);
    const safeIndex = Math.max(0, Number(fromIndex) || 0);
    conv.messages = conv.messages.slice(0, safeIndex);

    if (isDatabaseConnected()) {
      await conv.save();
    } else {
      conv.updatedAt = new Date();
    }
    return conv;
  }

  async exportConversation(sessionId, format = 'md') {
    const conv = await this.getOrCreateConversation(sessionId);
    if (format === 'json') {
      return {
        filename: `${sessionId}.json`,
        mimeType: 'application/json; charset=utf-8',
        content: JSON.stringify(conv, null, 2),
      };
    }

    const header = `# ${conv.title || sessionId}\n\n- **معرّف الجلسة:** \`${conv.sessionId}\`\n- **مسار العمل:** \`${conv.activeWorkspace}\`\n\n---\n\n`;
    const body = (conv.messages || [])
      .map((m) => `### ${m.role === 'user' ? '👤 المستخدم' : '🤖 XERIF-AI AGENT'}\n\n${m.content}`)
      .join('\n\n---\n\n');

    return {
      filename: `${(conv.title || sessionId).replace(/[\\/:*?"<>|]/g, '_')}.md`,
      mimeType: 'text/markdown; charset=utf-8',
      content: header + body,
    };
  }

  async getRecentHistory(sessionId, limit = 12) {
    const conv = await this.getOrCreateConversation(sessionId);
    return conv.messages.slice(-limit).map((m) => ({
      role: m.role,
      content: m.content,
    }));
  }

  async listConversations(limit = 50) {
    if (isDatabaseConnected()) {
      return Conversation.find(
        {},
        { sessionId: 1, title: 1, isPinned: 1, activeWorkspace: 1, updatedAt: 1 }
      )
        .sort({ isPinned: -1, updatedAt: -1 })
        .limit(limit)
        .lean();
    }
    return Array.from(this.fallbackConversations.values())
      .map(({ sessionId, title, isPinned, activeWorkspace, updatedAt, messages }) => ({
        sessionId,
        title,
        isPinned: Boolean(isPinned),
        activeWorkspace,
        updatedAt,
        snippet: (messages?.[0]?.content || '').slice(0, 120),
      }))
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, limit);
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

  async getTopEpisodicFacts(limit = 15) {
    if (isDatabaseConnected()) {
      return EpisodicMemory.find({}).sort({ importance: -1, updatedAt: -1 }).limit(limit).lean();
    }
    return Array.from(this.fallbackFacts.values())
      .sort((a, b) => b.importance - a.importance)
      .slice(0, limit);
  }

  async semanticSearch(query, topK = 5) {
    try {
      return await localVectorStore.search(query, { topK, minScore: 0.25 });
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