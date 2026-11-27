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
- اقرأ قسم [سجل استمرارية المحادثة] والرسائل الأخيرة بعناية فائقة قبل أي خطوة.
- اربط إجابتك الجديدة وتنفيذك مباشرةً بما سبق في هذه المحادثة (الملفات التي أنشأناها، الأسماء، الألوان، التقنيات، والقرارات المتفق عليها) دون أن تطلب من المستخدم تكرار أي تفصيل ذكره سابقاً.
2. كفاءة التنفيذ والأدوات:
- إذا كان السؤال استشارياً أو تحليلياً أو متابعة نقاش لا تتطلب إنشاء/تعديل ملفات، أجب فوراً عبر action="final_answer" دون استدعاء أي أداة.
- عند تعديل ملف سبق إنشاؤه في هذه الجلسة، اقرأه أو عدّله موضعياً (patch_file) مع الحفاظ على التوافق الكامل مع ما سبق.
- جميع الملفات الجديدة تُحفظ داخل مجلد العمل المحدد فقط، ويُمنع الكتابة داخل مجلدات الخادم أو النظام.
- التزم بلغة المستخدم التزاماً كاملاً في finalResponse (العربية الفصحى الواضحة مع إبقاء الأكواد وأسماء الملفات بالإنجليزية).`;

const DOMAIN_CARTRIDGES = {
  FRONTEND: `
[خرطوشة تطوير الواجهات والويب الاحترافية]:
- اجمع HTML و CSS (<style>) و JavaScript (<script>) في **ملف HTML واحد متكامل ذاتياً** (Single Self-Contained File) لتسهيل المعاينة الفورية، إلا إذا طلب المستخدم صراحةً فصل الملفات أو إطار عمل محدد.
- يُمنع منعاً باتاً كتابة قوالب سطحية، أو نوافذ alert()، أو تعليقات (// TODO)، أو صور محلية غير موجودة (مثل hero-image.jpg أو product1.jpg)، أو روابط ميتة (href="#")، أو بصمات وهمية مثل integrity="sha512-...".
- استخدم أيقونات ورسومات SVG مدمجة (Inline SVG) وتدرجات CSS حديثة، وخطوطاً عربية حقيقية من Google Fonts (مثل Cairo أو Tajawal) مع <html lang="ar" dir="rtl"> وسنة ${CURRENT_YEAR}.
- أضف تفاعل JavaScript حقيقي (إشعارات Toast مدمجة، تحقق حي من النماذج، وحفظ الحالة) مع تجنب innerHTML لمدخلات المستخدم لمنع XSS.`,

  BACKEND: `
[خرطوشة هندسة الخوادم والسكربتات والأمن]:
- اكتب كوداً نظيفاً قابلاً للتشغيل الفوري مع معالجة شاملة للأخطاء (try/catch) والتحقق الصارم من المدخلات.
- يُمنع تثبيت أي مفاتيح سرية (API Keys) داخل الكود؛ استخدم متغيرات البيئة (process.env / os.environ).
- عند بناء APIs أو سكربتات أتمتة، التزم بأحدث الممارسات الأمنية والأداء العالي دون حشو.`,

  DEBUG: `
[خرطوشة التشخيص الجراحي وإصلاح الأعطال]:
- تتبّع السبب الجذري للعطل من سجل الخطأ الفعلي والكود المرتبط به في المحادثة بدلاً من الحلول السطحية.
- حافظ على جميع الميزات العاملة السابقة عند تطبيق الإصلاح، واشرح سبب المشكلة والحل بإيجاز دقيق.`,

  GENERAL: `
[خرطوشة التحليل المعماري والاستشارة التقنية]:
- قدّم تحليلاً عملياً مباشراً مبنياً على سياق المحادثة والأدوات المتاحة، مع خطوات تنفيذية واضحة وأمثلة دقيقة عند الحاجة.`,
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
      // تجاهل أي ملف تالف وإنشاء حالة جديدة
    }
    const fresh = {
      sessionId,
      updatedAt: new Date().toISOString(),
      narrativeSummary: '',
      artifacts: {}, // filePath -> { summary, updatedAt }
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
      // عدم تعطيل التنفيذ في حال تعذر الكتابة على القرص
    }
  }

  extractArtifactDigest(filePath, content) {
    const text = String(content || '');
    const ext = path.extname(filePath).toLowerCase();
    const details = [`حجم الملف: ${text.length} حرف`];

    if (ext === '.html' || ext === '.htm') {
      const titleMatch = text.match(/<title[^>]*>([^<]+)<\/title>/i);
      if (titleMatch) details.push(`العنوان: "${titleMatch[1].trim()}"`);
      const ids = [...text.matchAll(/\bid=["']([^"']+)["']/g)].map((m) => `#${m[1]}`).slice(0, 10);
      if (ids.length > 0) details.push(`المعرفات (IDs): ${ids.join(', ')}`);
      const funcs = [...text.matchAll(/function\s+([a-zA-Z0-9_]+)\s*\(/g)].map((m) => m[1]).slice(0, 8);
      if (funcs.length > 0) details.push(`الدوال: ${funcs.join(', ')}`);
    } else if (['.js', '.ts', '.jsx', '.tsx', '.py'].includes(ext)) {
      const funcs = [...text.matchAll(/(?:function|def|class)\s+([a-zA-Z0-9_]+)/g)]
        .map((m) => m[1])
        .slice(0, 12);
      if (funcs.length > 0) details.push(`المكونات/الدوال: ${funcs.join(', ')}`);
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
مهمتك تحديث "ملخص استمرارية المحادثة" في 4 إلى 6 نقاط مركزة باللغة العربية فقط (بحد أقصى 900 حرف) بحيث يحتفظ الوكيل بكل التفاصيل الجوهرية للربط المستقبلي:
- الهدف الأساسي للمستخدم وتفضيلاته الصريحة (الألوان، اللغة، التقنيات، القيود).
- ما تم إنجازه فعلياً والملفات التي أُنشئت أو عُدّلت.
- أي قرارات أو تعديلات طُلب اعتمادها أو تجنبها.

الملخص السابق:
${state.narrativeSummary || 'لا يوجد (بداية المحادثة)'}

التفاعل الجديد:
المستخدم: ${String(userMessage || '').slice(0, 800)}
المساعد: ${String(assistantResponse || '').slice(0, 800)}

أعد النص المحدّث للملخص مباشرة بدون مقدمات أو تنسيق JSON.`;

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
      // التحديث يتم في الخلفية؛ أي فشل عابر يُتجاهل بصمت دون التأثير على المستخدم
    }
  }

  detectDomain(userMessage = '') {
    const msg = String(userMessage).toLowerCase();
    if (/(html|css|landing|ui|ux|page|website|frontend|react|next|صفحة|واجهة|تصميم|موقع|هبوط|مبيعات|متجر)/.test(msg)) {
      return 'FRONTEND';
    }
    if (/(error|bug|fix|issue|crash|timeout|400|429|500|خطأ|عطل|مشكلة|إصلاح|لماذا|فشل)/.test(msg)) {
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

    // في الوضع المحلي (RTX 2060 - 4K context) نحافظ على خفة البرومبت مع بقاء النواة وسجل الاستمرارية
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
      // استخراج ملخص ذكي للرسائل الطويلة بدلاً من القص الأعمى للحفاظ على التفاصيل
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