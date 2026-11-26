import axios from 'axios';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

/**
 * الطبقة الثالثة (ب): خط الدفاع السحابي الإضافي عبر النماذج المجانية في OpenRouter (:free)
 */
export class OpenRouterProvider {
  constructor() {
    this.name = 'OpenRouter-Free-Cloud';
    this.keyPool = new KeyPool('OPENROUTER', config.keys.openRouter, 60_000);
    this.modelCascade = [
      'qwen/qwen-2.5-coder-32b-instruct:free',
      'deepseek/deepseek-r1:free',
      'meta-llama/llama-3.3-70b-instruct:free',
    ];
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

  async generate({
    messages,
    systemPrompt = '',
    temperature = 0.5,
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
      try {
        const res = await axios.post(
          'https://openrouter.ai/api/v1/chat/completions',
          {
            model: modelName,
            messages: formattedMessages,
            temperature,
            max_tokens: maxTokens,
            ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
          },
          {
            headers: {
              Authorization: `Bearer ${keyObj.value}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': 'http://localhost:5050',
              'X-Title': 'XERIF-AI AGENT',
            },
            timeout: 45_000,
          }
        );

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
        if (status === 429) {
          this.keyPool.markRateLimited(keyObj.id);
        }
        console.warn(`[XERIF-AI OpenRouterProvider] ⚠️ تعذر استخدام ${modelName}: ${err.message}`);
      }
    }

    throw new Error(`All OpenRouter free models failed. Last error: ${lastError?.message}`);
  }
}