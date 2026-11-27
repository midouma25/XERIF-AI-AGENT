import axios from 'axios';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

export class GeminiProvider {
  constructor() {
    this.name = 'Google-Gemini-Cloud';
    this.keyPool = new KeyPool('GEMINI', config.keys.gemini, 65_000);

    // النماذج المعتمدة بناءً على التدقيق الميداني الفعلي لحصة الباقة المجانية
    this.primaryCascade = [
      'gemini-3.6-flash',
      'gemini-3-flash-preview',
      'gemma-4-26b-a4b-it',
      'gemini-3.1-flash-lite',
    ];

    this.fastCascade = [
      'gemini-flash-lite-latest',
      'gemini-3.5-flash-lite',
      'gemini-3.1-flash-lite',
    ];

    // النماذج المتوقفة أو ذات الحصة المجانية الصفرية لاستبعادها فوراً
    this.blockedModels = new Set([
      'gemini-2.5-flash',
      'gemini-2.5-pro',
      'gemini-2.5-flash-lite',
      'gemini-pro-latest',
      'gemini-3.1-pro-preview',
      'gemini-3.1-pro-preview-customtools',
      'gemini-nano-banana-2.1',
      'gemini-omni-flash-preview',
      'gemini-omni-1.1-flash',
      'gemini-omni-1.2-flash',
      'gemini-4-argon',
      'gemini-4-carbon',
      'gemini-4-neon',
      'gemini-3.5-transcribe',
      'gemini-robotics-er-2-preview',
    ]);
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

  async sendGenerateRequest({ modelName, keyValue, payload }) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${keyValue}`;
    return axios.post(url, payload, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 28_000,
    });
  }

  async generate({
    messages,
    systemPrompt = '',
    taskType = 'reasoning',
    temperature = 0.35,
    maxTokens = 12288,
    jsonMode = false,
    images = [],
    preferredModels = null,
  }) {
    if (!this.isAvailable()) {
      throw new Error('No Gemini API keys configured.');
    }

    const baseCascade = taskType === 'fast' ? this.fastCascade : this.primaryCascade;
    const modelsToTry = (preferredModels || baseCascade).filter((m) => !this.blockedModels.has(m));
    const totalKeys = Math.max(1, config.keys.gemini?.length || 1);
    let lastError = null;

    for (const modelName of modelsToTry) {
      const isGemma = modelName.startsWith('gemma');
      const supportsThinking =
        !isGemma && (modelName.includes('3.6') || modelName.includes('3-flash'));

      // تدوير المفاتيح الخمسة على النموذج الأساسي لتعظيم الحصة المجانية في الدقيقة
      const keyAttempts =
        modelName === modelsToTry[0] ? Math.min(totalKeys, 3) : Math.min(totalKeys, 2);

      for (let attempt = 0; attempt < keyAttempts; attempt++) {
        const keyObj = this.keyPool.getNextKey();
        const parts = [];
        const conversationText = messages
          .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
          .join('\n\n');

        if (isGemma && systemPrompt) {
          parts.push({
            text: `System Instructions:\n${systemPrompt}\n\n---\n\n${conversationText}`,
          });
        } else {
          parts.push({ text: conversationText });
        }

        for (const img of images) {
          if (img?.base64 && img?.mimeType) {
            parts.push({
              inlineData: {
                mimeType: img.mimeType,
                data: img.base64,
              },
            });
          }
        }

        const buildPayload = (enableThinking) => ({
          contents: [{ role: 'user', parts }],
          ...(!isGemma && systemPrompt
            ? { systemInstruction: { parts: [{ text: systemPrompt }] } }
            : {}),
          generationConfig: {
            temperature,
            maxOutputTokens: maxTokens,
            ...(jsonMode && !isGemma ? { responseMimeType: 'application/json' } : {}),
            ...(enableThinking
              ? { thinkingConfig: { thinkingBudget: taskType === 'fast' ? 0 : 512 } }
              : {}),
          },
        });

        try {
          let response;
          try {
            response = await this.sendGenerateRequest({
              modelName,
              keyValue: keyObj.value,
              payload: buildPayload(supportsThinking),
            });
          } catch (firstErr) {
            const firstMsg = String(firstErr?.response?.data?.error?.message || '');
            // معالجة ذاتية فورية إذا رفض النموذج thinkingConfig
            if (supportsThinking && firstMsg.includes('thinking')) {
              response = await this.sendGenerateRequest({
                modelName,
                keyValue: keyObj.value,
                payload: buildPayload(false),
              });
            } else {
              throw firstErr;
            }
          }

          const text = response.data?.candidates?.[0]?.content?.parts
            ?.map((p) => p.text || '')
            .join('')
            .trim();

          if (!text) {
            throw new Error(`Empty response from ${modelName}`);
          }

          return {
            text,
            provider: this.name,
            model: modelName,
            keyUsed: keyObj.id,
            tier: taskType === 'fast' ? 'TIER_FAST_LITE' : 'TIER_2_CLOUD_HEAVY',
          };
        } catch (err) {
          lastError = err;
          const status = err?.response?.status;
          const apiMsg = String(err?.response?.data?.error?.message || err.message || '');

          if (
            status === 404 ||
            apiMsg.includes('no longer available') ||
            apiMsg.includes('limit: 0')
          ) {
            this.blockedModels.add(modelName);
            console.warn(`[XERIF-AI GeminiProvider] 🚫 تم استبعاد النموذج غير المتاح: ${modelName}`);
            break;
          }

          if (
            status === 429 ||
            status === 403 ||
            apiMsg.includes('quota') ||
            apiMsg.includes('leaked')
          ) {
            this.keyPool.markRateLimited(keyObj.id);
          }

          console.warn(
            `[XERIF-AI GeminiProvider] ⚠️ تعذر استخدام ${modelName} (${keyObj.id}): ${apiMsg}`
          );
        }
      }
    }

    throw new Error(
      `All Gemini models failed. Last error: ${lastError?.response?.data?.error?.message || lastError?.message}`
    );
  }
}