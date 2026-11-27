import Groq from 'groq-sdk';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

export class GroqProvider {
  constructor() {
    this.name = 'Groq-Fast-Cloud';
    this.keyPool = new KeyPool('GROQ', config.keys.groq, 60_000);
    this.cachedModels = null;
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

  async getAvailableModels(groqClient) {
    if (this.cachedModels && this.cachedModels.length > 0) {
      return this.cachedModels;
    }

    try {
      const list = await groqClient.models.list();
      const validIds = (list.data || [])
        .map((m) => m.id)
        .filter(
          (id) =>
            !id.includes('whisper') &&
            !id.includes('guard') &&
            !id.includes('tts') &&
            !id.includes('orpheus') &&
            !id.includes('safeguard')
        );

      if (validIds.length > 0) {
        const priorityScore = (id) => {
          if (id.includes('70b')) return 100;
          if (id.includes('gpt-oss-120b')) return 95;
          if (id.includes('qwen')) return 90;
          if (id.includes('llama-4')) return 88;
          if (id.includes('deepseek')) return 85;
          if (id.includes('llama')) return 70;
          return 50;
        };

        this.cachedModels = validIds.sort((a, b) => priorityScore(b) - priorityScore(a));
        return this.cachedModels;
      }
    } catch (err) {
      console.warn(`[XERIF-AI GroqProvider] ⚠️ تعذر جلب قائمة نماذج Groq: ${err.message}`);
    }

    return ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
  }

  async generate({
    messages,
    systemPrompt = '',
    temperature = 0.5,
    maxTokens = 4096,
    jsonMode = false,
    preferredModels = null,
  }) {
    if (!this.isAvailable()) {
      throw new Error('No Groq API keys configured.');
    }

    const firstKey = this.keyPool.getNextKey();
    const bootstrapClient = new Groq({ apiKey: firstKey.value });
    const modelsToTry = preferredModels || (await this.getAvailableModels(bootstrapClient));

    const formattedMessages = [];
    if (systemPrompt) {
      formattedMessages.push({ role: 'system', content: systemPrompt });
    }
    formattedMessages.push(...messages);

    let lastError = null;

    for (const modelName of modelsToTry) {
      const keyObj = this.keyPool.getNextKey();
      const groq = new Groq({ apiKey: keyObj.value });

      try {
        const completion = await groq.chat.completions.create({
          model: modelName,
          messages: formattedMessages,
          temperature,
          max_tokens: Math.min(maxTokens, 4096),
          ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        });

        const text = completion.choices?.[0]?.message?.content;
        if (!text) throw new Error(`Empty response from Groq model ${modelName}`);

        return {
          text,
          provider: this.name,
          model: modelName,
          keyUsed: keyObj.id,
          tier: 'TIER_3_CLOUD_FAST',
        };
      } catch (err) {
        // إذا فشل التحقق الصارم للـ JSON على خادم Groq، نعيد المحاولة فوراً بدونه ونترك SelfHealingParser يستخلص أول JSON
        if (jsonMode && String(err.message).includes('json_validate_failed')) {
          try {
            const retryCompletion = await groq.chat.completions.create({
              model: modelName,
              messages: formattedMessages,
              temperature,
              max_tokens: maxTokens,
            });
            const retryText = retryCompletion.choices?.[0]?.message?.content;
            if (retryText) {
              return {
                text: retryText,
                provider: this.name,
                model: modelName,
                keyUsed: keyObj.id,
                tier: 'TIER_3_CLOUD_FAST',
              };
            }
          } catch {
            // الانتقال للموديل التالي
          }
        }

        lastError = err;
        const status = err?.status || err?.response?.status;
        if (status === 429 || String(err.message).includes('429')) {
          this.keyPool.markRateLimited(keyObj.id);
        }
        console.warn(`[XERIF-AI GroqProvider] ⚠️ تعذر استخدام ${modelName} (${keyObj.id}): ${err.message}`);
      }
    }

    throw new Error(`All Groq models failed. Last error: ${lastError?.message}`);
  }
}