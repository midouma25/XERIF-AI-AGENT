import { config } from '../../config/env.js';
import { SelfHealingParser } from '../../utils/selfHealingParser.js';
import { OllamaProvider } from './providers/ollamaProvider.js';
import { GeminiProvider } from './providers/geminiProvider.js';
import { GroqProvider } from './providers/groqProvider.js';
import { ZaiProvider } from './providers/zaiProvider.js';
import { CloudflareProvider } from './providers/cloudflareProvider.js';
import { OpenRouterProvider } from './providers/openRouterProvider.js';
import { CohereProvider } from './providers/cohereProvider.js';

const LONG_CONTEXT_THRESHOLD_CHARS = 18_000;
const SHORT_FAST_THRESHOLD_CHARS = 800;

const ROUTING_MATRIX = {
  longContext: {
    cloud: ['gemini', 'openRouter', 'cloudflare', 'zai', 'groq'],
    auto: ['gemini', 'openRouter', 'cloudflare', 'zai', 'groq', 'ollama'],
  },
  cloud: {
    fast: ['groq', 'gemini', 'cloudflare', 'openRouter', 'zai'],
    coding: ['gemini', 'cloudflare', 'openRouter', 'groq', 'zai'],
    reasoning: ['gemini', 'cloudflare', 'openRouter', 'groq', 'zai'],
    default: ['gemini', 'cloudflare', 'openRouter', 'groq', 'zai'],
  },
  auto: {
    shortFast: ['ollama', 'groq', 'gemini', 'cloudflare', 'openRouter', 'zai'],
    private_coding: ['ollama', 'cloudflare', 'gemini', 'openRouter', 'groq', 'zai'],
    coding: ['gemini', 'cloudflare', 'openRouter', 'groq', 'ollama', 'zai'],
    reasoning: ['gemini', 'cloudflare', 'openRouter', 'groq', 'ollama', 'zai'],
    fast: ['groq', 'gemini', 'cloudflare', 'openRouter', 'ollama', 'zai'],
    default: ['groq', 'gemini', 'cloudflare', 'openRouter', 'ollama', 'zai'],
  },
};

export class ModelRouter {
  constructor() {
    this.mode = config.defaultRouterMode;
    this.metrics = {
      totalRequests: 0,
      fallbackCount: 0,
      jsonAutoRepairs: 0,
      lastRoute: null,
    };
    this.initProviders();
  }

  initProviders() {
    this.ollama = new OllamaProvider();
    this.gemini = new GeminiProvider();
    this.groq = new GroqProvider();
    this.zai = new ZaiProvider();
    this.cloudflare = new CloudflareProvider();
    this.openRouter = new OpenRouterProvider();
    this.cohere = new CohereProvider();

    this.registry = {
      ollama: {
        isAvailable: async () => (await this.ollama.checkHealth()).online,
        unavailableReason: 'Ollama local server is offline.',
        invoke: ({ messages, systemPrompt, temperature, maxTokens, jsonMode }) =>
          this.ollama.generate({
            messages,
            systemPrompt,
            temperature,
            maxTokens: Math.min(maxTokens, 4096),
            jsonMode,
          }),
      },
      gemini: {
        isAvailable: () => this.gemini.isAvailable(),
        invoke: ({ messages, systemPrompt, temperature, maxTokens, jsonMode, images }) =>
          this.gemini.generate({
            messages,
            systemPrompt,
            temperature,
            // ضمان حد أدنى 1024 توكن حتى لا تبتلع مرحلة التفكير الداخلي ميزانية الرد
            maxTokens: Math.max(maxTokens, 1024),
            jsonMode,
            images,
          }),
      },
      groq: {
        isAvailable: () => this.groq.isAvailable(),
        invoke: ({ messages, systemPrompt, temperature, maxTokens, jsonMode }) =>
          this.groq.generate({
            messages,
            systemPrompt,
            temperature,
            maxTokens: Math.min(maxTokens, 4096),
            jsonMode,
          }),
      },
      cloudflare: {
        isAvailable: () => this.cloudflare.isAvailable(),
        invoke: ({ messages, systemPrompt, taskType, temperature, maxTokens, jsonMode }) =>
          this.cloudflare.generate({
            messages,
            systemPrompt,
            taskType,
            temperature,
            maxTokens: Math.min(maxTokens, 4096),
            jsonMode,
          }),
      },
      openRouter: {
        isAvailable: () => this.openRouter.isAvailable(),
        invoke: ({ messages, systemPrompt, taskType, temperature, maxTokens, jsonMode }) =>
          this.openRouter.generate({
            messages,
            systemPrompt,
            taskType,
            temperature,
            maxTokens: Math.min(maxTokens, 8192),
            jsonMode,
          }),
      },
      zai: {
        isAvailable: () => this.zai.isAvailable(),
        invoke: ({ messages, systemPrompt, taskType, temperature, maxTokens, jsonMode }) =>
          this.zai.generate({
            messages,
            systemPrompt,
            taskType,
            temperature,
            maxTokens: Math.min(maxTokens, 8192),
            jsonMode,
          }),
      },
    };
  }

  reloadProviders() {
    this.initProviders();
    console.log('[XERIF-AI Router] 🔄 تم تحديث جميع أحواض المفاتيح والمزوّدين في الذاكرة.');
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
      metrics: this.metrics,
      tier1_local: {
        provider: this.ollama.name,
        ...ollamaHealth,
      },
      tier2_heavyCloud: this.gemini.keyPool.getStats(),
      tier3a_fastCloud: this.groq.keyPool.getStats(),
      tier3b_backupCloud: this.openRouter.keyPool.getStats(),
      tier3c_zaiCloud: this.zai.keyPool.getStats(),
      tier3d_cloudflareCloud: this.cloudflare.getStats(),
      tier4_semanticMemory: this.cohere.keyPool.getStats(),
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

    if (estimatedChars > LONG_CONTEXT_THRESHOLD_CHARS) {
      return activeMode === 'cloud'
        ? ROUTING_MATRIX.longContext.cloud
        : ROUTING_MATRIX.longContext.auto;
    }

    if (activeMode === 'cloud') {
      return ROUTING_MATRIX.cloud[taskType] || ROUTING_MATRIX.cloud.default;
    }

    if (taskType === 'fast' && estimatedChars < SHORT_FAST_THRESHOLD_CHARS) {
      return ROUTING_MATRIX.auto.shortFast;
    }

    return ROUTING_MATRIX.auto[taskType] || ROUTING_MATRIX.auto.default;
  }

  async invokeAndParse(adapter, params, isLastProvider) {
    const rawResult = await adapter.invoke(params);
    if (!rawResult) return null;

    const cleanText = SelfHealingParser.stripThinkingBlocks(rawResult.text);
    let parsedJson = null;

    if (params.jsonMode) {
      try {
        parsedJson = SelfHealingParser.parseJSON(cleanText, params.requiredJsonKeys);
      } catch (parseErr) {
        if (params.allowTextFallback && isLastProvider && cleanText.length > 0) {
          parsedJson = null;
        } else {
          throw parseErr;
        }
      }
    }

    return { rawResult, cleanText, parsedJson };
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
    const chain = [...this.resolveExecutionChain(taskType, activeMode, hasImages, estimatedChars)];

    this.metrics.totalRequests += 1;
    const errors = [];

    for (let i = 0; i < chain.length; i++) {
      const providerKey = chain[i];
      const adapter = this.registry[providerKey];
      if (!adapter) continue;

      const isLastProvider = i === chain.length - 1;
      const attemptStart = Date.now();

      try {
        const available = await adapter.isAvailable();
        if (!available) {
          if (adapter.unavailableReason) {
            throw new Error(adapter.unavailableReason);
          }
          continue;
        }

        const baseParams = {
          messages,
          systemPrompt,
          taskType,
          temperature,
          maxTokens,
          jsonMode,
          requiredJsonKeys,
          allowTextFallback,
          images,
        };

        let outcome;
        try {
          outcome = await this.invokeAndParse(adapter, baseParams, isLastProvider);
        } catch (firstErr) {
          // إذا كان الخطأ في تنسيق JSON فقط، نعيد المحاولة مرة واحدة بتصحيح صارم دون إضاعة الوقت في 5 مزوّدين
          if (firstErr.isFormatError && jsonMode) {
            this.metrics.jsonAutoRepairs += 1;
            const strictSystemPrompt = `${systemPrompt}\n\n[CRITICAL FORMAT RULE]: Output ONLY a single valid JSON object. Escape all newlines as \\n and double quotes as \\". Do NOT output markdown headings or raw code outside JSON.`;
            outcome = await this.invokeAndParse(
              adapter,
              { ...baseParams, systemPrompt: strictSystemPrompt, temperature: 0.1 },
              isLastProvider
            );
          } else {
            throw firstErr;
          }
        }

        if (!outcome) continue;

        const { rawResult, cleanText, parsedJson } = outcome;
        const latencyMs = Date.now() - attemptStart;
        const meta = {
          provider: rawResult.provider,
          model: rawResult.model,
          tier: rawResult.tier,
          keyUsed: rawResult.keyUsed || 'LOCAL_GPU_RTX2060',
          latencyMs,
        };

        this.metrics.lastRoute = meta;

        return {
          success: true,
          text: cleanText,
          json: parsedJson,
          codeBlocks: SelfHealingParser.extractCodeBlocks(cleanText),
          meta,
        };
      } catch (err) {
        this.metrics.fallbackCount += 1;
        errors.push(`${providerKey}: ${err.message}`);
        console.warn(`[XERIF-AI Router] 🔄 فشل المسار (${providerKey})، الانتقال للتالي... السبب: ${err.message}`);

        // منع الانهيار المتتالي عند أخطاء JSON المتكررة: القفز مباشرة للمحلي السريع
        if (err.isFormatError && activeMode === 'auto' && providerKey !== 'ollama') {
          chain.splice(i + 1, chain.length - (i + 1), 'ollama');
        }
      }
    }

    throw new Error(`XERIF-AI AGENT Router exhausted all available tiers. Details: ${errors.join(' | ')}`);
  }

  async createEmbedding(text, inputType = 'search_document') {
    if (this.cohere.isAvailable()) {
      try {
        return await this.cohere.embed(text, inputType);
      } catch (err) {
        console.warn(`[XERIF-AI Router] 🔄 تعذر التضمين عبر Cohere، التراجع إلى Ollama المحلي... (${err.message})`);
      }
    }
    return this.ollama.embed(text);
  }

  async rerankDocuments(query, documents, topN = 5) {
    return this.cohere.rerank(query, documents, topN);
  }
}

export const modelRouter = new ModelRouter();