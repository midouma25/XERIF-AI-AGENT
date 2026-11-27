import fs from 'node:fs';
import path from 'node:path';

const STATE_DIR = process.cwd().toLowerCase().endsWith('\\backend')
  ? path.resolve(process.cwd(), 'data', 'session-states')
  : path.resolve(process.cwd(), 'backend', 'data', 'session-states');

fs.mkdirSync(STATE_DIR, { recursive: true });

const CURRENT_YEAR = new Date().getFullYear();

const CORE_KERNEL = `
[النواة التشغيلية لوكيل XERIF-AI AGENT - السنة الحالية: ${CURRENT_YEAR}]:
1. الاستمرارية والربط الذكي بالمحادثة:
- اقرأ قسم [سجل استمرارية المحادثة] والرسائل الأخيرة بعناية قبل أي خطوة.
- اربط إجابتك الجديدة وتنفيذك مباشرةً بما سبق في هذه المحادثة (الملفات التي أنشأناها، التقنيات، والقرارات المتفق عليها).
2. كفاءة التنفيذ والأدوات:
- إذا كان السؤال استشارياً أو تحليلياً أو مراجعة كود لا تتطلب إنشاء/تعديل ملفات على القرص، أجب فوراً عبر action="final_answer" دون استدعاء أدوات.
- عند تعديل ملف سبق إنشاؤه في هذه الجلسة، اقرأه أولاً للتحقق من صيغة التصدير (exports) قبل التعديل أو الاستيراد.
- جميع الملفات الجديدة تُحفظ داخل مجلد العمل المحدد فقط، ويُمنع الكتابة داخل مجلدات النظام.
- التزم بلغة المستخدم التزاماً كاملاً في finalResponse (العربية الفصحى الواضحة مع إبقاء الأكواد وأسماء الملفات بالإنجليزية).`;

const DOMAIN_CARTRIDGES = {
  REVIEW: `
[خرطوشة التدقيق الأمني ومراجعة الأكواد]:
- حلّل الكود المرفق تحليلاً جراحياً مبنياً على الأسطر والدوال الفعلية فقط.
- صنّف الملاحظات إلى: (1) ثغرات أمنية أو منطقية حرجة، (2) مشاكل الأداء وإدارة الحالة، (3) تحسينات معمارية وتجربة مستخدم.
- أرفق التعديل البرمجي الدقيق لكل نقطة، وتجنب أي نصائح عامة غير مرتبطة بالكود.`,

  FRONTEND: `
[خرطوشة تطوير الواجهات والويب الاحترافية]:
- اجمع HTML و CSS (<style>) و JavaScript (<script>) في ملف HTML واحد متكامل ذاتياً لتسهيل المعاينة الفورية، إلا إذا طلب المستخدم إطار عمل محدد (مثل React/Next.js) أو ملفات منفصلة.
- استخدم أيقونات SVG مدمجة، وخطوطاً عربية حقيقية من Google Fonts مع <html lang="ar" dir="rtl"> وسنة ${CURRENT_YEAR}.
- تجنب innerHTML لمدخلات المستخدم لمنع XSS، ولا تترك روابط ميتة أو تعليقات TODO.`,

  BACKEND: `
[خرطوشة هندسة الخوادم والسكربتات والأمن]:
- اكتب كوداً نظيفاً قابلاً للتشغيل الفوري مع معالجة شاملة للأخطاء (try/catch) والتحقق الصارم من المدخلات.
- يُمنع تثبيت أي مفاتيح سرية (API Keys) داخل الكود؛ استخدم متغيرات البيئة (process.env).
- عند استيراد وحدات محلية، تأكد من تطابق Named Exports مع Default Exports.`,

  DEBUG: `
[خرطوشة التشخيص الجراحي وإصلاح الأعطال]:
- تتبّع السبب الجذري للعطل من سجل الخطأ الفعلي والكود المرتبط به بدلاً من الحلول السطحية.
- حافظ على جميع الميزات العاملة السابقة عند تطبيق الإصلاح.`,

  GENERAL: `
[خرطوشة التحليل المعماري والاستشارة التقنية]:
- قدّم تحليلاً عملياً مباشراً مبنياً على سياق المحادثة والأدوات المتاحة، مع خطوات تنفيذية واضحة.`,
};

export class PromptBuilder {
  constructor() {
    this.memoryCache = new Map();
  }

  getStateFilePath(sessionId) {
    const safeId = String(sessionId || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
    return path.join(STATE_DIR, `${safeId}.json`);
  }

  loadSessionState(sessionId) {
    if (this.memoryCache.has(sessionId)) {
      return this.memoryCache.get(sessionId);
    }
    const filePath = this.getStateFilePath(sessionId);
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        this.memoryCache.set(sessionId, parsed);
        return parsed;
      }
    } catch {
      // إنشاء حالة جديدة عند تلف الملف
    }
    const fresh = {
      sessionId,
      updatedAt: new Date().toISOString(),
      narrativeSummary: '',
      artifacts: {},
      keyDecisions: [],
    };
    this.memoryCache.set(sessionId, fresh);
    return fresh;
  }

  saveSessionState(sessionId, state) {
    state.updatedAt = new Date().toISOString();
    this.memoryCache.set(sessionId, state);
    try {
      fs.writeFileSync(this.getStateFilePath(sessionId), JSON.stringify(state, null, 2), 'utf8');
    } catch {
      // عدم تعطيل التنفيذ عند تعذر الكتابة
    }
  }

  extractArtifactDigest(filePath, content) {
    const text = String(content || '');
    const ext = path.extname(filePath).toLowerCase();
    const details = [`حجم الملف: ${text.length} حرف`];

    if (ext === '.html' || ext === '.htm') {
      const titleMatch = text.match(/<title[^>]*>([^<]+)<\/title>/i);
      if (titleMatch) details.push(`العنوان: "${titleMatch[1].trim()}"`);
    } else if (['.js', '.ts', '.jsx', '.tsx', '.py'].includes(ext)) {
      const funcs = [...text.matchAll(/(?:function|def|class)\s+([a-zA-Z0-9_]+)/g)]
        .map((m) => m[1])
        .slice(0, 12);
      if (funcs.length > 0) details.push(`المكونات/الدوال: ${funcs.join(', ')}`);
      const exportMatch = text.match(/module\.exports\s*=\s*(\{[^}]+\}|[a-zA-Z0-9_]+)/);
      if (exportMatch) details.push(`التصدير: ${exportMatch[1].replace(/\s+/g, ' ')}`);
    }

    return details.join(' | ');
  }

  recordArtifact(sessionId, filePath, content) {
    const state = this.loadSessionState(sessionId);
    state.artifacts[filePath] = {
      digest: this.extractArtifactDigest(filePath, content),
      updatedAt: new Date().toISOString(),
    };
    this.saveSessionState(sessionId, state);
  }

  async consolidateSessionInBackground({ sessionId, userMessage, assistantResponse, modelRouter }) {
    try {
      const state = this.loadSessionState(sessionId);
      const compactPrompt = `أنت وحدة ضغط الذاكرة الدلالية لوكيل XERIF-AI.
حدّث "ملخص استمرارية المحادثة" في 4 إلى 6 نقاط مركزة باللغة العربية فقط (بحد أقصى 900 حرف):
- الهدف الأساسي للمستخدم وتفضيلاته الصريحة.
- ما تم إنجازه فعلياً والملفات التي أُنشئت أو عُدّلت.
- أي قرارات أو تعديلات طُلب اعتمادها أو تجنبها.

الملخص السابق:
${state.narrativeSummary || 'لا يوجد (بداية المحادثة)'}

التفاعل الجديد:
المستخدم: ${String(userMessage || '').slice(0, 800)}
المساعد: ${String(assistantResponse || '').slice(0, 800)}

أعد النص المحدّث للملخص مباشرة بدون مقدمات أو JSON.`;

      const res = await modelRouter.generate({
        messages: [{ role: 'user', content: compactPrompt }],
        taskType: 'fast',
        temperature: 0.1,
        maxTokens: 512,
        jsonMode: false,
      });

      if (res?.text && res.text.trim().length > 20) {
        state.narrativeSummary = res.text.trim().slice(0, 1400);
        this.saveSessionState(sessionId, state);
      }
    } catch {
      // تجاهل أخطاء الخلفية بصمت
    }
  }

  detectDomain(userMessage = '') {
    const msg = String(userMessage).toLowerCase();
    // أولوية قصوى لطلبات مراجعة الكود والتدقيق الأمني حتى لو احتوى الكود المرفق على React أو HTML
    if (
      /(مراجعة|راجع|استخراج الثغرات|ثغرات|تدقيق|نقد|تقييم شامل|code review|audit|vulnerabilit|security check|find bugs)/i.test(
        msg
      )
    ) {
      return 'REVIEW';
    }
    if (/(html|css|landing|ui|ux|page|website|frontend|react|next|صفحة|واجهة|تصميم|موقع|هبوط|متجر)/.test(msg)) {
      return 'FRONTEND';
    }
    if (/(error|bug|fix|issue|crash|timeout|400|429|500|خطأ|عطل|مشكلة|إصلاح|فشل)/.test(msg)) {
      return 'DEBUG';
    }
    if (/(api|backend|node|express|python|script|server|database|sql|json|سكريبت|بايثون|خادم|قاعدة بيانات)/.test(msg)) {
      return 'BACKEND';
    }
    return 'GENERAL';
  }

  buildContinuityBlock(sessionId) {
    const state = this.loadSessionState(sessionId);
    const artifactEntries = Object.entries(state.artifacts || {});
    if (!state.narrativeSummary && artifactEntries.length === 0) {
      return '';
    }

    const lines = ['\n[سجل استمرارية المحادثة والذاكرة الحية لهذه الجلسة]:'];
    if (state.narrativeSummary) {
      lines.push(`• ملخص ما دار في المحادثة:\n${state.narrativeSummary}`);
    }
    if (artifactEntries.length > 0) {
      lines.push('• الملفات المُنشأة أو المعدّلة في هذه الجلسة:');
      for (const [file, info] of artifactEntries.slice(-8)) {
        lines.push(`  - ${file} (${info.digest})`);
      }
    }
    return lines.join('\n');
  }

  buildSystemPrompt({ basePrompt, sessionId, userMessage, modeOverride = null }) {
    const domain = this.detectDomain(userMessage);
    const isLocalMode = modeOverride === 'local';
    const continuityBlock = this.buildContinuityBlock(sessionId);

    if (isLocalMode) {
      return `${basePrompt}\n${CORE_KERNEL}\n${continuityBlock}`;
    }

    const cartridge = DOMAIN_CARTRIDGES[domain] || DOMAIN_CARTRIDGES.GENERAL;
    return `${basePrompt}\n${CORE_KERNEL}\n${cartridge}\n${continuityBlock}`;
  }

  buildWindowedMessages(recentMessages = [], maxChars = 4800) {
    const slice = recentMessages.slice(-8);
    const compacted = slice.map((m) => {
      const raw = String(m?.content || '');
      if (raw.length <= 1100) {
        return { role: m.role, content: raw };
      }
      const head = raw.slice(0, 650);
      const tail = raw.slice(-300);
      return {
        role: m.role,
        content: `${head}\n... [تم ضغط الجزء الأوسط مع الاحتفاظ بالسياق الكامل في سجل الجلسة] ...\n${tail}`,
      };
    });

    while (
      compacted.length > 2 &&
      compacted.reduce((sum, item) => sum + item.content.length, 0) > maxChars
    ) {
      compacted.shift();
    }

    return compacted;
  }
}

export const promptBuilder = new PromptBuilder();