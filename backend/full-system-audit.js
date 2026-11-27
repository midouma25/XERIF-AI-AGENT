import axios from 'axios';
import { config } from './src/config/env.js';
import { modelRouter } from './src/core/router/ModelRouter.js';

const TEST_PROMPT = [{ role: 'user', content: 'Reply with exact word: READY' }];
const JSON_TEST_PROMPT = [
  { role: 'user', content: 'Return a JSON object with keys "status" set to "ok" and "agent" set to "XERIF".' },
];

async function measureCall(layerName, fn) {
  const start = Date.now();
  try {
    const res = await fn();
    return {
      Layer: layerName,
      Status: '✅ PASS',
      Model: res.model || 'N/A',
      KeyUsed: res.keyUsed || 'LOCAL',
      Latency: `${Date.now() - start} ms`,
      Details: (res.details || res.text || '').replace(/\s+/g, ' ').slice(0, 45),
    };
  } catch (err) {
    return {
      Layer: layerName,
      Status: '❌ FAIL',
      Model: '-',
      KeyUsed: '-',
      Latency: `${Date.now() - start} ms`,
      Details: err.message.slice(0, 60),
    };
  }
}

async function runFullAudit() {
  console.log('\n====================================================================');
  console.log('🛡️  XERIF-AI AGENT — الفحص العملياتي الكلي لجميع الطبقات والمفاتيح');
  console.log('====================================================================\n');

  console.log('📊 جرد المفاتيح والحسابات المحمّلة من (.env):');
  console.table({
    Gemini_Keys: config.keys.gemini.length,
    Groq_Keys: config.keys.groq.length,
    OpenRouter_Keys: config.keys.openRouter.length,
    Zai_Keys: config.keys.zai.length,
    Cloudflare_Accounts: config.cloudflareAccounts.length,
    Cohere_Keys: config.keys.cohere.length,
  });

  const results = [];

  // 1. فحص طبقة التوليد السحابية والمحلية بشكل مباشر لكل مزود
  results.push(
    await measureCall('Tier 1: Ollama (Local RTX 2060)', async () => {
      const h = await modelRouter.ollama.checkHealth();
      if (!h.online) throw new Error('Ollama Offline');
      return modelRouter.ollama.generate({ messages: TEST_PROMPT, maxTokens: 20 });
    })
  );

  results.push(
    await measureCall('Tier 2: Gemini Cloud', async () => {
      return modelRouter.gemini.generate({ messages: TEST_PROMPT, maxTokens: 20 });
    })
  );

  results.push(
    await measureCall('Tier 3A: Groq Cloud', async () => {
      return modelRouter.groq.generate({ messages: TEST_PROMPT, maxTokens: 20 });
    })
  );

  results.push(
    await measureCall('Tier 3B: OpenRouter (:free)', async () => {
      return modelRouter.openRouter.generate({ messages: TEST_PROMPT, taskType: 'fast', maxTokens: 30 });
    })
  );

  results.push(
    await measureCall('Tier 3C: Z.ai (GLM-5.3)', async () => {
      return modelRouter.zai.generate({ messages: TEST_PROMPT, taskType: 'fast', maxTokens: 30 });
    })
  );

  results.push(
    await measureCall('Tier 3D: Cloudflare Workers AI', async () => {
      return modelRouter.cloudflare.generate({ messages: TEST_PROMPT, taskType: 'fast', maxTokens: 30 });
    })
  );

  // 2. فحص الذاكرة الدلالية (Cohere Embed + Rerank)
  results.push(
    await measureCall('Tier 4A: Cohere Embed (768d)', async () => {
      const vec = await modelRouter.cohere.embed('XERIF-AI AGENT architecture test', 'search_document');
      return {
        model: 'embed-v4.0',
        keyUsed: 'COHERE_POOL',
        details: `Vector Length = ${vec.length} dims`,
      };
    })
  );

  results.push(
    await measureCall('Tier 4B: Cohere Rerank', async () => {
      const ranked = await modelRouter.rerankDocuments(
        'school timetable generator',
        ['Weather forecast in Tokyo', 'SmartEdu automated school timetable app', 'Pasta recipe'],
        2
      );
      return {
        model: 'rerank-v3.5',
        keyUsed: 'COHERE_POOL',
        details: `Top#1 Score=${ranked[0]?.relevanceScore?.toFixed(3)}`,
      };
    })
  );

  // 3. فحص الموجه الذكي المتكامل + استخراج JSON ذاتي الإصلاح
  results.push(
    await measureCall('Router E2E: Auto + JSON Mode', async () => {
      const out = await modelRouter.generate({
        messages: JSON_TEST_PROMPT,
        taskType: 'coding',
        jsonMode: true,
        requiredJsonKeys: ['status', 'agent'],
        maxTokens: 150,
      });
      return {
        model: `${out.meta.provider} -> ${out.meta.model}`,
        keyUsed: out.meta.keyUsed,
        details: JSON.stringify(out.json),
      };
    })
  );

  console.log('🧪 نتائج الاختبار الحي للطبقات:');
  console.table(results);

  // 4. فحص الخادم الخلفي الحي (إن كان قيد التشغيل)
  try {
    const healthRes = await axios.get(`http://localhost:${config.port}/api/health`, { timeout: 3000 });
    console.log(`🌐 الخادم الخلفي يعمل بنجاح على المنفذ ${config.port} | الحالة:`, healthRes.data?.status || 'ONLINE');
  } catch {
    console.log(`ℹ️ الخادم الخلفي غير مشغّل حالياً على المنفذ ${config.port} (شغّله عبر: npm run dev).`);
  }

  console.log('\n🏁 اكتمل الفحص الكلي بنجاح.\n');
}

runFullAudit();