import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v4 as uuidv4 } from 'uuid';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BACKEND_ROOT = path.resolve(__dirname, '../..');
const PROJECT_ROOT = path.resolve(BACKEND_ROOT, '..');
const VENV_PYTHON = path.join(BACKEND_ROOT, 'venv', 'Scripts', 'python.exe');
const WHISPER_SCRIPT = path.join(BACKEND_ROOT, 'python_services', 'whisper_transcribe.py');
const WHISPER_CACHE_DIR = path.join(PROJECT_ROOT, 'models', 'whisper');
const AUDIO_OUT_DIR = path.join(PROJECT_ROOT, 'temp', 'audio_out');

export class VoiceService {
  constructor() {
    this.defaultArabicVoice = 'ar-SA-HamedNeural'; // صوت عربي رجالي واضح واحترافي
    this.defaultEnglishVoice = 'en-US-AndrewNeural';
  }

  async resolvePythonBinary() {
    try {
      await fs.access(VENV_PYTHON);
      return VENV_PYTHON;
    } catch {
      return 'python';
    }
  }

  /**
   * تنظيف النص من كتل الأكواد ورموز Markdown لكي يُنطق بسلاسة طبيعية
   */
  sanitizeTextForSpeech(rawText) {
    if (!rawText) return '';
    return rawText
      .replace(/```[\s\S]*?```/g, ' تم إرفاق الكود البرمجي في الشاشة. ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/[#>*_~|-]+/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 3500);
  }

  /**
   * تحويل ملف صوتي إلى نص محلياً عبر faster-whisper
   */
  async transcribeAudio(audioFilePath, { language = 'auto', modelSize = 'small' } = {}) {
    const pythonBin = await this.resolvePythonBinary();

    const { stdout, stderr } = await execFileAsync(
      pythonBin,
      [
        WHISPER_SCRIPT,
        '--audio',
        audioFilePath,
        '--model',
        modelSize,
        '--language',
        language,
        '--cache_dir',
        WHISPER_CACHE_DIR,
      ],
      {
        timeout: 120_000,
        maxBuffer: 1024 * 1024 * 5,
      }
    );

    const lines = stdout.trim().split(/\r?\n/);
    const lastJsonLine = lines[lines.length - 1];
    const parsed = JSON.parse(lastJsonLine);

    if (!parsed.success) {
      throw new Error(parsed.error || stderr || 'Whisper transcription failed.');
    }

    return parsed;
  }

  /**
   * تحويل النص إلى ملف صوتي MP3 مجاني عالي الجودة عبر edge-tts
   */
  async synthesizeSpeech({ text, voice = null, rate = '+5%' }) {
    const spokenText = this.sanitizeTextForSpeech(text);
    if (!spokenText) {
      throw new Error('No speakable text provided for TTS synthesis.');
    }

    await fs.mkdir(AUDIO_OUT_DIR, { recursive: true });

    // الكشف التلقائي عن اللغة لاختيار الصوت المناسب
    const hasArabic = /[\u0600-\u06FF]/.test(spokenText);
    const selectedVoice = voice || (hasArabic ? this.defaultArabicVoice : this.defaultEnglishVoice);

    const fileName = `xerif_tts_${uuidv4()}.mp3`;
    const outputPath = path.join(AUDIO_OUT_DIR, fileName);
    const pythonBin = await this.resolvePythonBinary();

    await execFileAsync(
      pythonBin,
      [
        '-m',
        'edge_tts',
        '--voice',
        selectedVoice,
        '--rate',
        rate,
        '--text',
        spokenText,
        '--write-media',
        outputPath,
      ],
      { timeout: 45_000 }
    );

    return {
      success: true,
      fileName,
      filePath: outputPath,
      audioUrl: `/api/voice/audio/${fileName}`,
      voiceUsed: selectedVoice,
      spokenTextPreview: spokenText.slice(0, 150),
    };
  }

  getAudioOutputDirectory() {
    return AUDIO_OUT_DIR;
  }
}

export const voiceService = new VoiceService();