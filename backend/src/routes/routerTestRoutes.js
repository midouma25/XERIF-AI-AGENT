import express from 'express';
import { modelRouter } from '../core/router/ModelRouter.js';

const router = express.Router();

router.get('/status', async (req, res) => {
  try {
    const status = await modelRouter.getSystemStatus();
    res.json({ success: true, status });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/mode', (req, res) => {
  try {
    const { mode } = req.body;
    const activeMode = modelRouter.setMode(mode);
    res.json({ success: true, activeMode });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.post('/test', async (req, res) => {
  try {
    const {
      prompt = 'اكتب دالة بايثون سريعة لحساب أعداد فيبوناتشي وأعد النتيجة بصيغة JSON.',
      taskType = 'coding',
      modeOverride = null,
      jsonMode = false,
    } = req.body;

    const systemPrompt = jsonMode
      ? 'You are XERIF-AI AGENT. Respond strictly in valid JSON with keys: "language", "code", "explanation_ar".'
      : 'You are XERIF-AI AGENT, an elite bilingual AI coding assistant.';

    const result = await modelRouter.generate({
      systemPrompt,
      messages: [{ role: 'user', content: prompt }],
      taskType,
      modeOverride,
      jsonMode,
      requiredJsonKeys: jsonMode ? ['language', 'code', 'explanation_ar'] : [],
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;