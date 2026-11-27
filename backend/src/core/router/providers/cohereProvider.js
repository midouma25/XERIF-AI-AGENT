import axios from 'axios';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

/**
 * تطبيع المتجه رياضياً بعد اقتطاع Matryoshka إلى 768 بُعداً
 */
function truncateAndNormalize(vec, targetDim = 768) {
  const sliced = vec.slice(0, targetDim);
  const norm = Math.sqrt(sliced.reduce((sum, v) => sum + v * v, 0)) || 1;
  return sliced.map((v) => v / norm);
}

export class CohereProvider {
  constructor() {
    this.name = 'Cohere-Semantic-Memory';
    this.keyPool = new KeyPool('COHERE', config.keys.cohere, 60_000);
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

  async embed(text, inputType = 'search_document') {
    if (!this.isAvailable()) {
      throw new Error('No Cohere API keys configured.');
    }

    const keyObj = this.keyPool.getNextKey();
    try {
      const res = await axios.post(
        'https://api.cohere.com/v2/embed',
        {
          model: 'embed-v4.0',
          texts: [text],
          input_type: inputType,
          embedding_types: ['float'],
          output_dimension: 1024,
        },
        {
          headers: {
            Authorization: `Bearer ${keyObj.value}`,
            'Content-Type': 'application/json',
          },
          timeout: 20_000,
        }
      );

      const rawVector = res.data?.embeddings?.float?.[0];
      if (!Array.isArray(rawVector) || rawVector.length === 0) {
        throw new Error('Empty embedding vector returned from Cohere.');
      }

      return truncateAndNormalize(rawVector, 768);
    } catch (err) {
      const status = err?.response?.status;
      if (status === 429 || status === 401 || status === 403) {
        this.keyPool.markRateLimited(keyObj.id);
      }
      throw new Error(`Cohere Embed failed (${keyObj.id}): ${err?.response?.data?.message || err.message}`);
    }
  }

  async rerank(query, documents = [], topN = 5) {
    if (!this.isAvailable() || !Array.isArray(documents) || documents.length === 0) {
      return documents.slice(0, topN).map((doc, index) => ({ index, document: doc, relevanceScore: 1 }));
    }

    const keyObj = this.keyPool.getNextKey();
    const normalizedDocs = documents.map((d) => (typeof d === 'string' ? d : d.text || JSON.stringify(d)));

    try {
      const res = await axios.post(
        'https://api.cohere.com/v2/rerank',
        {
          model: 'rerank-v3.5',
          query,
          documents: normalizedDocs,
          top_n: Math.min(topN, normalizedDocs.length),
        },
        {
          headers: {
            Authorization: `Bearer ${keyObj.value}`,
            'Content-Type': 'application/json',
          },
          timeout: 20_000,
        }
      );

      return (res.data?.results || []).map((r) => ({
        index: r.index,
        document: documents[r.index],
        relevanceScore: r.relevance_score,
      }));
    } catch (err) {
      const status = err?.response?.status;
      if (status === 429 || status === 401 || status === 403) {
        this.keyPool.markRateLimited(keyObj.id);
      }
      console.warn(`[XERIF-AI CohereProvider] ⚠️ فشل Rerank، استخدام الترتيب الافتراضي: ${err.message}`);
      return documents.slice(0, topN).map((doc, index) => ({ index, document: doc, relevanceScore: 0.5 }));
    }
  }
}