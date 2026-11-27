import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { voiceService } from '../services/voiceService.js';
import { cronSchedulerService } from '../services/cronSchedulerService.js';
import { agentLoop } from '../core/agent/AgentLoop.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOAD_DIR = path.resolve(__dirname, '../../../temp/audio_in');

const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.webm';
    cb(null, `voice_${Date.now()}${ext}`);
  },
});

const upload = multer({ storage, limits: { fileSize: 25 * 1024 * 1024 } });
const router = express.Router();

// ==========================================
// 1. مسارات محرك الصوت (Voice Companion API)
// ==========================================

// تقديم ملفات الصوت المولدة (MP3) للواجهة
router.use('/voice/audio', express.static(voiceService.getAudioOutputDirectory()));

// تحويل صوت المستخدم إلى نص فقط (Whisper STT)
router.post('/voice/transcribe', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No audio file uploaded.' });
    }
    const { language = 'auto', modelSize = 'small' } = req.body;
    const transcript = await voiceService.transcribeAudio(req.file.path, { language, modelSize });
    res.json(transcript);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// تحويل نص إلى صوت بشري مجاني (Edge-TTS)
router.post('/voice/speak', async (req, res) => {
  try {
    const { text, voice = null, rate = '+5%' } = req.body;
    const audioResult = await voiceService.synthesizeSpeech({ text, voice, rate });
    res.json(audioResult);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// محادثة صوتية متكاملة (صوت المستخدم -> تفكير الوكيل -> رد صوتي ونصي)
router.post('/voice/chat', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Audio file is required.' });
    }

    const { sessionId = 'voice-session', language = 'auto', voice = null } = req.body;

    // 1. تفريغ صوت المستخدم محلياً على كرت RTX 2060
    const stt = await voiceService.transcribeAudio(req.file.path, { language, modelSize: 'small' });

    // 2. تمرير النص إلى حلقة الوكيل المستقلة
    const agentRes = await agentLoop.run({
      sessionId,
      userMessage: stt.text,
      taskType: 'fast',
    });

    // 3. تحويل رد الوكيل إلى صوت MP3
    const tts = await voiceService.synthesizeSpeech({
      text: agentRes.response,
      voice,
    });

    res.json({
      success: true,
      userTranscript: stt.text,
      detectedLanguage: stt.language,
      agentResponse: agentRes.response,
      executionSteps: agentRes.executionSteps,
      audioUrl: tts.audioUrl,
      voiceUsed: tts.voiceUsed,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// 2. مسارات المُجدول الاستباقي (Cron Scheduler)
// ==========================================

router.get('/cron/tasks', async (req, res) => {
  const tasks = await cronSchedulerService.listTasks();
  res.json({ success: true, tasks });
});

router.post('/cron/tasks', async (req, res) => {
  try {
    const task = await cronSchedulerService.createTask(req.body);
    res.json({ success: true, task });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.post('/cron/tasks/:taskId/run', async (req, res) => {
  try {
    const result = await cronSchedulerService.executeTaskNow(req.params.taskId);
    res.json(result);
  } catch (error) {
    res.status(404).json({ success: false, error: error.message });
  }
});

router.delete('/cron/tasks/:taskId', async (req, res) => {
  try {
    const result = await cronSchedulerService.deleteTask(req.params.taskId);
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});



router.patch('/cron/tasks/:taskId/toggle', async (req, res) => {
  try {
    const task = await cronSchedulerService.toggleTask(req.params.taskId);
    res.json({ success: true, task });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});



export default router;