import fs from 'node:fs';
import path from 'node:path';
import axios from 'axios';
import Groq from 'groq-sdk';
import { config } from './src/config/env.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function formatTokens(num) {
  if (!num || Number.isNaN(Number(num))) return 'غير محدد';
  const n = Number(num);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M (${n.toLocaleString()})`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K (${n.toLocaleString()})`;
  return String(n);
}

function classifyGeminiRole(modelId, outputTokens, isCallable) {
  if (!isCallable) return '❌ غير متاح مجاناً (حصة 0 أو متوقف)';
  const id = modelId.toLowerCase();
  if (id.includes('embedding') || id.includes('tts') || id.includes('imagen') || id.includes('veo')) {
    return '🚫 مستبعد (صوت/تضمين/توليد صور)';
  }
  if (id.includes('pro') && outputTokens >= 32000) {
    return '🏗️ هندسة معمارية وأكواد معقدة (Heavy Architect)';
  }
  if (id.includes('flash-lite') || id.includes('8b') || id.includes('gemma-3-4b')) {
    return '⚡ تحقق ذاتي سريع وضغط سياق (Fast Verifier)';
  }
  if (id.includes('flash') || id.includes('gemma')) {
    return '🧠 العمود الفقري لحلقة الوكيل + أكواد + رؤية (Primary Agent)';
  }
  return '🛠️ مهام عامة';
}

function classifyGroqRole(modelId, tpmLimit, isCallable) {
  if (!isCallable) return '❌ غير متاح أو محظور على المفتاح';
  const id = modelId.toLowerCase();
  if (id.includes('whisper') || id.includes('tts') || id.includes('guard') || id.includes('safeguard')) {
    return '🚫 مستبعد (صوت/حماية)';
  }
  if (id.includes('gpt-oss-120b') || id.includes('deepseek') || id.includes('qwen')) {
    return '🧩 استدلال عميق وكتابة أكواد (Reasoning / Code)';
  }
  if (id.includes('70b') || id.includes('llama-4')) {
    return '🚀 احتياطي سحابي سريع للوكيل (Cloud Backup Agent)';
  }
  if (id.includes('8b') || id.includes('instant') || (tpmLimit && Number(tpmLimit) >= 15000)) {
    return '⚡ تلخيص، تحسين برومبت، وتحقق سريع (Ultra-Fast Router)';
  }
  return '🛠️ مهام مساعدة';
}

async function auditGemini() {
  const keys = config.keys?.gemini || [];
  console.log(`\n==================== 🔵 فحص مفاتيح ونماذج GOOGLE GEMINI (${keys.length} مفاتيح) ====================`);

  if (keys.length === 0) {
    console.log('⚠️ لا توجد مفاتيح Gemini مسجلة في ملف .env');
    return { validKeys: 0, models: [] };
  }

  let activeKey = null;
  let rawModels = [];

  // 1. فحص صحة كل مفتاح
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    try {
      const res = await axios.get(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${k}`,
        { timeout: 10_000 }
      );
      console.log(`  ✅ المفتاح GEMINI_${i + 1}: نشط وصالح`);
      if (!activeKey) {
        activeKey = k;
        rawModels = res.data?.models || [];
      }
    } catch (err) {
      const msg = err?.response?.data?.error?.message || err.message;
      console.log(`  ❌ المفتاح GEMINI_${i + 1}: معطل (${msg})`);
    }
  }

  if (!activeKey) {
    return { validKeys: 0, models: [] };
  }

  // 2. تصفية النماذج النصية/متعددة الوسائط واختبارها حياً
  const candidateModels = rawModels
    .filter(
      (m) =>
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes('generateContent')
    )
    .map((m) => ({
      id: m.name.replace(/^models\//, ''),
      displayName: m.displayName || '',
      inputLimit: m.inputTokenLimit || 0,
      outputLimit: m.outputTokenLimit || 0,
    }))
    .filter(
      (m) =>
        (m.id.includes('gemini') || m.id.includes('gemma')) &&
        !m.id.includes('embedding') &&
        !m.id.includes('tts') &&
        !m.id.includes('image') &&
        !m.id.includes('computer-use') &&
        !m.id.includes('deep-research')
    );

  const results = [];
  console.log(`\n⏳ جاري إجراء اختبار نبضة حية على ${candidateModels.length} نموذج من Gemini لقياس الاستجابة والحصة المجانية...`);

  for (const m of candidateModels) {
    const start = Date.now();
    let isCallable = false;
    let latencyMs = null;
    let statusNote = 'يعمل بنجاح';

    try {
      await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/${m.id}:generateContent?key=${activeKey}`,
        {
          contents: [{ role: 'user', parts: [{ text: 'Reply with OK' }] }],
          generationConfig: { maxOutputTokens: 8, temperature: 0 },
        },
        { timeout: 15_000 }
      );
      isCallable = true;
      latencyMs = Date.now() - start;
    } catch (err) {
      const apiMsg = String(err?.response?.data?.error?.message || err.message);
      if (apiMsg.includes('limit: 0')) statusNote = 'حصة مجانية = 0';
      else if (apiMsg.includes('no longer available')) statusNote = 'متوقف من Google';
      else if (err?.response?.status === 429) statusNote = 'مضغوط حالياً (429)';
      else statusNote = apiMsg.slice(0, 45);
    }

    const recommendedRole = classifyGeminiRole(m.id, m.outputLimit, isCallable);
    results.push({
      provider: 'Gemini',
      model: m.id,
      status: isCallable ? `✅ متاح (${latencyMs}ms)` : `❌ ${statusNote}`,
      isCallable,
      latencyMs,
      inputTokens: m.inputLimit,
      outputTokens: m.outputLimit,
      role: recommendedRole,
    });

    await sleep(350);
  }

  console.table(
    results.map((r) => ({
      النموذج: r.model,
      الحالة_والسرعة: r.status,
      توكنز_الإدخال: formatTokens(r.inputTokens),
      توكنز_الإخراج: formatTokens(r.outputTokens),
      الاستخدام_المقترح: r.role,
    }))
  );

  return { validKeys: keys.length, models: results };
}

async function auditGroq() {
  const keys = config.keys?.groq || [];
  console.log(`\n==================== 🟠 فحص مفاتيح ونماذج GROQ CLOUD (${keys.length} مفاتيح) ====================`);

  if (keys.length === 0) {
    console.log('⚠️ لا توجد مفاتيح Groq مسجلة في ملف .env');
    return { validKeys: 0, models: [] };
  }

  let activeKey = null;
  let rawModels = [];

  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    try {
      const groq = new Groq({ apiKey: k, timeout: 10_000, maxRetries: 0 });
      const list = await groq.models.list();
      console.log(`  ✅ المفتاح GROQ_${i + 1}: نشط وصالح`);
      if (!activeKey) {
        activeKey = k;
        rawModels = list.data || [];
      }
    } catch (err) {
      console.log(`  ❌ المفتاح GROQ_${i + 1}: معطل (${err.message})`);
    }
  }

  if (!activeKey) {
    return { validKeys: 0, models: [] };
  }

  const candidateModels = rawModels.filter(
    (m) =>
      !m.id.includes('whisper') &&
      !m.id.includes('guard') &&
      !m.id.includes('tts') &&
      !m.id.includes('orpheus') &&
      !m.id.includes('safeguard')
  );

  const results = [];
  console.log(`\n⏳ جاري فحص ${candidateModels.length} نموذج من Groq واستخراج حدود التوكنز في الدقيقة (TPM)...`);

  for (const m of candidateModels) {
    const start = Date.now();
    let isCallable = false;
    let latencyMs = null;
    let tpmLimit = 'غير معروف';
    let rpmLimit = 'غير معروف';
    let statusNote = 'يعمل بنجاح';

    try {
      const response = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model: m.id,
          messages: [{ role: 'user', content: 'Reply OK' }],
          max_tokens: 8,
          temperature: 0,
        },
        {
          headers: {
            Authorization: `Bearer ${activeKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 15_000,
        }
      );

      isCallable = true;
      latencyMs = Date.now() - start;
      tpmLimit = response.headers['x-ratelimit-limit-tokens'] || 'غير محدد';
      rpmLimit = response.headers['x-ratelimit-limit-requests'] || 'غير محدد';
    } catch (err) {
      const apiMsg = String(err?.response?.data?.error?.message || err.message);
      tpmLimit = err?.response?.headers?.['x-ratelimit-limit-tokens'] || 'غير محدد';
      rpmLimit = err?.response?.headers?.['x-ratelimit-limit-requests'] || 'غير محدد';
      statusNote = apiMsg.slice(0, 45);
    }

    const contextWindow = m.context_window || 8192;
    const maxCompletion = m.max_completion_tokens || 4096;
    const recommendedRole = classifyGroqRole(m.id, tpmLimit, isCallable);

    results.push({
      provider: 'Groq',
      model: m.id,
      status: isCallable ? `✅ متاح (${latencyMs}ms)` : `❌ ${statusNote}`,
      isCallable,
      latencyMs,
      contextWindow,
      maxCompletion,
      freeTierTPM: tpmLimit,
      freeTierRPM: rpmLimit,
      role: recommendedRole,
    });

    await sleep(450);
  }

  console.table(
    results.map((r) => ({
      النموذج: r.model,
      الحالة_والسرعة: r.status,
      نافذة_السياق: formatTokens(r.contextWindow),
      الحد_الأقصى_للمخرجات: formatTokens(r.maxCompletion),
      سقف_الدقيقة_TPM: r.freeTierTPM,
      الاستخدام_المقترح: r.role,
    }))
  );

  return { validKeys: keys.length, models: results };
}

async function main() {
  console.log('🚀 بدء التدقيق المعماري الشامل للنماذج والسعات التوكنية لـ XERIF-AI AGENT...');
  const geminiReport = await auditGemini();
  const groqReport = await auditGroq();

  const fullReport = {
    generatedAt: new Date().toISOString(),
    summary: {
      geminiCallableCount: geminiReport.models.filter((m) => m.isCallable).length,
      groqCallableCount: groqReport.models.filter((m) => m.isCallable).length,
    },
    gemini: geminiReport.models,
    groq: groqReport.models,
  };

  const outPath = path.resolve(process.cwd(), 'model-audit-report.json');
  fs.writeFileSync(outPath, JSON.stringify(fullReport, null, 2), 'utf8');

  console.log(`\n📄 تم حفظ التقرير الكامل في: ${outPath}`);
  console.log('💡 انسخ نتائج الجدولين أعلاه (أو محتوى model-audit-report.json) لنبني بناءً عليها التوجيه الذكي الدقيق.');
}

main().catch((err) => {
  console.error('❌ خطأ غير متوقع أثناء الفحص:', err);
});