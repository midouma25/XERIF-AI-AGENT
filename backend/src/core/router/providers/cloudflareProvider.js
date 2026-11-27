import axios from 'axios';
import { config } from '../../../config/env.js';

export class CloudflareProvider {
  constructor() {
    this.name = 'Cloudflare-Workers-AI';
    this.cooldownMs = 60_000;
    this.pointer = 0;
    this.accounts = (config.cloudflareAccounts || []).map((acc) => ({
      ...acc,
      cooldownUntil: 0,
      usageCount: 0,
      errorCount: 0,
    }));
  }

  isAvailable() {
    return this.accounts.length > 0;
  }

  getNextAccount() {
    if (!this.isAvailable()) return null;
    const now = Date.now();
    const total = this.accounts.length;

    for (let i = 0; i < total; i++) {
      const idx = (this.pointer + i) % total;
      const candidate = this.accounts[idx];
      if (candidate.cooldownUntil <= now) {
        this.pointer = (idx + 1) % total;
        candidate.usageCount += 1;
        return candidate;
      }
    }

    const earliest = [...this.accounts].sort((a, b) => a.cooldownUntil - b.cooldownUntil)[0];
    earliest.usageCount += 1;
    return earliest;
  }

  markRateLimited(accId) {
    const target = this.accounts.find((a) => a.id === accId);
    if (target) {
      target.errorCount += 1;
      target.cooldownUntil = Date.now() + this.cooldownMs;
      console.warn(`[XERIF-AI CloudflareProvider] ⚠️ تم عزل الحساب ${accId} مؤقتاً بسبب حد الاستهلاك.`);
    }
  }

  getStats() {
    const now = Date.now();
    return {
      provider: this.name,
      totalKeys: this.accounts.length,
      availableKeys: this.accounts.filter((a) => a.cooldownUntil <= now).length,
      details: this.accounts.map((a) => ({
        id: a.id,
        status: a.cooldownUntil <= now ? 'READY' : `COOLDOWN (${Math.ceil((a.cooldownUntil - now) / 1000)}s)`,
        usageCount: a.usageCount,
        errorCount: a.errorCount,
      })),
    };
  }

  getModelsForTask(taskType) {
    switch (taskType) {
      case 'coding':
        return [
          '@cf/qwen/qwen2.5-coder-32b-instruct',
          '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
        ];
      case 'reasoning':
      case 'fast':
      default:
        return [
          '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
          '@cf/mistralai/mistral-small-3.1-24b-instruct',
        ];
    }
  }

  async sendChatRequest({ account, payload }) {
    const url = `https://api.cloudflare.com/client/v4/accounts/${account.accountId}/ai/v1/chat/completions`;
    return axios.post(url, payload, {
      headers: {
        Authorization: `Bearer ${account.apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 18_000,
    });
  }

  async generate({
    messages,
    systemPrompt = '',
    taskType = 'fast',
    temperature = 0.35,
    maxTokens = 4096,
    jsonMode = false,
  }) {
    if (!this.isAvailable()) {
      throw new Error('No Cloudflare Workers AI accounts configured.');
    }

    const formattedMessages = [];
    if (systemPrompt) {
      formattedMessages.push({ role: 'system', content: systemPrompt });
    }
    formattedMessages.push(...messages);

    const models = this.getModelsForTask(taskType);
    let lastError = null;

    for (const modelName of models) {
      const account = this.getNextAccount();
      const basePayload = {
        model: modelName,
        messages: formattedMessages,
        temperature,
        max_tokens: Math.min(Math.max(maxTokens, 512), 4096),
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      };

      try {
        let res;
        try {
          res = await this.sendChatRequest({ account, payload: basePayload });
        } catch (firstErr) {
          if (jsonMode && firstErr?.response?.status === 400) {
            const { response_format, ...fallbackPayload } = basePayload;
            res = await this.sendChatRequest({ account, payload: fallbackPayload });
          } else {
            throw firstErr;
          }
        }

        const text = res.data?.choices?.[0]?.message?.content;
        if (!text) {
          throw new Error(`Empty response from Cloudflare (${modelName})`);
        }

        return {
          text,
          provider: this.name,
          model: modelName,
          keyUsed: account.id,
          tier: 'TIER_3D_CLOUDFLARE',
        };
      } catch (err) {
        lastError = err;
        const status = err?.response?.status;
        const apiMsg = err?.response?.data?.errors?.[0]?.message || err?.response?.data?.error?.message || err.message;
        const isPlanRestriction = apiMsg.includes('Workers Free plan');
        if (!isPlanRestriction && (status === 429 || status === 401 || status === 403)) {
          this.markRateLimited(account.id);
        }
        console.warn(`[XERIF-AI CloudflareProvider] ⚠️ تعذر استخدام ${modelName} (${account.id}): ${apiMsg}`);
      }
    }

    throw new Error(
      `All Cloudflare models failed. Last error: ${lastError?.response?.data?.errors?.[0]?.message || lastError?.message}`
    );
  }
}