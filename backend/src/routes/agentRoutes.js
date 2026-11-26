import express from 'express';
import { agentLoop } from '../core/agent/AgentLoop.js';
import { toolRegistry } from '../core/agent/ToolRegistry.js';
import { memoryManager } from '../core/memory/MemoryManager.js';
import { CodebaseIndexer } from '../core/memory/CodebaseIndexer.js';
import { localVectorStore } from '../core/memory/LocalVectorStore.js';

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

router.post('/approve', async (req, res) => {
  try {
    const { approvalId, approved } = req.body;
    const result = await agentLoop.resolveApproval({ approvalId, approved: Boolean(approved) });
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.get('/tools', (req, res) => {
  res.json({ success: true, tools: toolRegistry.listTools() });
});

router.get('/conversations', async (req, res) => {
  const list = await memoryManager.listConversations();
  res.json({ success: true, conversations: list });
});

router.get('/conversations/:sessionId', async (req, res) => {
  const conv = await memoryManager.getOrCreateConversation(req.params.sessionId);
  res.json({ success: true, conversation: conv });
});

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

export default router;