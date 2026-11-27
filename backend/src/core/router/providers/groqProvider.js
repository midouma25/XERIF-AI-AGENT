import Groq from 'groq-sdk';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

export class GroqProvider {
  constructor() {
    this.name = 'Groq-Fast-Cloud';
    this.keyPool = new KeyPool('GROQ', config.keys.groq, 60_000);

    // النماذج المعتمدة من التدقيق الفعلي مع ترتيب الأسرع والأقوى في الكود
    this.primaryCascade = [
      'qwen/qwen3.8-27b',
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
    ];
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

  computeSafeMaxTokens(estimatedInputTokens, requestedMaxTokens) {
    // التدقيق الميداني أثبت أن سقف الباقة المجانية هو 8,000 TPM
    const freeTierTpmCap = 7_600;
    const remainingBudget = freeTierTpmCap - estimatedInputTokens;

    if (remainingBudget < 900) {
      return null;
    }

    return Math.min(requestedMaxTokens, remainingBudget, 5_500);
  }

  async generate({
    messages,
    systemPrompt = '',
    temperature = 0.35,
    maxTokens = 5500,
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
    const safeMaxTokens = this.computeSafeMaxTokens(estimatedInputTokens, maxTokens);

    if (!safeMaxTokens) {
      throw new Error(
        `Groq free-tier 8,000 TPM guard: input (~${estimatedInputTokens} tokens) leaves insufficient completion window.`
      );
    }

    const modelsToTry = preferredModels || this.primaryCascade;
    let lastError = null;

    for (const modelName of modelsToTry) {
      const keyObj = this.keyPool.getNextKey();
      const groq = new Groq({
        apiKey: keyObj.value,
        timeout: 22_000,
        maxRetries: 0,
      });

      const isGptOss = modelName.includes('gpt-oss');
      const requestPayload = {
        model: modelName,
        messages: formattedMessages,
        temperature,
        max_tokens: safeMaxTokens,
        ...(isGptOss ? { reasoning_effort: 'low' } : {}),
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
        if (status === 429 || status === 401 || status === 403 || errMsg.includes('429')) {
          this.keyPool.markRateLimited(keyObj.id);
        }
        console.warn(`[XERIF-AI GroqProvider] ⚠️ تعذر استخدام ${modelName} (${keyObj.id}): ${errMsg}`);
      }
    }

    throw new Error(`All Groq models failed. Last error: ${lastError?.message}`);
  }
}