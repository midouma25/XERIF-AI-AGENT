import dotenv from 'dotenv';

dotenv.config();

function extractKeyPool(prefix) {
  return Object.keys(process.env)
    .filter((key) => {
      if (!key.startsWith(prefix)) return false;
      const val = process.env[key]?.trim();
      if (!val || val.length < 15) return false;
      if (val.startsWith('your_') || val.includes('placeholder')) return false;
      return true;
    })
    .sort((a, b) => Number(a.split('_').pop() || 0) - Number(b.split('_').pop() || 0))
    .map((key) => process.env[key].trim());
}

function extractCloudflareAccounts() {
  const accounts = [];
  const accKeys = Object.keys(process.env)
    .filter((k) => /^CLOUDFLARE_ACCOUNT_ID_\d+$/.test(k))
    .sort((a, b) => Number(a.split('_').pop()) - Number(b.split('_').pop()));

  for (const accKey of accKeys) {
    const idx = accKey.split('_').pop();
    const accountId = (process.env[accKey] || '').trim();
    const apiKey = (process.env[`CLOUDFLARE_API_KEY_${idx}`] || '').trim();

    if (accountId.length >= 16 && apiKey.length >= 15 && !accountId.startsWith('your_')) {
      accounts.push({
        id: `CLOUDFLARE_ACC_${idx}`,
        accountId,
        apiKey,
      });
    }
  }

  if (accounts.length === 0 && process.env.CLOUDFLARE_ACCOUNT_ID) {
    const singleAcc = process.env.CLOUDFLARE_ACCOUNT_ID.trim();
    const singleKeys = extractKeyPool('CLOUDFLARE_API_KEY');
    if (singleAcc.length >= 16 && singleKeys.length > 0) {
      accounts.push({
        id: 'CLOUDFLARE_ACC_1',
        accountId: singleAcc,
        apiKey: singleKeys[0],
      });
    }
  }

  return accounts;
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
    zai: extractKeyPool('ZAI_API_KEY'),
    cohere: extractKeyPool('COHERE_API_KEY'),
  },
  cloudflareAccounts: extractCloudflareAccounts(),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/xerif_ai',
};