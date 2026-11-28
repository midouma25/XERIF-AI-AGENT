import express from 'express';
import { agentLoop } from '../core/agent/AgentLoop.js';
import { toolRegistry } from '../core/agent/ToolRegistry.js';
import { memoryManager } from '../core/memory/MemoryManager.js';
import { CodebaseIndexer } from '../core/memory/CodebaseIndexer.js';
import { localVectorStore } from '../core/memory/LocalVectorStore.js';
import { sharedChatReaderTool } from '../tools/sharedChatReaderTool.js';
import { fsManagerTool } from '../tools/fsManagerTool.js';
import { modelRouter } from '../core/router/ModelRouter.js';
import { SettingsVault } from '../core/automation/SettingsVault.js';
import { ConversationExportService } from '../services/conversationExportService.js';



const router = express.Router();

router.post('/chat', async (req, res) => {
  try {
    const {
      sessionId = 'default-session',
      message,
      taskType = 'reasoning',
      modeOverride = null,
      autoApproveDestructive = false,
      images = [],
    } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, error: 'Message is required.' });
    }

    const result = await agentLoop.run({
      sessionId,
      userMessage: message,
      taskType,
      modeOverride,
      autoApproveDestructive,
      images,
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/stream', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendSSE = (data) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const {
      sessionId = 'default-session',
      message,
      taskType = 'reasoning',
      modeOverride = null,
      autoApproveDestructive = false,
      images = [],
    } = req.body;

    if (!message || !message.trim()) {
      sendSSE({ type: 'error', error: 'Message is required.' });
      return res.end();
    }

    await agentLoop.run({
      sessionId,
      userMessage: message,
      taskType,
      modeOverride,
      autoApproveDestructive,
      images,
      onEvent: (eventPayload) => sendSSE(eventPayload),
    });

    res.end();
  } catch (error) {
    sendSSE({ type: 'error', error: error.message });
    res.end();
  }
});

// الإيقاف الفوري للتوليد وحلقة الوكيل
router.post('/stop', (req, res) => {
  const { sessionId } = req.body;
  const result = agentLoop.abortSession(sessionId);
  res.json({ success: true, ...result });
});

router.post('/approve', async (req, res) => {
  try {
    const { approvalId, approved } = req.body;
    const result = await agentLoop.resolveApproval({ approvalId, approved: Boolean(approved) });
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.post('/prompt-enhance', async (req, res) => {
  try {
    const { draft, sessionId } = req.body;
    if (!draft || !String(draft).trim()) {
      return res.status(400).json({ success: false, error: 'Draft prompt is required.' });
    }

    let sessionContext = '';
    if (sessionId) {
      const conv = await memoryManager.getOrCreateConversation(sessionId);
      const recentFiles = (conv.messages || [])
        .flatMap((m) => m.executionSteps || [])
        .filter((s) => s.toolName === 'fs_manager' && s.toolOutput?.path)
        .map((s) => s.toolOutput.path);

      if (recentFiles.length > 0) {
        sessionContext = `\nالملفات الموجودة حالياً في مساحة عمل الجلسة: ${Array.from(new Set(recentFiles)).join(', ')}`;
      }
    }

    const result = await modelRouter.generate({
      systemPrompt: `أنت مهندس برمجيات خبير تصوغ أوامر تنفيذية دقيقة لوكيل برمجة مستقل.
حوّل طلب المستخدم إلى مواصفات برمجية مركزة ومباشرة (أقل من 140 كلمة) وفق القواعد التالية:
- اذكر الملفات المطلوب إنشاؤها أو تعديلها بالاسم الدقيق فقط (بدون طلب تقارير تحليلية أو README.md إلا إذا طلب المستخدم ذلك).
- حدد المتطلبات الوظيفية والتقنية في نقاط قصيرة واضحة.
- أعد النص المحسّن فقط بنفس لغة المستخدم بدون أي مقدمات.${sessionContext}`,
      messages: [{ role: 'user', content: String(draft).trim() }],
      taskType: 'fast',
      modeOverride: 'cloud',
      temperature: 0.25,
      maxTokens: 512,
      allowTextFallback: true,
    });

    const enhancedPrompt = (result?.text || String(draft)).trim();
    return res.json({ success: true, enhancedPrompt });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});



router.get('/tools', (req, res) => {
  res.json({ success: true, tools: toolRegistry.listTools() });
});

// إدارة الجلسات الكاملة (قائمة، عرض، تعديل/تثبيت، حذف، تصدير، اقتطاع)
router.get('/conversations', async (req, res) => {
  const list = await memoryManager.listConversations();
  res.json({ success: true, conversations: list });
});

router.get('/conversations/:sessionId', async (req, res) => {
  const conv = await memoryManager.getOrCreateConversation(req.params.sessionId);
  res.json({ success: true, conversation: conv });
});

router.patch('/conversations/:sessionId', async (req, res) => {
  try {
    const updated = await memoryManager.updateConversation(req.params.sessionId, req.body);
    res.json({ success: true, conversation: updated });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.delete('/conversations/:sessionId', async (req, res) => {
  try {
    const result = await memoryManager.deleteConversation(req.params.sessionId);
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// استبدل مسار GET /conversations/:sessionId/export الحالي بهذا:

router.get('/conversations/:sessionId/export', async (req, res) => {
  try {
    const format = String(req.query.format || 'gemini_zip');
    const includeSteps = req.query.includeSteps !== 'false';
    const scope = String(req.query.scope || 'single');

    const exported = await ConversationExportService.exportSession(req.params.sessionId, {
      format,
      includeSteps,
      scope,
    });

    if (exported.isBinary) {
      res.setHeader('Content-Type', exported.mimeType);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename*=UTF-8''${encodeURIComponent(exported.filename)}`
      );
      return res.send(exported.buffer);
    }

    return res.json({ success: true, ...exported });
  } catch (error) {
    return res.status(400).json({ success: false, error: error.message });
  }
});

router.post('/conversations/:sessionId/truncate', async (req, res) => {
  try {
    const { fromIndex } = req.body;
    const conv = await memoryManager.truncateConversationFromIndex(req.params.sessionId, fromIndex);
    res.json({ success: true, conversation: conv });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// إدارة الذاكرة الدلالية والمتجهات
router.post('/memory/fact', async (req, res) => {
  try {
    const saved = await memoryManager.saveEpisodicFact(req.body);
    res.json({ success: true, fact: saved });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.get('/memory/facts', async (req, res) => {
  const facts = await memoryManager.getTopEpisodicFacts(30);
  res.json({ success: true, facts, vectorStats: localVectorStore.getStats() });
});

router.get('/memory/vectors', async (req, res) => {
  await localVectorStore.init();
  const q = String(req.query.q || '').trim();
  if (q) {
    const matches = await localVectorStore.search(q, { topK: 15, minScore: 0.15 });
    return res.json({ success: true, chunks: matches });
  }
  const latest = localVectorStore.documents
    .slice(-25)
    .reverse()
    .map(({ id, source, chunkIndex, content, metadata }) => ({ id, source, chunkIndex, content, metadata }));
  res.json({ success: true, chunks: latest });
});

router.delete('/memory/vectors/:id', async (req, res) => {
  await localVectorStore.init();
  const targetId = decodeURIComponent(req.params.id);
  const before = localVectorStore.documents.length;
  localVectorStore.documents = localVectorStore.documents.filter((d) => d.id !== targetId);
  await localVectorStore.persistNow();
  res.json({ success: true, removed: before - localVectorStore.documents.length });
});

router.post('/memory/index-codebase', async (req, res) => {
  try {
    const { directoryPath } = req.body;
    if (!directoryPath) {
      return res.status(400).json({ success: false, error: 'directoryPath is required.' });
    }
    const stats = await CodebaseIndexer.indexDirectory(directoryPath);
    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});


router.post('/conversations/import-file', async (req, res) => {
  try {
    const filename = String(req.body?.filename || 'imported_chat.md');
    let rawContent = req.body?.content;

    // فك تغليف كائن PowerShell 5.1 ({ value: "...", PSPath: "..." })
    if (rawContent && typeof rawContent === 'object' && typeof rawContent.value === 'string') {
      rawContent = rawContent.value;
    }

    let parsedBundle = null;
    let textContent = '';

    if (rawContent && typeof rawContent === 'object') {
      parsedBundle = rawContent;
      textContent = JSON.stringify(rawContent);
    } else {
      textContent = String(rawContent ?? '');
    }

    if (!textContent.trim()) {
      return res.status(400).json({ success: false, error: 'محتوى الملف فارغ.' });
    }

    if (!parsedBundle && filename.endsWith('.json')) {
      try {
        parsedBundle = JSON.parse(textContent);
      } catch {
        // يُعامل كنص عادي إذا لم يكن JSON صالحاً
      }
    }

    const newSessionId = `imported_${Date.now()}`;
    await memoryManager.getOrCreateConversation(newSessionId);
    const title = parsedBundle?.title || `ملف مستورد: ${filename.replace(/\.[^.]+$/, '')}`;

    if (Array.isArray(parsedBundle?.messages) && parsedBundle.messages.length > 0) {
      for (const msg of parsedBundle.messages) {
        await memoryManager.appendMessage(newSessionId, {
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: msg.content,
        });
      }
    } else {
      await memoryManager.appendMessage(newSessionId, {
        role: 'user',
        content: `[سجل محادثة مستورد من الملف: ${filename}]\n\n${textContent.slice(0, 30000)}`,
      });
    }

    await memoryManager.updateConversation(newSessionId, { title });
    const updatedConv = await memoryManager.getOrCreateConversation(newSessionId);

    return res.json({ success: true, importedSessionId: newSessionId, conv: updatedConv });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});


// حفظ كود من لوحة الأكواد مباشرة إلى القرص
router.post('/write-artifact', async (req, res) => {
  try {
    const { targetPath, content } = req.body;
    const result = await fsManagerTool.execute({ operation: 'write_file', targetPath, content });
    res.json({ success: true, result });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// استيراد رابط محادثة مُشاركة
router.post('/import-shared-chat', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ success: false, error: 'URL is required.' });
    }
    const result = await sharedChatReaderTool.execute({ url, importAsSession: true });
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// خزنة الإعدادات ومفاتيح API
router.get('/settings', async (req, res) => {
  const settings = await SettingsVault.getSettings();
  res.json({ success: true, settings });
});

router.post('/settings', async (req, res) => {
  try {
    const settings = await SettingsVault.updateSettings(req.body);
    res.json({ success: true, settings });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

export default router;