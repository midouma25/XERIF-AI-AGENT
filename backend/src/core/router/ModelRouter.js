import { config } from '../../config/env.js';
import { SelfHealingParser } from '../../utils/selfHealingParser.js';
import { OllamaProvider } from './providers/ollamaProvider.js';
import { GeminiProvider } from './providers/geminiProvider.js';
import { GroqProvider } from './providers/groqProvider.js';
import { OpenRouterProvider } from './providers/openRouterProvider.js';

export class ModelRouter {
  constructor() {
    this.ollama = new OllamaProvider();
    this.gemini = new GeminiProvider();
    this.groq = new GroqProvider();
    this.openRouter = new OpenRouterProvider();
    this.mode = config.defaultRouterMode;
  }

  setMode(newMode) {
    const allowed = ['auto', 'local', 'cloud'];
    if (!allowed.includes(newMode)) {
      throw new Error(`Invalid router mode "${newMode}". Allowed: ${allowed.join(', ')}`);
    }
    this.mode = newMode;
    console.log(`[XERIF-AI Router] 🔀 تم تغيير وضع التوجيه إلى: ${this.mode.toUpperCase()}`);
    return this.mode;
  }

  async getSystemStatus() {
    const ollamaHealth = await this.ollama.checkHealth();
    return {
      activeMode: this.mode,
      tier1_local: {
        provider: this.ollama.name,
        ...ollamaHealth,
      },
      tier2_heavyCloud: this.gemini.keyPool.getStats(),
      tier3a_fastCloud: this.groq.keyPool.getStats(),
      tier3b_backupCloud: this.openRouter.keyPool.getStats(),
    };
  }

  resolveExecutionChain(taskType, activeMode, hasImages) {
    if (hasImages) {
      if (activeMode === 'local') {
        throw new Error('Vision tasks require Cloud Multimodal (Gemini). Switch mode to "auto" or "cloud".');
      }
      return ['gemini'];
    }

    if (activeMode === 'local') {
      return ['ollama'];
    }

    if (activeMode === 'cloud') {
      switch (taskType) {
        case 'reasoning':
          return ['gemini', 'openRouter', 'groq'];
        case 'fast':
          return ['groq', 'gemini', 'openRouter'];
        case 'coding':
        default:
          return ['groq', 'gemini', 'openRouter'];
      }
    }

    switch (taskType) {
      case 'private_coding':
        return ['ollama', 'groq', 'gemini', 'openRouter'];
      case 'coding':
        return ['groq', 'gemini', 'ollama', 'openRouter'];
      case 'reasoning':
        return ['gemini', 'openRouter', 'groq', 'ollama'];
      case 'fast':
      default:
        return ['groq', 'ollama', 'gemini', 'openRouter'];
    }
  }

  async generate({
    messages,
    systemPrompt = '',
    taskType = 'fast',
    modeOverride = null,
    temperature = 0.5,
    maxTokens = 8192,
    jsonMode = false,
    requiredJsonKeys = [],
    allowTextFallback = false,
    images = [],
  }) {
    const activeMode = modeOverride || this.mode;
    const hasImages = Array.isArray(images) && images.length > 0;
    const chain = this.resolveExecutionChain(taskType, activeMode, hasImages);

    const errors = [];

    for (const providerKey of chain) {
      try {
        let rawResult;

        if (providerKey === 'ollama') {
          const health = await this.ollama.checkHealth();
          if (!health.online) {
            throw new Error('Ollama local server is offline.');
          }
          rawResult = await this.ollama.generate({
            messages,
            systemPrompt,
            temperature,
            jsonMode,
          });
        } else if (providerKey === 'gemini') {
          if (!this.gemini.isAvailable()) continue;
          rawResult = await this.gemini.generate({
            messages,
            systemPrompt,
            temperature,
            maxTokens,
            jsonMode,
            images,
          });
        } else if (providerKey === 'groq') {
          if (!this.groq.isAvailable()) continue;
          rawResult = await this.groq.generate({
            messages,
            systemPrompt,
            temperature,
            maxTokens: Math.min(maxTokens, 6000),
            jsonMode,
          });
        } else if (providerKey === 'openRouter') {
          if (!this.openRouter.isAvailable()) continue;
          rawResult = await this.openRouter.generate({
            messages,
            systemPrompt,
            temperature,
            maxTokens: Math.min(maxTokens, 6000),
            jsonMode,
          });
        }

        if (!rawResult) continue;

        const cleanText = SelfHealingParser.stripThinkingBlocks(rawResult.text);
        let parsedJson = null;

        if (jsonMode) {
          try {
            parsedJson = SelfHealingParser.parseJSON(cleanText, requiredJsonKeys);
          } catch (parseErr) {
            if (allowTextFallback && cleanText.length > 0) {
              parsedJson = null;
            } else {
              throw parseErr;
            }
          }
        }

        return {
          success: true,
          text: cleanText,
          json: parsedJson,
          codeBlocks: SelfHealingParser.extractCodeBlocks(cleanText),
          meta: {
            provider: rawResult.provider,
            model: rawResult.model,
            tier: rawResult.tier,
            keyUsed: rawResult.keyUsed || 'LOCAL_GPU_RTX2060',
          },
        };
      } catch (err) {
        errors.push(`${providerKey}: ${err.message}`);
        console.warn(`[XERIF-AI Router] 🔄 فشل المسار (${providerKey})، الانتقال للتالي... السبب: ${err.message}`);
      }
    }

    throw new Error(`XERIF-AI AGENT Router exhausted all available tiers. Details: ${errors.join(' | ')}`);
  }

  async createEmbedding(text) {
    return this.ollama.embed(text);
  }
}

export const modelRouter = new ModelRouter();