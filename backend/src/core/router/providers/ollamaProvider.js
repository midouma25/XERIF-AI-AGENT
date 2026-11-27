import axios from 'axios';
import { config } from '../../../config/env.js';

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
      const res = await axios.get(`${this.baseUrl}/api/tags`, { timeout: 3000 });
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
      { timeout: 120_000 }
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
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await axios.post(
          `${this.baseUrl}/api/embeddings`,
          {
            model: this.embedModel,
            prompt: text,
            keep_alive: '10m',
          },
          { timeout: 90_000 }
        );

        if (!response.data?.embedding) {
          throw new Error('Failed to generate local embedding via Ollama.');
        }

        return response.data.embedding;
      } catch (err) {
        if (attempt === 2) throw err;
      }
    }
  }
}