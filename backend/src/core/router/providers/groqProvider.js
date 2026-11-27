import Groq from 'groq-sdk';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

export class GroqProvider {
  constructor() {
    this.name = 'Groq-Fast-Cloud';
    this.keyPool = new KeyPool('GROQ', config.keys.groq, 60_000);

    // ترتيب النماذج حسب أعلى سقف OTPM وأسرع زمن استجابة على الباقة المجانية
    this.primaryCascade = [
      'llama-3.3-70b-versatile',
      'meta-llama/llama-4-scout-17b-16e-instruct',
      'llama-3.1-8b-instant',
      'qwen/qwen3.8-27b',
    ];
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

  computeSafeMaxTokens(modelName, estimatedInputTokens, requestedMaxTokens) {
    // نموذج qwen3.8-27b مقيد بـ 1000 OTPM على الباقة المجانية في Groq
    if (modelName.includes('qwen3.8')) {
      return Math.min(requestedMaxTokens, 900);
    }

    const freeTierTpmCap = 7_600;
    const remainingBudget = freeTierTpmCap - estimatedInputTokens;

    if (remainingBudget < 800) {
      return null;
    }

    return Math.min(requestedMaxTokens, remainingBudget, 4_096);
  }

  async generate({
    messages,
    systemPrompt = '',
    temperature = 0.35,
    maxTokens = 4096,
    jsonMode = false,
    preferredModels = null,
  }) {
    if (!this.isAvailable()) {
      throw new Error('No Groq API keys configured.');
    }

    const formattedMessages = [];
    if (systemPrompt) {
      formattedMessages.push({ role: 'system', content: systemPrompt });
    }
    formattedMessages.push(...messages);

    const totalChars = formattedMessages.reduce(
      (sum, m) => sum + (typeof m.content === 'string' ? m.content.length : 0),
      0
    );
    const estimatedInputTokens = Math.ceil(totalChars / 2.5);

    const modelsToTry = preferredModels || this.primaryCascade;
    let lastError = null;

    for (const modelName of modelsToTry) {
      const safeMaxTokens = this.computeSafeMaxTokens(modelName, estimatedInputTokens, maxTokens);
      if (!safeMaxTokens) {
        continue;
      }

      const keyObj = this.keyPool.getNextKey();
      const groq = new Groq({
        apiKey: keyObj.value,
        timeout: 16_000,
        maxRetries: 0,
      });

      const requestPayload = {
        model: modelName,
        messages: formattedMessages,
        temperature,
        max_tokens: safeMaxTokens,
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      };

      try {
        const completion = await groq.chat.completions.create(requestPayload);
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
        const errMsg = String(err.message || '');

        if (jsonMode && errMsg.includes('json_validate_failed')) {
          try {
            const { response_format, ...fallbackPayload } = requestPayload;
            const retryCompletion = await groq.chat.completions.create(fallbackPayload);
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
            // الانتقال للنموذج التالي
          }
        }

        lastError = err;
        const status = err?.status || err?.response?.status;
        const isModelCapOnly = errMsg.includes('output tokens per minute (OTPM)');

        // لا نعزل المفتاح بالكامل إذا كان الرفض بسبب حد OTPM الخاص بنموذج واحد فقط
        if (!isModelCapOnly && (status === 429 || status === 401 || status === 403 || errMsg.includes('429'))) {
          this.keyPool.markRateLimited(keyObj.id);
        }
        console.warn(`[XERIF-AI GroqProvider] ⚠️ تعذر استخدام ${modelName} (${keyObj.id}): ${errMsg}`);
      }
    }

    throw new Error(`All Groq models failed. Last error: ${lastError?.message || 'Token budget exceeded'}`);
  }
}