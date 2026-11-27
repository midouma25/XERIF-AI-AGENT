import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { config } from '../../config/env.js';
import { modelRouter } from '../router/ModelRouter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ENV_PATH = path.resolve(__dirname, '../../../.env');

function maskKey(key) {
  if (!key || key.length < 10) return '****';
  return `${key.slice(0, 6)}...${key.slice(-4)}`;
}

export class SettingsVault {
  static async getSettings() {
    return {
      defaultRouterMode: modelRouter.mode,
      ollamaCoderModel: config.ollama.coderModel,
      ollamaEmbedModel: config.ollama.embedModel,
      ollamaBaseUrl: config.ollama.baseUrl,
      keys: {
        gemini: config.keys.gemini.map((k, i) => ({ id: `GEMINI_API_KEY_${i + 1}`, masked: maskKey(k) })),
        groq: config.keys.groq.map((k, i) => ({ id: `GROQ_API_KEY_${i + 1}`, masked: maskKey(k) })),
        openRouter: config.keys.openRouter.map((k, i) => ({
          id: `OPENROUTER_API_KEY_${i + 1}`,
          masked: maskKey(k),
        })),
        zai: (config.keys.zai || []).map((k, i) => ({ id: `ZAI_API_KEY_${i + 1}`, masked: maskKey(k) })),
        cohere: (config.keys.cohere || []).map((k, i) => ({ id: `COHERE_API_KEY_${i + 1}`, masked: maskKey(k) })),
        cloudflare: (config.cloudflareAccounts || []).map((acc) => ({
          id: acc.id,
          masked: maskKey(acc.apiKey),
        })),
      },
    };
  }

  static async updateSettings({
    geminiKeys = [],
    groqKeys = [],
    openRouterKeys = [],
    zaiKeys = [],
    cohereKeys = [],
    ollamaCoderModel = null,
    defaultRouterMode = null,
  }) {
    let envRaw = '';
    try {
      envRaw = await fs.readFile(ENV_PATH, 'utf-8');
    } catch {
      envRaw = '';
    }

    const lines = envRaw
      .split(/\r?\n/)
      .filter(
        (line) =>
          !line.startsWith('GEMINI_API_KEY_') &&
          !line.startsWith('GROQ_API_KEY_') &&
          !line.startsWith('OPENROUTER_API_KEY_') &&
          !(zaiKeys.length > 0 && line.startsWith('ZAI_API_KEY_')) &&
          !(cohereKeys.length > 0 && line.startsWith('COHERE_API_KEY_')) &&
          !(ollamaCoderModel && line.startsWith('OLLAMA_CODER_MODEL=')) &&
          !(defaultRouterMode && line.startsWith('DEFAULT_ROUTER_MODE='))
      );

    const finalGemini = geminiKeys.length > 0 ? geminiKeys.filter((k) => k.trim().length >= 15) : config.keys.gemini;
    const finalGroq = groqKeys.length > 0 ? groqKeys.filter((k) => k.trim().length >= 15) : config.keys.groq;
    const finalOpenRouter =
      openRouterKeys.length > 0 ? openRouterKeys.filter((k) => k.trim().length >= 15) : config.keys.openRouter;

    finalGemini.forEach((k, idx) => lines.push(`GEMINI_API_KEY_${idx + 1}=${k.trim()}`));
    finalGroq.forEach((k, idx) => lines.push(`GROQ_API_KEY_${idx + 1}=${k.trim()}`));
    finalOpenRouter.forEach((k, idx) => lines.push(`OPENROUTER_API_KEY_${idx + 1}=${k.trim()}`));

    if (zaiKeys.length > 0) {
      const validZai = zaiKeys.filter((k) => k.trim().length >= 15);
      validZai.forEach((k, idx) => lines.push(`ZAI_API_KEY_${idx + 1}=${k.trim()}`));
      config.keys.zai = validZai;
    }

    if (cohereKeys.length > 0) {
      const validCohere = cohereKeys.filter((k) => k.trim().length >= 15);
      validCohere.forEach((k, idx) => lines.push(`COHERE_API_KEY_${idx + 1}=${k.trim()}`));
      config.keys.cohere = validCohere;
    }

    if (ollamaCoderModel && ollamaCoderModel.trim()) {
      lines.push(`OLLAMA_CODER_MODEL=${ollamaCoderModel.trim()}`);
      config.ollama.coderModel = ollamaCoderModel.trim();
    }

    if (defaultRouterMode && ['auto', 'local', 'cloud'].includes(defaultRouterMode)) {
      lines.push(`DEFAULT_ROUTER_MODE=${defaultRouterMode}`);
      modelRouter.setMode(defaultRouterMode);
    }

    await fs.writeFile(ENV_PATH, lines.filter(Boolean).join('\n') + '\n', 'utf-8');
    dotenv.config({ path: ENV_PATH, override: true });

    config.keys.gemini = finalGemini;
    config.keys.groq = finalGroq;
    config.keys.openRouter = finalOpenRouter;

    modelRouter.reloadProviders();

    return this.getSettings();
  }
}