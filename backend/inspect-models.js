import dotenv from 'dotenv';
import axios from 'axios';

dotenv.config();

function extractKeys(prefix) {
  return Object.keys(process.env)
    .filter((k) => k.startsWith(prefix) && process.env[k]?.trim().length >= 15)
    .sort((a, b) => Number(a.split('_').pop() || 0) - Number(b.split('_').pop() || 0))
    .map((k) => ({ id: k, value: process.env[k].trim() }));
}

function extractCloudflarePairs() {
  const pairs = [];
  const accKeys = Object.keys(process.env)
    .filter((k) => /^CLOUDFLARE_ACCOUNT_ID_\d+$/.test(k))
    .sort((a, b) => Number(a.split('_').pop()) - Number(b.split('_').pop()));

  for (const accKey of accKeys) {
    const idx = accKey.split('_').pop();
    const accountId = (process.env[accKey] || '').trim();
    const apiKey = (process.env[`CLOUDFLARE_API_KEY_${idx}`] || '').trim();
    if (accountId && apiKey) {
      pairs.push({ id: `CLOUDFLARE_ACC_${idx}`, accountId, apiKey });
    }
  }

  if (pairs.length === 0 && process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_KEY_1) {
    pairs.push({
      id: 'CLOUDFLARE_ACC_1',
      accountId: process.env.CLOUDFLARE_ACCOUNT_ID.trim(),
      apiKey: process.env.CLOUDFLARE_API_KEY_1.trim(),
    });
  }
  return pairs;
}

async function auditOpenRouter(keys) {
  console.log('\n======================================================');
  console.log(`🔵 [1] OPENROUTER AUDIT (${keys.length} مفاتيح مكتشفة)`);
  console.log('======================================================');
  if (!keys.length) return console.log('⚠️ لا توجد مفاتيح OPENROUTER_API_KEY_* في .env');

  for (const k of keys) {
    try {
      const authRes = await axios.get('https://openrouter.ai/api/v1/auth/key', {
        headers: { Authorization: `Bearer ${k.value}` },
        timeout: 15000,
      });
      const info = authRes.data?.data || {};
      console.log(`✅ ${k.id}: صالح | الاستهلاك: ${info.usage ?? 0} | الحد: ${info.limit ?? 'Free Tier'}`);
    } catch (err) {
      console.log(`❌ ${k.id}: فشل التحقق (${err.response?.status || err.message})`);
    }
  }

  try {
    const modelsRes = await axios.get('https://openrouter.ai/api/v1/models', {
      headers: { Authorization: `Bearer ${keys[0].value}` },
      timeout: 20000,
    });
    const freeModels = (modelsRes.data?.data || [])
      .filter((m) => m.id.endsWith(':free'))
      .map((m) => ({
        id: m.id,
        context: m.context_length,
        maxOutput: m.top_provider?.max_completion_tokens || 'Auto',
      }));

    console.log(`\n📦 إجمالي النماذج المجانية (:free) المتاحة حالياً: ${freeModels.length} نموذج`);
    console.table(freeModels);
  } catch (err) {
    console.log(`⚠️ تعذر جلب قائمة نماذج OpenRouter: ${err.message}`);
  }
}

async function auditZai(keys) {
  console.log('\n======================================================');
  console.log(`🟣 [2] Z.AI (ZHIPU) AUDIT (${keys.length} مفاتيح مكتشفة)`);
  console.log('======================================================');
  if (!keys.length) return console.log('⚠️ لا توجد مفاتيح ZAI_API_KEY_* في .env');

  for (const k of keys) {
    try {
      const res = await axios.get('https://api.z.ai/api/paas/v4/models', {
        headers: { Authorization: `Bearer ${k.value}` },
        timeout: 15000,
      });
      const models = (res.data?.data || []).map((m) => m.id);
      console.log(`✅ ${k.id}: صالح | النماذج الظاهرة: ${models.length ? models.join(', ') : 'GLM Series'}`);
    } catch (err) {
      // اختبار بديل عبر طلب مصغر إذا كان مسار /models مقيداً
      try {
        await axios.post(
          'https://api.z.ai/api/paas/v4/chat/completions',
          { model: 'glm-4.5-flash', messages: [{ role: 'user', content: 'ping' }], max_tokens: 1 },
          { headers: { Authorization: `Bearer ${k.value}` }, timeout: 15000 }
        );
        console.log(`✅ ${k.id}: صالح (تم التحقق عبر glm-4.5-flash)`);
      } catch (pingErr) {
        console.log(`❌ ${k.id}: فشل التحقق (${pingErr.response?.status || pingErr.message})`);
      }
    }
  }
}

async function auditCloudflare(pairs) {
  console.log('\n======================================================');
  console.log(`🟠 [3] CLOUDFLARE WORKERS AI AUDIT (${pairs.length} حسابات مكتشفة)`);
  console.log('======================================================');
  if (!pairs.length) return console.log('⚠️ لا توجد أزواج CLOUDFLARE_ACCOUNT_ID_* / CLOUDFLARE_API_KEY_* في .env');

  for (const acc of pairs) {
    try {
      const res = await axios.get(
        `https://api.cloudflare.com/client/v4/accounts/${acc.accountId}/ai/models/search?task=Text+Generation&per_page=100`,
        {
          headers: { Authorization: `Bearer ${acc.apiKey}` },
          timeout: 20000,
        }
      );
      const list = res.data?.result || [];
      console.log(`✅ ${acc.id} (${acc.accountId.slice(0, 6)}...): صالح | نماذج Text Generation المتاحة: ${list.length}`);

      if (acc === pairs[0]) {
        const highlights = list
          .filter((m) =>
            ['llama-3.3-70b', 'gpt-oss', 'qwen', 'deepseek', 'gemma', 'mistral'].some((tag) =>
              m.name.toLowerCase().includes(tag)
            )
          )
          .map((m) => ({
            model: m.name,
            description: (m.description || '').slice(0, 65) + '...',
          }));
        console.table(highlights);
      }
    } catch (err) {
      console.log(`❌ ${acc.id}: فشل التحقق (${err.response?.status || err.message})`);
    }
  }
}

async function run() {
  console.log('🛡️ بدء الفحص الاستطلاعي لترسانة مفاتيح XERIF-AI AGENT...');
  const openRouterKeys = extractKeys('OPENROUTER_API_KEY');
  const zaiKeys = extractKeys('ZAI_API_KEY');
  const cfPairs = extractCloudflarePairs();

  await auditOpenRouter(openRouterKeys);
  await auditZai(zaiKeys);
  await auditCloudflare(cfPairs);

  console.log('\n🏁 انتهى الفحص.');
}

run();