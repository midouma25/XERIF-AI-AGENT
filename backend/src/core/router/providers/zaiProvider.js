import axios from 'axios';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

/**
 * مزوّد Z.ai (Zhipu GLM-5.3 / GLM-4.5)
 * مخصص للسياقات الطويلة (200K)، استدعاء الأدوات، والمهام البرمجية والتحليلية
 */
export class ZaiProvider {
  constructor() {
    this.name = 'Zai-GLM-Cloud';
    this.endpoint = 'https://api.z.ai/api/paas/v4/chat/completions';
    this.keyPool = new KeyPool('ZAI', config.keys.zai, 3_600_000);
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

  getModelsForTask(taskType) {
    if (taskType === 'fast') {
      return ['glm-5.3-flashx', 'glm-5.3-flash', 'glm-4.5-air'];
    }
    // للبرمجة والتحليل العميق (coding / reasoning)
    return ['glm-5.3-flash', 'glm-5.3-flashx', 'glm-4.5-air', 'glm-5-turbo'];
  }

  async sendChatRequest({ keyValue, payload }) {
    return axios.post(this.endpoint, payload, {
      headers: {
        Authorization: `Bearer ${keyValue}`,
        'Content-Type': 'application/json',
      },
      timeout: 45_000,
    });
  }

  async generate({
    messages,
    systemPrompt = '',
    taskType = 'fast',
    temperature = 0.35,
    maxTokens = 6144,
    jsonMode = false,
  }) {
    if (!this.isAvailable()) {
      throw new Error('No Z.ai API keys configured.');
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
        max_tokens: Math.min(Math.max(maxTokens, 4096), 8192),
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
          throw new Error(`Empty response from Z.ai (${modelName})`);
        }

        return {
          text,
          provider: this.name,
          model: modelName,
          keyUsed: keyObj.id,
          tier: 'TIER_3C_ZAI_GLM',
        };
      } catch (err) {
        lastError = err;
        const status = err?.response?.status;
        const apiMsg = err?.response?.data?.error?.message || err.message;
        if (status === 429 || status === 401 || status === 403) {
          this.keyPool.markRateLimited(keyObj.id);
        }
        if (apiMsg.includes('Insufficient balance')) {
       this.keyPool.markRateLimited(keyObj.id);
       break;
     }
     if (apiMsg.includes('Insufficient balance') || apiMsg.includes('resource package')) {
  this.keyPool.markRateLimited(keyObj.id, 86_400_000, 'NO_BALANCE');
  break;
}
        console.warn(`[XERIF-AI ZaiProvider] ⚠️ تعذر استخدام ${modelName} (${keyObj.id}): ${apiMsg}`);
      }
    }

    throw new Error(
      `All Z.ai models failed. Last error: ${lastError?.response?.data?.error?.message || lastError?.message}`
    );
  }
}