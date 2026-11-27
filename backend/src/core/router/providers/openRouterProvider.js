import axios from 'axios';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

/**
 * الطبقة الثالثة (ب): مجمّع الطوارئ السحابي عبر النماذج المجانية في OpenRouter (:free)
 */
export class OpenRouterProvider {
  constructor() {
    this.name = 'OpenRouter-Free-Cloud';
    this.keyPool = new KeyPool('OPENROUTER', config.keys.openRouter, 60_000);
    this.modelCascade = [
      'qwen/qwen3-coder:free',
      'deepseek/deepseek-r1:free',
      'google/gemma-3-27b-it:free',
      'meta-llama/llama-3.3-70b-instruct:free',
    ];
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

  async sendChatRequest({ keyValue, payload }) {
    return axios.post('https://openrouter.ai/api/v1/chat/completions', payload, {
      headers: {
        Authorization: `Bearer ${keyValue}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:5050',
        'X-Title': 'XERIF-AI AGENT',
      },
      timeout: 45_000,
    });
  }

  async generate({
    messages,
    systemPrompt = '',
    temperature = 0.4,
    maxTokens = 4096,
    jsonMode = false,
  }) {
    if (!this.isAvailable()) {
      throw new Error('No OpenRouter API keys configured.');
    }

    const formattedMessages = [];
    if (systemPrompt) {
      formattedMessages.push({ role: 'system', content: systemPrompt });
    }
    formattedMessages.push(...messages);

    let lastError = null;

    for (const modelName of this.modelCascade) {
      const keyObj = this.keyPool.getNextKey();
      const basePayload = {
        model: modelName,
        messages: formattedMessages,
        temperature,
        max_tokens: maxTokens,
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      };

      try {
        let res;
        try {
          res = await this.sendChatRequest({ keyValue: keyObj.value, payload: basePayload });
        } catch (firstErr) {
          // بعض النماذج المجانية (مثل Gemma أو DeepSeek) ترفض response_format بـ 400؛ نعيد المحاولة بدونه ويتكفل SelfHealingParser باستخراج JSON
          if (jsonMode && firstErr?.response?.status === 400) {
            const { response_format, ...fallbackPayload } = basePayload;
            res = await this.sendChatRequest({ keyValue: keyObj.value, payload: fallbackPayload });
          } else {
            throw firstErr;
          }
        }

        const text = res.data?.choices?.[0]?.message?.content;
        if (!text) {
          throw new Error(`Empty response from OpenRouter ${modelName}`);
        }

        return {
          text,
          provider: this.name,
          model: modelName,
          keyUsed: keyObj.id,
          tier: 'TIER_3B_OPENROUTER_FREE',
        };
      } catch (err) {
        lastError = err;
        const status = err?.response?.status;
        const apiMsg = err?.response?.data?.error?.message || err.message;
        if (status === 429 || status === 401 || status === 403) {
          this.keyPool.markRateLimited(keyObj.id);
        }
        console.warn(`[XERIF-AI OpenRouterProvider] ⚠️ تعذر استخدام ${modelName}: ${apiMsg}`);
      }
    }

    throw new Error(
      `All OpenRouter free models failed. Last error: ${lastError?.response?.data?.error?.message || lastError?.message}`
    );
  }
}