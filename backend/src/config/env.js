import dotenv from 'dotenv';

dotenv.config();

/**
 * استخراج مفاتيح API الحقيقية فقط وتجاهل القيم الافتراضية مثل your_gemini_key_1
 */
function extractKeyPool(prefix) {
  return Object.keys(process.env)
    .filter((key) => {
      if (!key.startsWith(prefix)) return false;
      const val = process.env[key]?.trim();
      if (!val || val.length < 15) return false;
      if (val.startsWith('your_') || val.includes('placeholder')) return false;
      return true;
    })
    .sort()
    .map((key) => process.env[key].trim());
}

export const config = {
  appName: 'XERIF-AI AGENT',
  port: Number(process.env.PORT) || 5050,
  defaultRouterMode: process.env.DEFAULT_ROUTER_MODE || 'auto',
  ollama: {
    baseUrl: (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, ''),
    modelsPath: process.env.OLLAMA_MODELS_PATH || 'E:\\Ollama\\models',
    coderModel: process.env.OLLAMA_CODER_MODEL || 'qwen2.5-coder:7b',
    embedModel: process.env.OLLAMA_EMBED_MODEL || 'nomic-embed-text',
  },
  keys: {
    gemini: extractKeyPool('GEMINI_API_KEY'),
    groq: extractKeyPool('GROQ_API_KEY'),
    openRouter: extractKeyPool('OPENROUTER_API_KEY'),
  },
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/xerif_ai',
};