import axios from 'axios';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

export class GeminiProvider {
  constructor() {
    this.name = 'Google-Gemini-Cloud';
    this.keyPool = new KeyPool('GEMINI', config.keys.gemini, 65_000);
    // تقديم النماذج المتاحة فعلياً في الخطة المجانية أولاً
    this.defaultCascade = [
      'gemma-4-31b-it',
      'gemini-omni-flash-preview',
      'gemini-omni-1.2-flash',
      'gemini-pro-latest',
      'gemini-2.5-flash',
    ];
    this.discoveredModels = null;
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

  async discoverAvailableModels(apiKey) {
    if (this.discoveredModels && this.discoveredModels.length > 0) {
      return this.discoveredModels;
    }
    try {
      const res = await axios.get(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`,
        { timeout: 10_000 }
      );
      const valid = (res.data?.models || [])
        .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => m.name.replace(/^models\//, ''))
        .filter(
          (name) =>
            (name.includes('gemini') || name.includes('gemma')) &&
            !name.includes('embedding') &&
            !name.includes('tts') &&
            !name.includes('image') &&
            !name.includes('lite') &&
            !name.includes('3.1-pro')
        );

      if (valid.length > 0) {
        this.discoveredModels = valid.slice(0, 6);
        return this.discoveredModels;
      }
    } catch {
      // الاعتماد على القائمة الافتراضية
    }
    return this.defaultCascade;
  }

  async generate({
    messages,
    systemPrompt = '',
    temperature = 0.6,
    maxTokens = 8192,
    jsonMode = false,
    images = [],
    preferredModels = null,
  }) {
    if (!this.isAvailable()) {
      throw new Error('No Gemini API keys configured.');
    }

    const firstKey = this.keyPool.getNextKey();
    const discovered = await this.discoverAvailableModels(firstKey.value);
    const modelsToTry = preferredModels || [...new Set([...this.defaultCascade, ...discovered])];
    let lastError = null;

    for (const modelName of modelsToTry) {
      const keyObj = this.keyPool.getNextKey();
      try {
        const genAI = new GoogleGenerativeAI(keyObj.value);
        const isGemma = modelName.startsWith('gemma');

        const model = genAI.getGenerativeModel({
          model: modelName,
          ...(!isGemma && systemPrompt ? { systemInstruction: systemPrompt } : {}),
          generationConfig: {
            temperature,
            maxOutputTokens: maxTokens,
            ...(jsonMode && !isGemma ? { responseMimeType: 'application/json' } : {}),
          },
        });

        const conversationText = messages
          .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
          .join('\n\n');

        const promptParts = [];
        if (isGemma && systemPrompt) {
          promptParts.push(`System Instructions:\n${systemPrompt}\n\n---\n\n${conversationText}`);
        } else {
          promptParts.push(conversationText);
        }

        for (const img of images) {
          if (img?.base64 && img?.mimeType) {
            promptParts.push({
              inlineData: {
                data: img.base64,
                mimeType: img.mimeType,
              },
            });
          }
        }

        const result = await model.generateContent(promptParts);
        const text = result.response.text();

        if (!text) {
          throw new Error(`Empty response from ${modelName}`);
        }

        return {
          text,
          provider: this.name,
          model: modelName,
          keyUsed: keyObj.id,
          tier: 'TIER_2_CLOUD_HEAVY',
        };
      } catch (err) {
        lastError = err;
        const status = err?.status || err?.response?.status;
        if (status === 429 || String(err.message).includes('429')) {
          this.keyPool.markRateLimited(keyObj.id);
        }
        console.warn(`[XERIF-AI GeminiProvider] ⚠️ تعذر استخدام ${modelName} (${keyObj.id}): ${err.message}`);
      }
    }

    throw new Error(`All Gemini models failed. Last error: ${lastError?.message}`);
  }
}