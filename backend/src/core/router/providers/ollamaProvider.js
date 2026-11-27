import axios from 'axios';
import { config } from '../../../config/env.js';

function buildDeterministicFallbackEmbedding(text, dimensions = 768) {
  const vec = new Float32Array(dimensions);
  const clean = String(text || '').toLowerCase();
  for (let i = 0; i < clean.length; i++) {
    const code = clean.charCodeAt(i);
    const idx1 = (code * 31 + i * 7) % dimensions;
    const idx2 = (code * 17 + i * 13) % dimensions;
    vec[idx1] += 1.0;
    vec[idx2] -= 0.5;
  }
  let norm = 0;
  for (let i = 0; i < dimensions; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  return Array.from(vec, (v) => v / norm);
}

export class OllamaProvider {
  constructor() {
    this.name = 'Ollama-Local-RTX2060';
    this.baseUrl = config.ollama.baseUrl;
    this.modelsPath = config.ollama.modelsPath;
    this.coderModel = config.ollama.coderModel;
    this.embedModel = config.ollama.embedModel;
  }

  async checkHealth() {
    try {
      const res = await axios.get(`${this.baseUrl}/api/tags`, { timeout: 2500 });
      const models = (res.data?.models || []).map((m) => m.name);
      return {
        online: true,
        modelsPath: this.modelsPath,
        models,
        coderReady: models.some((m) => m.startsWith(this.coderModel.split(':')[0])),
        embedReady: models.some((m) => m.startsWith(this.embedModel.split(':')[0])),
      };
    } catch {
      return {
        online: false,
        modelsPath: this.modelsPath,
        models: [],
        coderReady: false,
        embedReady: false,
      };
    }
  }

  async generate({
    messages,
    systemPrompt = '',
    model = this.coderModel,
    temperature = 0.25,
    maxTokens = 3072,
    jsonMode = false,
  }) {
    const formattedMessages = [];
    if (systemPrompt) {
      formattedMessages.push({ role: 'system', content: systemPrompt });
    }
    formattedMessages.push(...messages);

    const response = await axios.post(
      `${this.baseUrl}/api/chat`,
      {
        model,
        messages: formattedMessages,
        stream: false,
        keep_alive: '15m',
        ...(jsonMode ? { format: 'json' } : {}),
        options: {
          temperature,
          num_ctx: 4096,
          num_gpu: 99,
          num_predict: maxTokens,
        },
      },
      { timeout: 60_000 }
    );

    const content = response.data?.message?.content;
    if (!content) {
      throw new Error('Ollama returned an empty response.');
    }

    return {
      text: content,
      provider: this.name,
      model,
      tier: 'TIER_1_LOCAL',
    };
  }

  async embed(text) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/api/embeddings`,
        {
          model: this.embedModel,
          prompt: text,
          keep_alive: '10m',
        },
        { timeout: 5000 }
      );

      if (Array.isArray(response.data?.embedding) && response.data.embedding.length > 0) {
        return response.data.embedding;
      }
    } catch {
      // في حال انشغال VRAM أو تأخر Ollama لأكثر من 5 ثوانٍ، نستخدم متجهاً محلياً فورياً بدون تعطيل الوكيل
    }

    return buildDeterministicFallbackEmbedding(text, 768);
  }
}