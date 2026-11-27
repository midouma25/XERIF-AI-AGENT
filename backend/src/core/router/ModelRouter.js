import { config } from '../../config/env.js';
import { SelfHealingParser } from '../../utils/selfHealingParser.js';
import { OllamaProvider } from './providers/ollamaProvider.js';
import { GeminiProvider } from './providers/geminiProvider.js';
import { GroqProvider } from './providers/groqProvider.js';
import { OpenRouterProvider } from './providers/openRouterProvider.js';
import { OpenAICompatiblePoolProvider } from './providers/openAICompatiblePoolProvider.js';

export class ModelRouter {
  constructor() {
    this.ollama = new OllamaProvider();
    this.gemini = new GeminiProvider();
    this.groq = new GroqProvider();
    this.extraPool = new OpenAICompatiblePoolProvider();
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
      tier3c_unifiedExtraPool: this.extraPool.getStats(),
    };
  }

  estimatePayloadChars(systemPrompt, messages) {
    const sysLen = typeof systemPrompt === 'string' ? systemPrompt.length : 0;
    const msgsLen = Array.isArray(messages)
      ? messages.reduce((sum, m) => sum + (typeof m?.content === 'string' ? m.content.length : 0), 0)
      : 0;
    return sysLen + msgsLen;
  }

  resolveExecutionChain(taskType, activeMode, hasImages, estimatedChars = 0) {
    if (hasImages) {
      if (activeMode === 'local') {
        throw new Error('Vision tasks require Cloud Multimodal (Gemini). Switch mode to "auto" or "cloud".');
      }
      return ['gemini'];
    }

    if (activeMode === 'local') {
      return ['ollama'];
    }

    // السياقات الضخمة (>18K حرف) تتجه إلى Gemini ثم Z.ai/ExtraPool (سياق 200K) ثم OpenRouter لتجنب سقف 8K في Groq
    if (estimatedChars > 18_000) {
      return activeMode === 'cloud'
        ? ['gemini', 'extraPool', 'openRouter', 'groq']
        : ['gemini', 'extraPool', 'openRouter', 'groq', 'ollama'];
    }

    if (activeMode === 'cloud') {
      switch (taskType) {
        case 'fast':
          return ['groq', 'gemini', 'extraPool', 'openRouter'];
        case 'reasoning':
        case 'coding':
        default:
          return ['gemini', 'groq', 'extraPool', 'openRouter'];
      }
    }

    // الوضع الهجين الذكي (auto)
    if (taskType === 'fast' && estimatedChars < 800) {
      return ['ollama', 'groq', 'gemini', 'extraPool', 'openRouter'];
    }

    switch (taskType) {
      case 'private_coding':
        return ['ollama', 'gemini', 'extraPool', 'groq', 'openRouter'];
      case 'fast':
        return ['groq', 'gemini', 'extraPool', 'openRouter', 'ollama'];
      case 'reasoning':
      case 'coding':
      default:
        return ['gemini', 'groq', 'extraPool', 'openRouter', 'ollama'];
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
    const estimatedChars = this.estimatePayloadChars(systemPrompt, messages);

    const chain = this.resolveExecutionChain(taskType, activeMode, hasImages, estimatedChars);
    const errors = [];

    for (let i = 0; i < chain.length; i++) {
      const providerKey = chain[i];
      const isLastProvider = i === chain.length - 1;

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
            maxTokens: Math.min(maxTokens, 3072),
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
            maxTokens: Math.min(maxTokens, 4096),
            jsonMode,
          });
        } else if (providerKey === 'extraPool') {
          if (!this.extraPool.isAvailable()) continue;
          rawResult = await this.extraPool.generate({
            messages,
            systemPrompt,
            temperature,
            maxTokens: Math.min(maxTokens, 8192),
            jsonMode,
          });
        } else if (providerKey === 'openRouter') {
          if (!this.openRouter.isAvailable()) continue;
          rawResult = await this.openRouter.generate({
            messages,
            systemPrompt,
            temperature,
            maxTokens: Math.min(maxTokens, 4096),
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
            if (allowTextFallback && isLastProvider && cleanText.length > 0) {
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