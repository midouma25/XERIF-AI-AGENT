import axios from 'axios';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

/**
 * محرك التجميع الموحد للمزودين المتوافقين مع معيار OpenAI:
 * يجمع Z.ai (GLM-4.7) + NVIDIA NIM + Cloudflare Workers AI في حلقة تدوير وتجاوز أعطال واحدة
 */


export class OpenAICompatiblePoolProvider {
  constructor() {
    this.name = 'Unified-Extra-Cloud-Pool';
    this.pools = this.buildActivePools();
  }

  buildActivePools() {
    const definitions = [
      {
        id: 'zai',
        name: 'Zhipu-ZAI-Cloud',
        baseUrl: 'https://api.z.ai/api/paas/v4/chat/completions',
        keyPool: new KeyPool('ZAI', config.keys.zai, 60_000),
        models: ['glm-4.7-flash', 'glm-4.5-flash'],
        maxTokensCap: 8192,
      },
      {
        id: 'nvidia',
        name: 'NVIDIA-NIM-Cloud',
        baseUrl: 'https://integrate.api.nvidia.com/v1/chat/completions',
        keyPool: new KeyPool('NVIDIA', config.keys.nvidia, 60_000),
        models: ['nvidia/llama-3.1-70b-instruct', 'qwen/qwen2.5-coder-32b-instruct'],
        maxTokensCap: 4096,
      },
      ...(config.cloudflareAccountId
        ? [
            {
              id: 'cloudflare',
              name: 'Cloudflare-Workers-AI',
              baseUrl: `https://api.cloudflare.com/client/v4/accounts/${config.cloudflareAccountId}/ai/v1/chat/completions`,
              keyPool: new KeyPool('CLOUDFLARE', config.keys.cloudflare, 60_000),
              models: ['@cf/openai/gpt-oss-120b', '@cf/meta/llama-3.3-70b-instruct-fp8-fast'],
              maxTokensCap: 4096,
            },
          ]
        : []),
    ];

    return definitions.filter((p) => p.keyPool.hasKeys());
  }

  isAvailable() {
    return this.pools.length > 0;
  }

  getStats() {
    const activeProviders = this.pools.map((p) => p.keyPool.getStats());
    const totalKeys = activeProviders.reduce((sum, s) => sum + s.totalKeys, 0);
    const availableKeys = activeProviders.reduce((sum, s) => sum + s.availableKeys, 0);
    return {
      provider: this.name,
      totalKeys,
      availableKeys,
      subProviders: activeProviders,
    };
  }

  async sendRequest({ baseUrl, keyValue, payload }) {
    return axios.post(baseUrl, payload, {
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
    temperature = 0.35,
    maxTokens = 6144,
    jsonMode = false,
  }) {
    if (!this.isAvailable()) {
      throw new Error('No extra cloud pool keys configured (ZAI / NVIDIA / Cloudflare).');
    }

    const formattedMessages = [];
    if (systemPrompt) {
      formattedMessages.push({ role: 'system', content: systemPrompt });
    }
    formattedMessages.push(...messages);

    let lastError = null;

    for (const subProvider of this.pools) {
      for (const modelName of subProvider.models) {
        const keyObj = subProvider.keyPool.getNextKey();
        const basePayload = {
          model: modelName,
          messages: formattedMessages,
          temperature,
          max_tokens: Math.min(maxTokens, subProvider.maxTokensCap),
          ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        };

        try {
          let res;
          try {
            res = await this.sendRequest({
              baseUrl: subProvider.baseUrl,
              keyValue: keyObj.value,
              payload: basePayload,
            });
          } catch (firstErr) {
            // تجاوز ذاتي إذا رفض النموذج response_format بـ 400
            if (jsonMode && firstErr?.response?.status === 400) {
              const { response_format, ...fallbackPayload } = basePayload;
              res = await this.sendRequest({
                baseUrl: subProvider.baseUrl,
                keyValue: keyObj.value,
                payload: fallbackPayload,
              });
            } else {
              throw firstErr;
            }
          }

          const text = res.data?.choices?.[0]?.message?.content;
          if (!text) {
            throw new Error(`Empty response from ${subProvider.name} (${modelName})`);
          }

          return {
            text,
            provider: subProvider.name,
            model: modelName,
            keyUsed: keyObj.id,
            tier: 'TIER_3C_UNIFIED_POOL',
          };
        } catch (err) {
          lastError = err;
          const status = err?.response?.status;
          const apiMsg = err?.response?.data?.error?.message || err.message;
          if (status === 429 || status === 401 || status === 403) {
            subProvider.keyPool.markRateLimited(keyObj.id);
          }
          console.warn(
            `[XERIF-AI ${subProvider.name}] ⚠️ تعذر استخدام ${modelName} (${keyObj.id}): ${apiMsg}`
          );
        }
      }
    }

    throw new Error(
      `All Unified Extra Cloud Pool models failed. Last error: ${lastError?.response?.data?.error?.message || lastError?.message}`
    );
  }
}