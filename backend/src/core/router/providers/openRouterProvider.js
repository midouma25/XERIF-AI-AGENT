import axios from 'axios';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

/**
 * مزوّد OpenRouter Free Tier
 * يضم نماذج عملاقة بسياقات 262K إلى 1M توكن (Nemotron-3-Ultra 550B و Gemma-4-31B)
 */
export class OpenRouterProvider {
  constructor() {
    this.name = 'OpenRouter-Free-Cloud';
    this.endpoint = 'https://openrouter.ai/api/v1/chat/completions';
    this.keyPool = new KeyPool('OPENROUTER', config.keys.openRouter, 60_000);
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

getModelsForTask(taskType) {
  if (taskType === 'coding' || taskType === 'reasoning') {
    return [
      'nvidia/nemotron-3-ultra-550b-a55b:free',
      'baidu/ernie-5.5-flash-preview:free',
      'google/gemma-4-31b-it:free',
      'nvidia/nemotron-3.5-lightning:free',
    ];
  }
  return [
    'baidu/ernie-5.5-flash-preview:free',
    'nvidia/nemotron-3.5-lightning:free',
    'google/gemma-4-31b-it:free',
    'google/gemma-4-26b-a4b-it:free',
  ];
}

  async sendChatRequest({ keyValue, payload }) {
    return axios.post(this.endpoint, payload, {
      headers: {
        Authorization: `Bearer ${keyValue}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:5050',
        'X-Title': 'XERIF-AI AGENT',
      },
      timeout: 50_000,
    });
  }

  async generate({
    messages,
    systemPrompt = '',
    taskType = 'fast',
    temperature = 0.4,
    maxTokens = 6144,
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

    const models = this.getModelsForTask(taskType);
    let lastError = null;

    for (const modelName of models) {
      const keyObj = this.keyPool.getNextKey();
      const basePayload = {
        model: modelName,
        messages: formattedMessages,
        temperature,
        max_tokens: Math.min(maxTokens, 8192),
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      };

      try {
        let res;
        try {
          res = await this.sendChatRequest({ keyValue: keyObj.value, payload: basePayload });
        } catch (firstErr) {
          if (jsonMode && firstErr?.response?.status === 400) {
            const { response_format, ...fallbackPayload } = basePayload;
            res = await this.sendChatRequest({ keyValue: keyObj.value, payload: fallbackPayload });
          } else {
            throw firstErr;
          }
        }

        const text = res.data?.choices?.[0]?.message?.content;
        if (!text) {
          throw new Error(`Empty response from OpenRouter (${modelName})`);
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
        if (apiMsg.includes('User not found') || status === 401) {
  this.keyPool.markRateLimited(keyObj.id, 86_400_000, 'INVALID_KEY');
} else if (status === 429 || status === 403) {
  this.keyPool.markRateLimited(keyObj.id);
}
        console.warn(`[XERIF-AI OpenRouterProvider] ⚠️ تعذر استخدام ${modelName} (${keyObj.id}): ${apiMsg}`);
      }
    }

    throw new Error(
      `All OpenRouter free models failed. Last error: ${lastError?.response?.data?.error?.message || lastError?.message}`
    );
  }
}