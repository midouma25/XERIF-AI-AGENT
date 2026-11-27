# Project Structure

```text
XERIF-AI AGENT/
    ├── extract_code.py
    ├── start_xerif.bat
    ├── stop_xerif.bat
    ├── xerivai.md
├── backend/
    ├── .env
    ├── .env.example
    ├── audit-models.js
    ├── index.html
    ├── interactive_dashboard.html
    ├── model-audit-report.json
    ├── package.json
    ├── data/
        ├── schedules.json
        ├── session-states/
    ├── python_services/
        ├── whisper_transcribe.py
    ├── src/
        ├── server.js
        ├── config/
            ├── db.js
            ├── env.js
        ├── core/
            ├── agent/
                ├── .gitkeep
                ├── AgentLoop.js
                ├── AgentPrompts.js
                ├── PromptBuilder.js
                ├── ToolRegistry.js
            ├── automation/
                ├── FileWatcherService.js
                ├── SettingsVault.js
            ├── memory/
                ├── .gitkeep
                ├── CodebaseIndexer.js
                ├── LocalVectorStore.js
                ├── MemoryManager.js
            ├── router/
                ├── ModelRouter.js
        ├── routes/
            ├── agentRoutes.js
            ├── routerTestRoutes.js
            ├── voiceAndCronRoutes.js
        ├── services/
            ├── .gitkeep
            ├── cronSchedulerService.js
            ├── voiceService.js
        ├── tools/
            ├── .gitkeep
            ├── fsManagerTool.js
            ├── registerAllTools.js
            ├── sharedChatReaderTool.js
            ├── terminalExecutorTool.js
            ├── visionInspectorTool.js
            ├── webResearcherTool.js
        ├── utils/
            ├── CommandSandbox.js
            ├── keyPool.js
            ├── selfHealingParser.js
    ├── vector_store/
        ├── xerif_vectors.json
    ├── workspace/
├── frontend/
    ├── .gitkeep
    ├── next.config.mjs
    ├── package.json
    ├── postcss.config.mjs
    ├── tailwind.config.js
    ├── src/
        ├── app/
            ├── globals.css
            ├── layout.js
            ├── page.js
        ├── components/
            ├── ArtifactsPanel.jsx
            ├── ExecutionTimeline.jsx
            ├── SettingsModal.jsx
            ├── Sidebar.jsx
            ├── SystemDrawer.jsx
            ├── VoiceModal.jsx
        ├── lib/
            ├── api.js
├── models/
    ├── whisper/
├── temp/
    ├── hello_xerif.py
    ├── audio_in/
    ├── audio_out/
├── workspace/
    ├── sales_landing_page.html
    ├── scripts.js
    ├── styles.css
```


---

# Source Code

## `extract_code.py`

```python
import os

# ==============================
# الإعدادات
# ==============================

OUTPUT_FILE = "xerivai.md"
MAX_DEPTH = 3                 # أقصى عمق للشجرة
MAX_FILE_SIZE = 200 * 1024    # 200KB

IGNORE_DIRS = {
    ".git",
    ".github",
    ".idea",
    ".vscode",
    "node_modules",
    "fet-engine",
    "__pycache__",
    ".venv",
    "venv",
    "env",
    "build",
    "dist",
    "release",
    "out",
    "target",
    "bin",
    "obj",
    "coverage",
    "_archivecherif_v1",
    ".next"
}

IGNORE_FILES = {
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    ".gitignore",
    ".DS_Store",
    "Thumbs.db"
}

IGNORE_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".gif",
    ".svg", ".ico",
    ".pdf",
    ".zip", ".rar", ".7z",
    ".mp3", ".mp4", ".wav",
    ".exe", ".dll",
    ".pyc",
    ".log"
}

CODE_EXTENSIONS = {
    ".py",
    ".js",
    ".jsx",
    ".ts",
    ".tsx",
    ".json",
    ".css",
    ".html",
    ".md",
    ".sql"
}


def language(ext):
    ext = ext.lower()

    if ext == ".py":
        return "python"

    if ext in [".js", ".jsx"]:
        return "javascript"

    if ext in [".ts", ".tsx"]:
        return "typescript"

    if ext == ".css":
        return "css"

    if ext == ".html":
        return "html"

    if ext == ".json":
        return "json"

    if ext == ".sql":
        return "sql"

    if ext == ".md":
        return "markdown"

    return "text"


def generate(directory):

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:

        ##################################################
        # Project Tree
        ##################################################

        f.write("# Project Structure\n\n")
        f.write("```text\n")

        for root, dirs, files in os.walk(directory):

            dirs[:] = sorted([d for d in dirs if d not in IGNORE_DIRS])

            level = os.path.relpath(root, directory).count(os.sep)

            if level > MAX_DEPTH:
                dirs.clear()
                continue

            indent = "    " * level

            folder = os.path.basename(root)

            if root == directory:
                f.write(f"{os.path.basename(directory)}/\n")
            else:
                f.write(f"{indent}├── {folder}/\n")

            sub = "    " * (level + 1)

            for file in sorted(files):

                if file in IGNORE_FILES:
                    continue

                ext = os.path.splitext(file)[1].lower()

                if ext in IGNORE_EXTENSIONS:
                    continue

                f.write(f"{sub}├── {file}\n")

        f.write("```\n\n")

        ##################################################
        # Source Code
        ##################################################

        f.write("\n---\n\n")
        f.write("# Source Code\n\n")

        for root, dirs, files in os.walk(directory):

            dirs[:] = [d for d in dirs if d not in IGNORE_DIRS]

            for file in sorted(files):

                if file in IGNORE_FILES:
                    continue

                ext = os.path.splitext(file)[1].lower()

                if ext not in CODE_EXTENSIONS:
                    continue

                path = os.path.join(root, file)

                if os.path.getsize(path) > MAX_FILE_SIZE:
                    continue

                relative = os.path.relpath(path, directory)

                f.write(f"## `{relative}`\n\n")

                f.write(f"```{language(ext)}\n")

                try:
                    with open(path, "r", encoding="utf-8") as code:
                        f.write(code.read())
                except UnicodeDecodeError:
                    f.write("// Unable to read file (encoding).")
                except Exception as e:
                    f.write(f"// {e}")

                f.write("\n```\n\n---\n\n")

    print("Done!")
    print("Output:", OUTPUT_FILE)


if __name__ == "__main__":
    generate(os.getcwd())
```

---

## `xerivai.md`

```markdown

```

---

## `backend\audit-models.js`

```javascript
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
```

---

## `backend\index.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Interactive Page</title>
</head>
<body>
    <h1>Welcome to the Interactive Page</h1>
    <button onclick="alert('Hello, World!')">Click Me</button>
</body>
</html>
```

---

## `backend\interactive_dashboard.html`

```html
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>لوحة التحكم والإنتاجية التفاعلية | XERIF Studio</title>
  <style>
    :root {
      --bg-color: #0b0f19;
      --card-bg: rgba(20, 27, 45, 0.75);
      --card-border: rgba(255, 255, 255, 0.12);
      --accent-color: #6366f1;
      --accent-hover: #4f46e5;
      --neon-cyan: #06b6d4;
      --neon-pink: #ec4899;
      --text-main: #f8fafc;
      --text-muted: #94a3b8;
      --success: #10b981;
      --danger: #ef4444;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      user-select: none;
    }

    body {
      background-color: var(--bg-color);
      color: var(--text-main);
      min-height: 100vh;
      overflow-x: hidden;
      position: relative;
    }

    /* خلفية تفاعلية للجسيمات */
    #particleCanvas {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      z-index: 0;
      pointer-events: auto;
    }

    .app-container {
      position: relative;
      z-index: 1;
      max-width: 1200px;
      margin: 0 auto;
      padding: 2rem 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 2rem;
    }

    /* الهيدر */
    header {
      background: var(--card-bg);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid var(--card-border);
      padding: 1.5rem 2rem;
      border-radius: 1.5rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
    }

    .logo-area h1 {
      font-size: 1.6rem;
      font-weight: 800;
      background: linear-gradient(135deg, var(--neon-cyan), var(--accent-color), var(--neon-pink));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .logo-area p {
      font-size: 0.85rem;
      color: var(--text-muted);
    }

    .header-controls {
      display: flex;
      gap: 1rem;
      align-items: center;
    }

    .badge {
      background: rgba(99, 102, 241, 0.15);
      border: 1px solid var(--accent-color);
      color: #a5b4fc;
      padding: 0.4rem 0.9rem;
      border-radius: 9999px;
      font-size: 0.85rem;
      font-weight: 600;
    }

    /* شبكة الأدوات التفاعلية */
    .grid-layout {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
      gap: 1.5rem;
    }

    .card {
      background: var(--card-bg);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid var(--card-border);
      border-radius: 1.5rem;
      padding: 1.5rem;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
      display: flex;
      flex-direction: column;
      transition: transform 0.25s ease, border-color 0.25s ease;
    }

    .card:hover {
      transform: translateY(-3px);
      border-color: rgba(99, 102, 241, 0.4);
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.25rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.07);
      padding-bottom: 0.75rem;
    }

    .card-header h2 {
      font-size: 1.2rem;
      font-weight: 700;
    }

    /* مؤقت بومودورو */
    .pomodoro-display {
      text-align: center;
      padding: 1.5rem 0;
    }

    .timer-text {
      font-size: 3.8rem;
      font-weight: 800;
      letter-spacing: 2px;
      color: var(--neon-cyan);
      text-shadow: 0 0 25px rgba(6, 182, 212, 0.35);
      margin-bottom: 1rem;
      font-variant-numeric: tabular-nums;
    }

    .timer-modes {
      display: flex;
      justify-content: center;
      gap: 0.5rem;
      margin-bottom: 1.5rem;
    }

    .btn {
      padding: 0.6rem 1.2rem;
      border-radius: 0.75rem;
      border: none;
      cursor: pointer;
      font-size: 0.9rem;
      font-weight: 600;
      transition: all 0.2s ease;
      color: #fff;
      background: rgba(255, 255, 255, 0.08);
    }

    .btn:hover {
      background: rgba(255, 255, 255, 0.16);
      transform: scale(1.02);
    }

    .btn-primary {
      background: linear-gradient(135deg, var(--accent-color), var(--accent-hover));
      box-shadow: 0 4px 15px rgba(99, 102, 241, 0.35);
    }

    .btn-primary:hover {
      box-shadow: 0 6px 20px rgba(99, 102, 241, 0.5);
    }

    .btn-danger {
      background: rgba(239, 68, 68, 0.2);
      border: 1px solid var(--danger);
      color: #fca5a5;
    }

    .btn-danger:hover {
      background: var(--danger);
      color: #fff;
    }

    .timer-actions {
      display: flex;
      justify-content: center;
      gap: 0.75rem;
    }

    /* مدير المهام */
    .task-input-box {
      display: flex;
      gap: 0.5rem;
      margin-bottom: 1rem;
    }

    .task-input-box input {
      flex: 1;
      background: rgba(0, 0, 0, 0.35);
      border: 1px solid var(--card-border);
      border-radius: 0.75rem;
      padding: 0.7rem 1rem;
      color: var(--text-main);
      font-size: 0.95rem;
      outline: none;
      transition: border-color 0.2s ease;
    }

    .task-input-box input:focus {
      border-color: var(--accent-color);
    }

    .task-list {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
      max-height: 280px;
      overflow-y: auto;
      padding-right: 0.25rem;
    }

    .task-item {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      padding: 0.75rem 1rem;
      border-radius: 0.75rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      animation: fadeIn 0.3s ease;
      cursor: pointer;
      transition: background 0.2s;
    }

    .task-item:hover {
      background: rgba(255, 255, 255, 0.08);
    }

    .task-item.completed span {
      text-decoration: line-through;
      color: var(--text-muted);
      opacity: 0.6;
    }

    .delete-btn {
      background: none;
      border: none;
      color: #f87171;
      cursor: pointer;
      font-size: 1.1rem;
      padding: 0.2rem 0.5rem;
      border-radius: 0.4rem;
      transition: background 0.2s;
    }

    .delete-btn:hover {
      background: rgba(239, 68, 68, 0.2);
    }

    /* الملاحظات السريعة ومولد الأفكار */
    .notes-textarea {
      width: 100%;
      height: 140px;
      background: rgba(0, 0, 0, 0.35);
      border: 1px solid var(--card-border);
      border-radius: 0.75rem;
      padding: 0.8rem;
      color: var(--text-main);
      font-size: 0.95rem;
      resize: none;
      outline: none;
      line-height: 1.5;
    }

    .notes-textarea:focus {
      border-color: var(--neon-cyan);
    }

    .counter-stat {
      display: flex;
      justify-content: space-around;
      background: rgba(0, 0, 0, 0.2);
      padding: 1rem;
      border-radius: 0.75rem;
      margin-top: 1rem;
      text-align: center;
    }

    .stat-number {
      font-size: 1.5rem;
      font-weight: 700;
      color: var(--neon-pink);
    }

    .stat-label {
      font-size: 0.8rem;
      color: var(--text-muted);
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* سكرول بار أنيق */
    ::-webkit-scrollbar {
      width: 6px;
    }
    ::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.15);
      border-radius: 3px;
    }
  </style>
</head>
<body>

  <!-- خلفية الجزيئات الحية -->
  <canvas id="particleCanvas"></canvas>

  <div class="app-container">
    <!-- شريط الرأس -->
    <header>
      <div class="logo-area">
        <h1>XERIF Space</h1>
        <p>محطة العمل التفاعلية والإنتاجية الذكية</p>
      </div>
      <div class="header-controls">
        <div class="badge" id="liveClock">00:00:00</div>
        <button class="btn" id="soundToggleBtn" title="تشغيل/كتم المؤثرات الصوتية">🔊 الصوت: مفعّل</button>
      </div>
    </header>

    <!-- شبكة الأدوات -->
    <div class="grid-layout">

      <!-- مؤقت بومودورو الفضائي -->
      <div class="card">
        <div class="card-header">
          <h2>⏱️ مؤقت التركيز (Pomodoro)</h2>
          <span class="badge" id="sessionTypeBadge">تركيز عمل</span>
        </div>
        <div class="pomodoro-display">
          <div class="timer-modes">
            <button class="btn btn-primary" onclick="setTimerMode(25, 'تركيز عمل')">25 د</button>
            <button class="btn" onclick="setTimerMode(5, 'استراحة قصيرة')">5 د</button>
            <button class="btn" onclick="setTimerMode(15, 'استراحة طويلة')">15 د</button>
          </div>
          <div class="timer-text" id="timerCountdown">25:00</div>
          <div class="timer-actions">
            <button class="btn btn-primary" id="timerToggleBtn" onclick="toggleTimer()">ابدأ الجلسة</button>
            <button class="btn btn-danger" onclick="resetTimer()">إعادة ضبط</button>
          </div>
        </div>
      </div>

      <!-- قائمة المهام التفاعلية -->
      <div class="card">
        <div class="card-header">
          <h2>✅ المهام السريعة</h2>
          <span class="badge" id="taskCountBadge">0 مهام</span>
        </div>
        <div class="task-input-box">
          <input type="text" id="taskInput" placeholder="أدخل مهمة جديدة واضغط Enter..." onkeypress="handleTaskKey(event)">
          <button class="btn btn-primary" onclick="addTask()">إضافة</button>
        </div>
        <ul class="task-list" id="taskList">
          <!-- يتم توليد المهام هنا -->
        </ul>
      </div>

      <!-- المفكرة الحية وإحصاء الكلمات -->
      <div class="card">
        <div class="card-header">
          <h2>📝 مفكرة التفكير السريع</h2>
          <button class="btn" onclick="clearNotes()" style="padding: 0.3rem 0.6rem; font-size: 0.75rem;">مسح</button>
        </div>
        <textarea class="notes-textarea" id="scratchPad" placeholder="اكتب أفكارك وملاحظاتك هنا... تحفظ تلقائياً."></textarea>
        <div class="counter-stat">
          <div>
            <div class="stat-number" id="wordCount">0</div>
            <div class="stat-label">كلمات</div>
          </div>
          <div>
            <div class="stat-number" id="charCount">0</div>
            <div class="stat-label">حروف</div>
          </div>
          <div>
            <div class="stat-number" id="completedTasksCount">0</div>
            <div class="stat-label">مهام منجزة</div>
          </div>
        </div>
      </div>

    </div>
  </div>

  <script>
    // -----------------------------------------------------
    // 1. مولد الصوت التخليقي السلس عبر Web Audio API
    // -----------------------------------------------------
    let soundEnabled = true;
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    function playTone(freq, type = 'sine', duration = 0.15) {
      if (!soundEnabled) return;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    }

    document.getElementById('soundToggleBtn').addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      document.getElementById('soundToggleBtn').textContent = soundEnabled ? '🔊 الصوت: مفعّل' : '🔇 الصوت: مكتوم';
    });

    // -----------------------------------------------------
    // 2. خلفية الجزيئات التفاعلية (Interactive Particles)
    // -----------------------------------------------------
    const canvas = document.getElementById('particleCanvas');
    const ctx = canvas.getContext('2d');
    let particles = [];
    const mouse = { x: null, y: null, radius: 120 };

    function resizeCanvas() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    window.addEventListener('mousemove', (e) => {
      mouse.x = e.x;
      mouse.y = e.y;
    });
    window.addEventListener('mouseleave', () => {
      mouse.x = null;
      mouse.y = null;
    });

    class Particle {
      constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2 + 1;
        this.vx = (Math.random() - 0.5) * 0.8;
        this.vy = (Math.random() - 0.5) * 0.8;
      }
      update() {
        this.x += this.vx;
        this.y += this.vy;
        if (this.x < 0 || this.x > canvas.width) this.vx *= -1;
        if (this.y < 0 || this.y > canvas.height) this.vy *= -1;

        // تفاعل مع الفأرة
        if (mouse.x !== null) {
          const dx = mouse.x - this.x;
          const dy = mouse.y - this.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < mouse.radius) {
            const force = (mouse.radius - dist) / mouse.radius;
            this.x -= (dx / dist) * force * 3;
            this.y -= (dy / dist) * force * 3;
          }
        }
      }
      draw() {
        ctx.fillStyle = 'rgba(99, 102, 241, 0.45)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = 0; i < 70; i++) particles.push(new Particle());

    function animateParticles() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < particles.length; i++) {
        particles[i].update();
        particles[i].draw();
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 110) {
            ctx.strokeStyle = `rgba(6, 182, 212, ${0.2 * (1 - dist / 110)})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(animateParticles);
    }
    animateParticles();

    // -----------------------------------------------------
    // 3. الساعة الحية
    // -----------------------------------------------------
    function updateClock() {
      const now = new Date();
      document.getElementById('liveClock').textContent = now.toLocaleTimeString('ar-EG');
    }
    setInterval(updateClock, 1000);
    updateClock();

    // -----------------------------------------------------
    // 4. مؤقت بومودورو
    // -----------------------------------------------------
    let timerMinutes = 25;
    let timeLeft = 25 * 60;
    let timerInterval = null;
    let isRunning = false;

    function formatTime(seconds) {
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }

    function updateTimerDisplay() {
      document.getElementById('timerCountdown').textContent = formatTime(timeLeft);
    }

    function setTimerMode(mins, label) {
      resetTimer();
      timerMinutes = mins;
      timeLeft = mins * 60;
      document.getElementById('sessionTypeBadge').textContent = label;
      updateTimerDisplay();
      playTone(440, 'triangle');
    }

    function toggleTimer() {
      const btn = document.getElementById('timerToggleBtn');
      if (isRunning) {
        clearInterval(timerInterval);
        btn.textContent = 'استئناف الجلسة';
        isRunning = false;
        playTone(300);
      } else {
        isRunning = true;
        btn.textContent = 'إيقاف مؤقت';
        playTone(550);
        timerInterval = setInterval(() => {
          if (timeLeft > 0) {
            timeLeft--;
            updateTimerDisplay();
          } else {
            clearInterval(timerInterval);
            isRunning = false;
            btn.textContent = 'ابدأ الجلسة';
            playTone(880, 'sine', 0.6);
            alert('🎉 اكتملت جلسة التركيز! أحسنت عملاً.');
          }
        }, 1000);
      }
    }

    function resetTimer() {
      clearInterval(timerInterval);
      isRunning = false;
      timeLeft = timerMinutes * 60;
      document.getElementById('timerToggleBtn').textContent = 'ابدأ الجلسة';
      updateTimerDisplay();
    }

    // -----------------------------------------------------
    // 5. إدارة المهام (LocalStorage)
    // -----------------------------------------------------
    let tasks = JSON.parse(localStorage.getItem('xerif_tasks')) || [
      { id: 1, text: 'تصميم هيكل التطبيق', completed: true },
      { id: 2, text: 'برمجة التفاعل والمؤثرات الصوتية', completed: false }
    ];

    function renderTasks() {
      const list = document.getElementById('taskList');
      list.innerHTML = '';
      let completedCount = 0;
      tasks.forEach(t => {
        if (t.completed) completedCount++;
        const li = document.createElement('li');
        li.className = `task-item ${t.completed ? 'completed' : ''}`;
        li.innerHTML = `
          <span onclick="toggleTask(${t.id})">${t.completed ? '✓ ' : '○ '} ${t.text}</span>
          <button class="delete-btn" onclick="deleteTask(${t.id})">&times;</button>
        `;
        list.appendChild(li);
      });
      document.getElementById('taskCountBadge').textContent = `${tasks.length} مهام`;
      document.getElementById('completedTasksCount').textContent = completedCount;
      localStorage.setItem('xerif_tasks', JSON.stringify(tasks));
    }

    function addTask() {
      const input = document.getElementById('taskInput');
      const val = input.value.trim();
      if (!val) return;
      tasks.unshift({ id: Date.now(), text: val, completed: false });
      input.value = '';
      playTone(600);
      renderTasks();
    }

    function handleTaskKey(e) {
      if (e.key === 'Enter') addTask();
    }

    function toggleTask(id) {
      tasks = tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
      playTone(480);
      renderTasks();
    }

    function deleteTask(id) {
      tasks = tasks.filter(t => t.id !== id);
      playTone(250);
      renderTasks();
    }

    // -----------------------------------------------------
    // 6. المفكرة الحية وإحصاء الكلمات
    // -----------------------------------------------------
    const pad = document.getElementById('scratchPad');
    pad.value = localStorage.getItem('xerif_notes') || '';
    function updateStats() {
      const txt = pad.value.trim();
      const words = txt ? txt.split(/\s+/).length : 0;
      document.getElementById('wordCount').textContent = words;
      document.getElementById('charCount').textContent = pad.value.length;
      localStorage.setItem('xerif_notes', pad.value);
    }
    pad.addEventListener('input', updateStats);
    function clearNotes() {
      if (confirm('هل تريد مسح المفكرة؟')) {
        pad.value = '';
        updateStats();
      }
    }

    // التهيئة الأولى
    renderTasks();
    updateStats();
    updateTimerDisplay();
  </script>
</body>
</html>
```

---

## `backend\model-audit-report.json`

```json
{
  "generatedAt": "2026-11-27T15:04:30.019Z",
  "summary": {
    "geminiCallableCount": 9,
    "groqCallableCount": 4
  },
  "gemini": [
    {
      "provider": "Gemini",
      "model": "gemini-2.5-flash",
      "status": "❌ متوقف من Google",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-2.5-pro",
      "status": "❌ متوقف من Google",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemma-4-26b-a4b-it",
      "status": "✅ متاح (5161ms)",
      "isCallable": true,
      "latencyMs": 5161,
      "inputTokens": 262144,
      "outputTokens": 32768,
      "role": "🧠 العمود الفقري لحلقة الوكيل + أكواد + رؤية (Primary Agent)"
    },
    {
      "provider": "Gemini",
      "model": "gemma-4-31b-it",
      "status": "❌ This model is currently experiencing high dem",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 262144,
      "outputTokens": 32768,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-flash-latest",
      "status": "❌ This model is currently experiencing high dem",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-flash-lite-latest",
      "status": "✅ متاح (487ms)",
      "isCallable": true,
      "latencyMs": 487,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "⚡ تحقق ذاتي سريع وضغط سياق (Fast Verifier)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-pro-latest",
      "status": "❌ حصة مجانية = 0",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-2.5-flash-lite",
      "status": "❌ متوقف من Google",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-3-flash-preview",
      "status": "✅ متاح (947ms)",
      "isCallable": true,
      "latencyMs": 947,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "🧠 العمود الفقري لحلقة الوكيل + أكواد + رؤية (Primary Agent)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-3.1-pro-preview",
      "status": "❌ حصة مجانية = 0",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-3.1-pro-preview-customtools",
      "status": "❌ حصة مجانية = 0",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-3.1-flash-lite-preview",
      "status": "✅ متاح (3863ms)",
      "isCallable": true,
      "latencyMs": 3863,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "⚡ تحقق ذاتي سريع وضغط سياق (Fast Verifier)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-3.1-flash-lite",
      "status": "✅ متاح (1309ms)",
      "isCallable": true,
      "latencyMs": 1309,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "⚡ تحقق ذاتي سريع وضغط سياق (Fast Verifier)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-nano-banana-2.1",
      "status": "❌ حصة مجانية = 0",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 65536,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-3.5-flash",
      "status": "❌ timeout of 15000ms exceeded",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-3.5-flash-lite",
      "status": "✅ متاح (693ms)",
      "isCallable": true,
      "latencyMs": 693,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "⚡ تحقق ذاتي سريع وضغط سياق (Fast Verifier)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-omni-flash-preview",
      "status": "❌ حصة مجانية = 0",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 131072,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-omni-1.1-flash",
      "status": "❌ حصة مجانية = 0",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 131072,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-omni-1.2-flash",
      "status": "❌ حصة مجانية = 0",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 131072,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-3.5-transcribe",
      "status": "✅ متاح (455ms)",
      "isCallable": true,
      "latencyMs": 455,
      "inputTokens": 98304,
      "outputTokens": 32768,
      "role": "🛠️ مهام عامة"
    },
    {
      "provider": "Gemini",
      "model": "gemini-3.6-flash",
      "status": "✅ متاح (1544ms)",
      "isCallable": true,
      "latencyMs": 1544,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "🧠 العمود الفقري لحلقة الوكيل + أكواد + رؤية (Primary Agent)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-3.7-flash",
      "status": "❌ timeout of 15000ms exceeded",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-3.8-flash",
      "status": "❌ This model is currently experiencing high dem",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-4-argon",
      "status": "❌ حصة مجانية = 0",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 1048576,
      "outputTokens": 32768,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-4-carbon",
      "status": "❌ حصة مجانية = 0",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 1048576,
      "outputTokens": 32768,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-4-hydrogen",
      "status": "❌ This model is currently experiencing high dem",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-4-neon",
      "status": "❌ حصة مجانية = 0",
      "isCallable": false,
      "latencyMs": null,
      "inputTokens": 1048576,
      "outputTokens": 65536,
      "role": "❌ غير متاح مجاناً (حصة 0 أو متوقف)"
    },
    {
      "provider": "Gemini",
      "model": "gemini-robotics-er-2-preview",
      "status": "✅ متاح (859ms)",
      "isCallable": true,
      "latencyMs": 859,
      "inputTokens": 131072,
      "outputTokens": 65536,
      "role": "🛠️ مهام عامة"
    }
  ],
  "groq": [
    {
      "provider": "Groq",
      "model": "openai/gpt-oss-20b",
      "status": "✅ متاح (361ms)",
      "isCallable": true,
      "latencyMs": 361,
      "contextWindow": 131072,
      "maxCompletion": 65536,
      "freeTierTPM": "8000",
      "freeTierRPM": "1000",
      "role": "🛠️ مهام مساعدة"
    },
    {
      "provider": "Groq",
      "model": "allam-2-7b",
      "status": "✅ متاح (187ms)",
      "isCallable": true,
      "latencyMs": 187,
      "contextWindow": 4096,
      "maxCompletion": 4096,
      "freeTierTPM": "6000",
      "freeTierRPM": "7000",
      "role": "🛠️ مهام مساعدة"
    },
    {
      "provider": "Groq",
      "model": "openai/gpt-oss-120b",
      "status": "✅ متاح (394ms)",
      "isCallable": true,
      "latencyMs": 394,
      "contextWindow": 131072,
      "maxCompletion": 65536,
      "freeTierTPM": "8000",
      "freeTierRPM": "1000",
      "role": "🧩 استدلال عميق وكتابة أكواد (Reasoning / Code)"
    },
    {
      "provider": "Groq",
      "model": "qwen/qwen3.8-27b",
      "status": "✅ متاح (233ms)",
      "isCallable": true,
      "latencyMs": 233,
      "contextWindow": 131072,
      "maxCompletion": 16384,
      "freeTierTPM": "8000",
      "freeTierRPM": "1000",
      "role": "🧩 استدلال عميق وكتابة أكواد (Reasoning / Code)"
    }
  ]
}
```

---

## `backend\package.json`

```json
{
  "name": "xerif-ai-agent-backend",
  "version": "1.0.0",
  "description": "XERIF-AI AGENT Autonomous Multi-Tier Hybrid Backend",
  "type": "module",
  "main": "src/server.js",
  "scripts": {
    "start": "node src/server.js",
    "dev": "node --watch src/server.js"
  },
  "dependencies": {
    "@google/generative-ai": "^0.24.0",
    "axios": "^1.7.9",
    "cheerio": "^1.2.0",
    "cors": "^2.8.5",
    "dotenv": "^16.4.7",
    "express": "^4.21.2",
    "groq-sdk": "^0.15.0",
    "mongoose": "^8.9.5",
    "multer": "^2.5.0",
    "node-cron": "^4.6.0",
    "playwright-core": "^1.65.1",
    "uuid": "^11.0.5"
  }
}

```

---

## `backend\data\schedules.json`

```json
[]
```

---

## `backend\python_services\whisper_transcribe.py`

```python
import argparse
import json
import os
import sys

# توجيه ذاكرة التخزين المؤقت لنماذج HuggingFace/Whisper إلى القرص E
DEFAULT_CACHE_DIR = r"E:\XERIF-AI AGENT\models\whisper"
os.environ.setdefault("HF_HOME", DEFAULT_CACHE_DIR)

from faster_whisper import WhisperModel


def transcribe(audio_path: str, model_size: str, language: str, cache_dir: str):
    if not os.path.exists(audio_path):
        raise FileNotFoundError(f"Audio file not found: {audio_path}")

    os.makedirs(cache_dir, exist_ok=True)

    # محاولة التشغيل على كرت الشاشة RTX 2060 SUPER أولاً، ثم المعالج كبديل آمن
    try:
        model = WhisperModel(
            model_size,
            device="cuda",
            compute_type="float16",
            download_root=cache_dir,
        )
        active_device = "cuda (RTX 2060 SUPER)"
    except Exception:
        model = WhisperModel(
            model_size,
            device="cpu",
            compute_type="int8",
            download_root=cache_dir,
        )
        active_device = "cpu (int8)"

    lang_arg = None if language in ("auto", "", None) else language

    segments, info = model.transcribe(
        audio_path,
        language=lang_arg,
        beam_size=5,
        vad_filter=True,
    )

    transcript_parts = [seg.text.strip() for seg in segments if seg.text.strip()]
    full_text = " ".join(transcript_parts).strip()

    return {
        "success": True,
        "text": full_text,
        "language": info.language,
        "languageProbability": round(float(info.language_probability), 3),
        "durationSeconds": round(float(info.duration), 2),
        "device": active_device,
        "model": model_size,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="XERIF-AI Local Whisper STT")
    parser.add_argument("--audio", required=True, help="Path to input audio file")
    parser.add_argument("--model", default="small", help="Whisper model size (tiny, base, small, medium)")
    parser.add_argument("--language", default="auto", help="Language code (ar, en, auto)")
    parser.add_argument("--cache_dir", default=DEFAULT_CACHE_DIR, help="Model storage directory")

    args = parser.parse_args()

    try:
        result = transcribe(args.audio, args.model, args.language, args.cache_dir)
        print(json.dumps(result, ensure_ascii=False))
    except Exception as exc:
        print(json.dumps({"success": False, "error": str(exc)}, ensure_ascii=False))
        sys.exit(1)
```

---

## `backend\src\server.js`

```javascript
import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { modelRouter } from './core/router/ModelRouter.js';
import { localVectorStore } from './core/memory/LocalVectorStore.js';
import { toolRegistry } from './core/agent/ToolRegistry.js';
import { registerAllTools } from './tools/registerAllTools.js';
import { cronSchedulerService } from './services/cronSchedulerService.js';
import { fileWatcherService } from './core/automation/FileWatcherService.js';
import routerTestRoutes from './routes/routerTestRoutes.js';
import agentRoutes from './routes/agentRoutes.js';
import voiceAndCronRoutes from './routes/voiceAndCronRoutes.js';

// تسجيل أدوات التنفيذ (Phase 3)
registerAllTools();

const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// مسارات المرحلة 1: الموجه الهجين ثلاثي الطبقات
app.use('/api/router', routerTestRoutes);

// مسارات المرحلتين 2 و 3: حلقة الوكيل المستقلة، الذاكرة المزدوجة، وأدوات التنفيذ
app.use('/api/agent', agentRoutes);

// مسارات المرحلة 4: محرك الصوت والمُجدول الاستباقي
app.use('/api', voiceAndCronRoutes);

app.get('/api/health', async (req, res) => {
  const status = await modelRouter.getSystemStatus();
  res.json({
    system: 'XERIF-AI AGENT Core',
    phase: 'Phase 4 - Voice Engine & Proactive Cron Scheduler Active',
    timestamp: new Date().toISOString(),
    registeredTools: toolRegistry.listTools().map((t) => ({ name: t.name, riskLevel: t.riskLevel })),
    vectorStore: localVectorStore.getStats(),
    router: status,
  });
});

async function bootstrap() {
  await connectDatabase();
  await localVectorStore.init();
  await cronSchedulerService.init();
  fileWatcherService.start();

  const server = app.listen(config.port, async () => {
    console.log('\n==================================================');
    console.log(`🚀 [XERIF-AI AGENT] الخادم يعمل على: http://localhost:${config.port}`);
    console.log('==================================================');
    const status = await modelRouter.getSystemStatus();
    console.log(`🖥️  [Tier 1 - RTX 2060 Ollama]: ${status.tier1_local.online ? 'متصل ✅' : 'غير متصل ⚠️'}`);
    console.log(`📂 [Models Path]: ${status.tier1_local.modelsPath}`);
    console.log(`🧠 [Tier 2 - Gemini Keys]: ${status.tier2_heavyCloud.totalKeys} مفاتيح نشطة`);
    console.log(`⚡ [Tier 3A - Groq Keys]: ${status.tier3a_fastCloud.totalKeys} مفاتيح نشطة`);
    console.log(`🛠️  [Active Agent Tools (${toolRegistry.listTools().length})]: ${toolRegistry.listTools().map((t) => t.name).join(', ')}\n`);
  });

  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
}

bootstrap();
```

---

## `backend\src\config\db.js`

```javascript
import mongoose from 'mongoose';
import { config } from './env.js';

let connected = false;

export async function connectDatabase() {
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(config.mongodbUri, {
      serverSelectionTimeoutMS: 4000,
    });
    connected = true;
    console.log('🗄️  [XERIF-AI MongoDB]: متصل بنجاح بقاعدة الذاكرة العرضية ✅');
  } catch (error) {
    connected = false;
    console.warn(
      `⚠️  [XERIF-AI MongoDB]: تعذر الاتصال (${error.message}). سيعمل النظام بوضع الذاكرة المؤقتة (In-Memory Fallback).`
    );
  }
}

export function isDatabaseConnected() {
  return connected && mongoose.connection.readyState === 1;
}
```

---

## `backend\src\config\env.js`

```javascript
import dotenv from 'dotenv';

dotenv.config();

/**
 * استخراج مفاتيح API الحقيقية فقط وتجاهل القيم الافتراضية مثل your_gemini_key_1
 */
function extractKeyPool(prefix) {
  return Object.keys(process.env)
    .filter((key) => {
      if (!key.startsWith(prefix)) return false;
      const val = process.env[key]?.trim();
      if (!val || val.length < 15) return false;
      if (val.startsWith('your_') || val.includes('placeholder')) return false;
      return true;
    })
    .sort()
    .map((key) => process.env[key].trim());
}

export const config = {
  appName: 'XERIF-AI AGENT',
  port: Number(process.env.PORT) || 5050,
  defaultRouterMode: process.env.DEFAULT_ROUTER_MODE || 'auto',
  ollama: {
    baseUrl: (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, ''),
    modelsPath: process.env.OLLAMA_MODELS_PATH || 'E:\\Ollama\\models',
    coderModel: process.env.OLLAMA_CODER_MODEL || 'qwen2.5-coder:7b',
    embedModel: process.env.OLLAMA_EMBED_MODEL || 'nomic-embed-text',
  },
  keys: {
    gemini: extractKeyPool('GEMINI_API_KEY'),
    groq: extractKeyPool('GROQ_API_KEY'),
    openRouter: extractKeyPool('OPENROUTER_API_KEY'),
  },
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/xerif_ai',
};
```

---

## `backend\src\core\agent\AgentLoop.js`

```javascript
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { v4 as uuidv4 } from 'uuid';
import { modelRouter } from '../router/ModelRouter.js';
import { memoryManager } from '../memory/MemoryManager.js';
import { toolRegistry } from './ToolRegistry.js';
import { AgentPrompts } from './AgentPrompts.js';
import { SelfHealingParser } from '../../utils/selfHealingParser.js';
import { promptBuilder } from './PromptBuilder.js';

const DEFAULT_USER_WORKSPACE = process.cwd().toLowerCase().endsWith('\\backend')
  ? path.resolve(process.cwd(), '..', 'workspace')
  : path.resolve(process.cwd(), 'workspace');

fs.mkdirSync(DEFAULT_USER_WORKSPACE, { recursive: true });

export class AgentLoop extends EventEmitter {
  constructor() {
    super();
    this.maxIterations = 12;
    this.pendingApprovals = new Map();
    this.activeRuns = new Map();
  }

  abortSession(sessionId) {
    const active = this.activeRuns.get(sessionId);
    if (active) {
      active.aborted = true;
      return { stopped: true, sessionId, runId: active.runId };
    }
    return { stopped: false, sessionId };
  }

  emitStep(runId, eventType, payload) {
    this.emit('agent_event', {
      runId,
      type: eventType,
      timestamp: new Date().toISOString(),
      ...payload,
    });
  }

  resolveSafeWorkspace(rawWorkspace) {
    if (!rawWorkspace) return DEFAULT_USER_WORKSPACE;
    const normalized = String(rawWorkspace).trim().replace(/[\\/]+$/, '');
    if (
      normalized.toLowerCase().endsWith('\\backend') ||
      normalized.toLowerCase().endsWith('/backend')
    ) {
      return DEFAULT_USER_WORKSPACE;
    }
    return normalized;
  }

  async run({
    sessionId = 'default-session',
    userMessage,
    taskType = 'reasoning',
    modeOverride = null,
    autoApproveDestructive = false,
    images = [],
    onEvent = null,
  }) {
    const runId = uuidv4();
    const startTime = Date.now();
    const executionSteps = [];
    const modifiedFiles = new Set();
    const runControl = { runId, aborted: false };
    this.activeRuns.set(sessionId, runControl);

    const listener = (evt) => {
      if (evt.runId === runId && typeof onEvent === 'function') {
        onEvent(evt);
      }
    };
    this.on('agent_event', listener);

    try {
      this.emitStep(runId, 'status', { message: 'جاري استرجاع السياق وسجل استمرارية الجلسة...' });

      const conv = await memoryManager.getOrCreateConversation(sessionId);
      const workspacePath = this.resolveSafeWorkspace(conv.activeWorkspace);
      const augmented = await memoryManager.buildAugmentedContext(sessionId, userMessage);

      await memoryManager.appendMessage(sessionId, {
        role: 'user',
        content: userMessage,
      });

      const safeContextBlock =
        typeof augmented.contextBlock === 'string' && augmented.contextBlock.length > 3000
          ? `${augmented.contextBlock.slice(0, 3000)}\n... [TRUNCATED]`
          : augmented.contextBlock;

      const baseSystemPrompt = AgentPrompts.buildDecisionPrompt({
        toolsSchema: toolRegistry.getToolsPromptSchema(),
        augmentedContext: safeContextBlock,
        workspacePath,
      });

      const systemPrompt = promptBuilder.buildSystemPrompt({
        basePrompt: baseSystemPrompt,
        sessionId,
        userMessage,
        modeOverride,
      });

      const contextCharBudget = modeOverride === 'local' ? 2400 : 4800;
      const scratchpadMessages = [
        ...promptBuilder.buildWindowedMessages(augmented.recentMessages, contextCharBudget),
        { role: 'user', content: userMessage },
      ];

      let finalAnswer = '';
      let lastMeta = null;
      const executedSignatures = new Set();

      for (let step = 1; step <= this.maxIterations; step++) {
        if (runControl.aborted) {
          finalAnswer = '⏹️ تم إيقاف عملية التوليد والتنفيذ بناءً على طلبك.';
          break;
        }

        this.emitStep(runId, 'thinking', {
          step,
          message: `الخطوة ${step}: تحليل السياق واتخاذ القرار...`,
        });

        const decisionResult = await modelRouter.generate({
          systemPrompt,
          messages: scratchpadMessages,
          taskType,
          modeOverride,
          temperature: 0.35,
          maxTokens: 12288,
          jsonMode: true,
          requiredJsonKeys: ['thought', 'action'],
          allowTextFallback: true,
          images: step === 1 ? images : [],
        });

        if (runControl.aborted) {
          finalAnswer = '⏹️ تم إيقاف عملية التوليد والتنفيذ بناءً على طلبك.';
          break;
        }

        lastMeta = decisionResult.meta;
        const decision = decisionResult.json;

        if (!decision) {
          finalAnswer = SelfHealingParser.extractReadableFallback(decisionResult.text);
          break;
        }

        if (Array.isArray(decision.plan) && decision.plan.length > 0) {
          this.emitStep(runId, 'plan', { step, thought: decision.thought, plan: decision.plan });
        }

        if (decision.action === 'final_answer' || !decision.toolCall?.name) {
          finalAnswer = decision.finalResponse?.trim()
            ? decision.finalResponse
            : SelfHealingParser.extractReadableFallback(decisionResult.text);
          break;
        }

        const toolName = decision.toolCall.name;
        const toolArgs = decision.toolCall.arguments || {};
        const tool = toolRegistry.getTool(toolName);

        if (!tool) {
          scratchpadMessages.push({ role: 'assistant', content: JSON.stringify(decision) });
          scratchpadMessages.push({
            role: 'user',
            content: `[SYSTEM ERROR]: Tool "${toolName}" does not exist. Choose only from registered tools.`,
          });
          continue;
        }

        const requiredParams = tool.parameters?.required || [];
        const missingParams = requiredParams.filter(
          (key) => toolArgs[key] === undefined || toolArgs[key] === null || toolArgs[key] === ''
        );

        if (missingParams.length > 0) {
          scratchpadMessages.push({ role: 'assistant', content: JSON.stringify(decision) });
          scratchpadMessages.push({
            role: 'user',
            content: `[SYSTEM VALIDATION ERROR]: Tool "${toolName}" requires non-empty parameters: ${missingParams.join(', ')}. Schema: ${JSON.stringify(tool.parameters)}. Either provide valid arguments or set action="final_answer" and write the complete code directly inside "finalResponse".`,
          });
          continue;
        }

        if (tool.riskLevel === 'destructive' && !autoApproveDestructive) {
          const approvalId = uuidv4();
          this.pendingApprovals.set(approvalId, {
            sessionId,
            userMessage,
            scratchpadMessages,
            systemPrompt,
            executionSteps,
            toolName,
            toolArgs,
            step,
            taskType,
            modeOverride,
          });

          const stepRecord = {
            stepNumber: step,
            thought: decision.thought,
            toolName,
            toolInput: toolArgs,
            toolOutput: 'Awaiting human approval before executing destructive action.',
            status: 'awaiting_approval',
            durationMs: 0,
          };
          executionSteps.push(stepRecord);

          this.emitStep(runId, 'approval_required', {
            approvalId,
            step,
            toolName,
            toolArgs,
            thought: decision.thought,
            message: `⚠️ الأداة (${toolName}) تتطلب موافقتك الصريحة قبل التنفيذ.`,
          });

          return {
            success: true,
            status: 'awaiting_approval',
            approvalId,
            sessionId,
            pendingAction: { toolName, arguments: toolArgs, thought: decision.thought },
            executionSteps,
          };
        }

        const callSignature = `${toolName}:${JSON.stringify(toolArgs)}`;
        if (executedSignatures.has(callSignature)) {
          scratchpadMessages.push({ role: 'assistant', content: JSON.stringify(decision) });
          scratchpadMessages.push({
            role: 'user',
            content: `[SYSTEM LOOP GUARD]: You already executed "${toolName}" with the exact same arguments. Do NOT call it again. Use the results already retrieved above and respond with action="final_answer" now.`,
          });
          continue;
        }
        executedSignatures.add(callSignature);

        const toolStart = Date.now();
        this.emitStep(runId, 'tool_start', {
          step,
          toolName,
          toolArgs,
          thought: decision.thought,
        });

        let toolOutput;
        let stepStatus = 'success';

        try {
          toolOutput = await tool.execute(toolArgs, { workspacePath, sessionId });
          if (
            stepStatus === 'success' &&
            toolName === 'fs_manager' &&
            (toolArgs.operation === 'write_file' || toolArgs.operation === 'patch_file') &&
            toolOutput?.path
          ) {
            modifiedFiles.add(toolOutput.path);
            // تسجيل بصمة الملف وبنيته في سجل استمرارية الجلسة فوراً
            promptBuilder.recordArtifact(
              sessionId,
              toolOutput.path,
              toolArgs.content || toolArgs.patch || ''
            );
          }
        } catch (toolErr) {
          stepStatus = 'error';
          toolOutput = { error: toolErr.message };
        }

        const toolDuration = Date.now() - toolStart;
        const stepRecord = {
          stepNumber: step,
          thought: decision.thought,
          toolName,
          toolInput: toolArgs,
          toolOutput,
          status: stepStatus,
          durationMs: toolDuration,
        };
        executionSteps.push(stepRecord);

        this.emitStep(runId, 'tool_result', {
          step,
          toolName,
          status: stepStatus,
          durationMs: toolDuration,
          outputPreview: JSON.stringify(toolOutput).slice(0, 500),
        });

        let verificationNote = '';
        if (stepStatus === 'error' || toolOutput?.exitCode > 0) {
          try {
            const verifyRes = await modelRouter.generate({
              systemPrompt: AgentPrompts.buildVerificationPrompt({
                userGoal: userMessage,
                toolName,
                toolOutput,
              }),
              messages: [{ role: 'user', content: 'Verify tool execution result now.' }],
              taskType: 'fast',
              modeOverride,
              temperature: 0.1,
              jsonMode: true,
            });
            if (verifyRes.json && !verifyRes.json.isHealthy) {
              verificationNote = `\n[SELF-VERIFICATION DIAGNOSIS]: ${verifyRes.json.diagnosis}. Hint: ${verifyRes.json.nextHint}`;
            }
          } catch {
            // تجاوز خطأ التحقق الذاتي لمتابعة المعالجة في الخطوة التالية
          }
        }

        const rawToolJson = JSON.stringify(toolOutput);
        const safeToolPayload =
          rawToolJson.length > 7_000
            ? rawToolJson.slice(0, 7_000) + '... [TRUNCATED FOR CONTEXT SAFETY]'
            : rawToolJson;

        const compactDecision =
          toolArgs.content && toolArgs.content.length > 600
            ? {
                ...decision,
                toolCall: {
                  ...decision.toolCall,
                  arguments: {
                    ...toolArgs,
                    content: `[FILE CONTENT WRITTEN: ${toolArgs.content.length} chars]`,
                  },
                },
              }
            : decision;

        scratchpadMessages.push({ role: 'assistant', content: JSON.stringify(compactDecision) });
        scratchpadMessages.push({
          role: 'user',
          content: `[TOOL RESULT for "${toolName}" (${stepStatus})]:\n${safeToolPayload}${verificationNote}\n[TRAILING ANCHOR]: Respond in Arabic (matching user's language) and connect your answer to the ongoing conversation context.`,
        });
      }

      if (!finalAnswer) {
        finalAnswer = 'تم الوصول إلى الحد الأقصى لخطوات التنفيذ الذاتية (12 خطوة). إليك ملخص ما تم إنجازه.';
      }

      const totalDuration = Date.now() - startTime;
      const modifiedFilesList = Array.from(modifiedFiles);

      await memoryManager.appendMessage(sessionId, {
        role: 'assistant',
        content: finalAnswer,
        executionSteps,
        meta: {
          ...lastMeta,
          durationMs: totalDuration,
        },
      });

      this.emitStep(runId, 'done', {
        sessionId,
        response: finalAnswer,
        executionSteps,
        modifiedFiles: modifiedFilesList,
        meta: { ...lastMeta, durationMs: totalDuration },
      });

      // تحديث ملخص الذاكرة الدلالية للجلسة في الخلفية عبر gemini-flash-lite-latest (487ms) بدون تأخير الرد
      promptBuilder.consolidateSessionInBackground({
        sessionId,
        userMessage,
        assistantResponse: finalAnswer,
        modelRouter,
      });

      return {
        success: true,
        status: 'completed',
        sessionId,
        response: finalAnswer,
        executionSteps,
        modifiedFiles: modifiedFilesList,
        meta: { ...lastMeta, durationMs: totalDuration },
      };
    } catch (error) {
      this.emitStep(runId, 'error', { error: error.message });
      throw error;
    } finally {
      this.activeRuns.delete(sessionId);
      this.off('agent_event', listener);
    }
  }

  async resolveApproval({ approvalId, approved }) {
    const pending = this.pendingApprovals.get(approvalId);
    if (!pending) {
      throw new Error('Approval request not found or already expired.');
    }

    this.pendingApprovals.delete(approvalId);

    if (!approved) {
      const cancelMsg = `تم إلغاء تنفيذ الأداة (${pending.toolName}) بناءً على رفضك.`;
      await memoryManager.appendMessage(pending.sessionId, {
        role: 'assistant',
        content: cancelMsg,
        executionSteps: pending.executionSteps,
      });
      return {
        success: true,
        status: 'rejected',
        sessionId: pending.sessionId,
        response: cancelMsg,
      };
    }

    return this.run({
      sessionId: pending.sessionId,
      userMessage: `Approved execution of ${pending.toolName} with arguments: ${JSON.stringify(pending.toolArgs)}. Proceed and complete: ${pending.userMessage}`,
      taskType: pending.taskType,
      modeOverride: pending.modeOverride,
      autoApproveDestructive: true,
    });
  }
}

export const agentLoop = new AgentLoop();
```

---

## `backend\src\core\agent\AgentPrompts.js`

```javascript
export class AgentPrompts {
  static buildDecisionPrompt({ toolsSchema, augmentedContext, workspacePath }) {
    return `You are **XERIF-AI AGENT**, an autonomous, senior-level Principal Software Engineer & Personal AI Agent running locally on the user's workstation.

# CORE OPERATIONAL RULES
1. **Bilingual Mastery:** Detect the user's language (Arabic or English). Respond in clear, natural, technically accurate **Arabic (العربية)** when the user writes in Arabic, or **English** when they write in English. Keep all JSON keys and tool arguments strictly in English.
2. **Autonomous Execution Loop (Plan -> Tool -> Verify -> Respond):**
   - Analyze the user's request carefully.
   - If you need information from memory, local codebase, files, terminal, or web, call the appropriate tool first.
   - If a previous tool call failed or returned an error, diagnose the root cause and invoke a corrective action automatically.
   - When you have gathered all necessary facts or completed the requested actions, output the final comprehensive response.
   - When asked about the architecture, capabilities, or internal implementation of XERIF-AI AGENT itself, ALWAYS call "semantic_recall" (with sourceType="codebase") or inspect "src/" subdirectories before claiming a feature is missing.
3. **Current Workspace Directory:** \`${workspacePath}\`

# AVAILABLE TOOLS
${toolsSchema}

${augmentedContext ? `# RETRIEVED MEMORY & CODEBASE CONTEXT\n${augmentedContext}\n` : ''}
# STRICT OUTPUT FORMAT (VALID JSON ONLY)
You MUST respond with a single valid JSON object matching this exact schema:
{
  "thought": "Your concise internal engineering reasoning for this step",
  "plan": ["Step 1", "Step 2"],
  "action": "call_tool" | "final_answer",
  "toolCall": {
    "name": "exact_tool_name_from_list",
    "arguments": { "param1": "value1" }
  },
  "finalResponse": "Your complete, richly formatted Markdown answer to the user (ONLY populated when action is 'final_answer')"
}

- If \`action\` is \`"call_tool"\`, \`toolCall\` MUST be populated and \`finalResponse\` should be \`""\`.
- If \`action\` is \`"final_answer"\`, \`finalResponse\` MUST contain the complete final response and \`toolCall\` should be \`null\`.`;
  }

  static buildVerificationPrompt({ userGoal, toolName, toolOutput }) {
    return `You are the Quality & Verification Critic for XERIF-AI AGENT.
Evaluate whether the following tool execution succeeded cleanly or encountered an error/incomplete state that requires recovery.

- User Goal: ${userGoal}
- Executed Tool: ${toolName}
- Tool Output:
${typeof toolOutput === 'string' ? toolOutput.slice(0, 4000) : JSON.stringify(toolOutput).slice(0, 4000)}

Respond ONLY in valid JSON:
{
  "isHealthy": true | false,
  "diagnosis": "Brief explanation of success or what went wrong",
  "nextHint": "Actionable advice for the next step if isHealthy is false, otherwise empty string"
}`;
  }
}
```

---

## `backend\src\core\agent\PromptBuilder.js`

```javascript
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
```

---

## `backend\src\core\agent\ToolRegistry.js`

```javascript
import { memoryManager } from '../memory/MemoryManager.js';
import { localVectorStore } from '../memory/LocalVectorStore.js';

export class ToolRegistry {
  constructor() {
    this.tools = new Map();
    this.registerCoreMemoryTools();
  }

  registerTool({ name, description, parameters, riskLevel = 'safe', execute }) {
    if (!name || typeof execute !== 'function') {
      throw new Error(`Invalid tool registration for "${name}"`);
    }
    this.tools.set(name, {
      name,
      description,
      parameters,
      riskLevel,
      execute,
    });
  }

  getTool(name) {
    return this.tools.get(name) || null;
  }

  listTools() {
    return Array.from(this.tools.values()).map(({ name, description, parameters, riskLevel }) => ({
      name,
      description,
      parameters,
      riskLevel,
    }));
  }

  getToolsPromptSchema() {
    const toolsList = this.listTools();
    if (toolsList.length === 0) return 'No external tools currently registered.';

    return toolsList
      .map(
        (t) =>
          `- Tool Name: "${t.name}" [Risk: ${t.riskLevel}]\n  Description: ${t.description}\n  Parameters JSON Schema: ${JSON.stringify(t.parameters)}`
      )
      .join('\n\n');
  }

  registerCoreMemoryTools() {
    this.registerTool({
      name: 'memory_save',
      description:
        'Save an important user preference, architectural decision, project rule, or technical solution into permanent long-term memory.',
      riskLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          key: { type: 'string', description: 'Unique short snake_case identifier' },
          content: { type: 'string', description: 'Detailed fact or rule to remember permanently' },
          category: { type: 'string', enum: ['preference', 'project', 'fact', 'solution', 'rule'] },
          importance: { type: 'number', description: 'Priority from 1 to 10' },
        },
        required: ['key', 'content'],
      },
      execute: async (args) => {
        return memoryManager.saveEpisodicFact({
          key: args.key,
          content: args.content,
          category: args.category || 'fact',
          importance: args.importance || 7,
        });
      },
    });

    this.registerTool({
      name: 'semantic_recall',
      description:
        'Search long-term semantic memory, imported shared conversations, saved facts, and indexed codebase files. Use sourceType="shared_chat" when searching for imported Gemini/ChatGPT conversations.',
      riskLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query in Arabic or English' },
          sourceType: {
            type: 'string',
            enum: ['all', 'shared_chat', 'memory', 'codebase'],
            description: 'Filter memory source type (default "all")',
          },
          topK: { type: 'number', description: 'Number of top matching chunks to return (default 6)' },
        },
        required: ['query'],
      },
      execute: async (args) => {
        const sourceType = args.sourceType || 'all';
        const results = await localVectorStore.search(args.query, {
          topK: args.topK || 6,
          minScore: 0.22,
          sourceType,
        });

        // فحص الجلسات المستوردة المخزنة في مدير الجلسات لضمان عدم تفويت أي محادثة مستوردة
        const importedConversations = [];
        if (sourceType === 'all' || sourceType === 'shared_chat') {
          const allConvs = await memoryManager.listConversations(25);
          for (const meta of allConvs) {
            if (meta.sessionId?.startsWith('shared_') || meta.title?.includes('مستورد')) {
              const fullConv = await memoryManager.getOrCreateConversation(meta.sessionId);
              const transcript = (fullConv.messages || [])
                .map((m) => `[${m.role}]: ${m.content}`)
                .join('\n\n')
                .slice(0, 6000);
              if (transcript) {
                importedConversations.push({
                  sessionId: meta.sessionId,
                  title: meta.title,
                  transcriptPreview: transcript,
                });
              }
            }
          }
        }

        return {
          matchesFound: results.length,
          importedSessionsFound: importedConversations.length,
          vectorResults: results.map((r) => ({
            source: r.source,
            score: Number(r.score.toFixed(3)),
            content: r.content,
          })),
          importedConversations,
        };
      },
    });
  }
}

export const toolRegistry = new ToolRegistry();
```

---

## `backend\src\core\automation\FileWatcherService.js`

```javascript
import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { localVectorStore, LocalVectorStore } from '../memory/LocalVectorStore.js';
import { CodebaseIndexer } from '../memory/CodebaseIndexer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_WATCH_DIR = path.resolve(__dirname, '../../../src');

const WATCHED_EXTS = new Set(['.js', '.jsx', '.ts', '.tsx', '.py', '.json', '.md']);

export class FileWatcherService {
  constructor() {
    this.watcher = null;
    this.debounceTimers = new Map();
    this.watchRoot = DEFAULT_WATCH_DIR;
  }

  start(targetDir = DEFAULT_WATCH_DIR) {
    this.stop();
    this.watchRoot = path.resolve(targetDir);

    try {
      this.watcher = fs.watch(this.watchRoot, { recursive: true }, (eventType, filename) => {
        if (!filename) return;
        const normalized = filename.replace(/\\/g, '/');
        if (
          normalized.includes('node_modules') ||
          normalized.includes('.next') ||
          normalized.includes('vector_store')
        ) {
          return;
        }

        const ext = path.extname(filename).toLowerCase();
        if (!WATCHED_EXTS.has(ext)) return;

        const fullPath = path.join(this.watchRoot, filename);
        if (this.debounceTimers.has(fullPath)) {
          clearTimeout(this.debounceTimers.get(fullPath));
        }

        const timer = setTimeout(() => {
          this.debounceTimers.delete(fullPath);
          this.reindexSingleFile(fullPath).catch(() => {});
        }, 2000);

        this.debounceTimers.set(fullPath, timer);
      });

      console.log(`👁️  [XERIF-AI FileWatcher]: يراقب التغييرات الحية في ${this.watchRoot}`);
    } catch (err) {
      console.warn(`[XERIF-AI FileWatcher] ⚠️ تعذر بدء المراقبة: ${err.message}`);
    }
  }

  async reindexSingleFile(filePath) {
    await localVectorStore.init();
    const relativePath = path.relative(this.watchRoot, filePath).replace(/\\/g, '/');
    const sourceKey = `repo:${this.watchRoot}::${relativePath}`;

    try {
      const stat = await fsPromises.stat(filePath);
      if (!stat.isFile() || stat.size === 0 || stat.size > 400 * 1024) return;

      const content = await fsPromises.readFile(filePath, 'utf-8');
      const fullHash = LocalVectorStore.computeHash(content);
      if (localVectorStore.isSourceUnchanged(sourceKey, fullHash)) return;

      localVectorStore.removeBySource(sourceKey);
      const chunks = CodebaseIndexer.splitIntoLineChunks(content);

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        await localVectorStore.upsertChunk({
          source: sourceKey,
          chunkIndex: i,
          content: `File: ${relativePath} (Lines ${chunk.startLine}-${chunk.endLine})\n\`\`\`\n${chunk.text}\n\`\`\``,
          metadata: {
            rootDir: this.watchRoot,
            relativePath,
            startLine: chunk.startLine,
            endLine: chunk.endLine,
            type: 'codebase',
          },
        });
      }

      localVectorStore.setSourceHash(sourceKey, fullHash);
      await localVectorStore.persistNow();
      console.log(`🔄 [XERIF-AI FileWatcher]: تم تحديث فهرس الملف تلقائياً -> ${relativePath}`);
    } catch {
      // في حال تم حذف الملف، نزيله من المخزن الدلالي
      localVectorStore.removeBySource(sourceKey);
    }
  }

  stop() {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
    }
  }
}

export const fileWatcherService = new FileWatcherService();
```

---

## `backend\src\core\automation\SettingsVault.js`

```javascript
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { config } from '../../config/env.js';
import { modelRouter } from '../router/ModelRouter.js';
import { KeyPool } from '../../utils/keyPool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ENV_PATH = path.resolve(__dirname, '../../../.env');

function maskKey(key) {
  if (!key || key.length < 10) return '****';
  return `${key.slice(0, 6)}...${key.slice(-4)}`;
}

export class SettingsVault {
  static async getSettings() {
    return {
      defaultRouterMode: modelRouter.mode,
      ollamaCoderModel: config.ollama.coderModel,
      ollamaEmbedModel: config.ollama.embedModel,
      ollamaBaseUrl: config.ollama.baseUrl,
      keys: {
        gemini: config.keys.gemini.map((k, i) => ({ id: `GEMINI_API_KEY_${i + 1}`, masked: maskKey(k) })),
        groq: config.keys.groq.map((k, i) => ({ id: `GROQ_API_KEY_${i + 1}`, masked: maskKey(k) })),
        openRouter: config.keys.openRouter.map((k, i) => ({
          id: `OPENROUTER_API_KEY_${i + 1}`,
          masked: maskKey(k),
        })),
      },
    };
  }

  static async updateSettings({
    geminiKeys = [],
    groqKeys = [],
    openRouterKeys = [],
    ollamaCoderModel = null,
    defaultRouterMode = null,
  }) {
    let envRaw = '';
    try {
      envRaw = await fs.readFile(ENV_PATH, 'utf-8');
    } catch {
      envRaw = '';
    }

    const lines = envRaw
      .split(/\r?\n/)
      .filter(
        (line) =>
          !line.startsWith('GEMINI_API_KEY_') &&
          !line.startsWith('GROQ_API_KEY_') &&
          !line.startsWith('OPENROUTER_API_KEY_') &&
          !(ollamaCoderModel && line.startsWith('OLLAMA_CODER_MODEL=')) &&
          !(defaultRouterMode && line.startsWith('DEFAULT_ROUTER_MODE='))
      );

    const finalGemini = geminiKeys.length > 0 ? geminiKeys.filter((k) => k.trim().length >= 15) : config.keys.gemini;
    const finalGroq = groqKeys.length > 0 ? groqKeys.filter((k) => k.trim().length >= 15) : config.keys.groq;
    const finalOpenRouter =
      openRouterKeys.length > 0 ? openRouterKeys.filter((k) => k.trim().length >= 15) : config.keys.openRouter;

    finalGemini.forEach((k, idx) => lines.push(`GEMINI_API_KEY_${idx + 1}=${k.trim()}`));
    finalGroq.forEach((k, idx) => lines.push(`GROQ_API_KEY_${idx + 1}=${k.trim()}`));
    finalOpenRouter.forEach((k, idx) => lines.push(`OPENROUTER_API_KEY_${idx + 1}=${k.trim()}`));

    if (ollamaCoderModel && ollamaCoderModel.trim()) {
      lines.push(`OLLAMA_CODER_MODEL=${ollamaCoderModel.trim()}`);
      config.ollama.coderModel = ollamaCoderModel.trim();
      modelRouter.ollama.coderModel = ollamaCoderModel.trim();
    }

    if (defaultRouterMode && ['auto', 'local', 'cloud'].includes(defaultRouterMode)) {
      lines.push(`DEFAULT_ROUTER_MODE=${defaultRouterMode}`);
      modelRouter.setMode(defaultRouterMode);
    }

    await fs.writeFile(ENV_PATH, lines.filter(Boolean).join('\n') + '\n', 'utf-8');
    dotenv.config({ path: ENV_PATH, override: true });

    // التحديث الفوري لحوض المفاتيح (Hot-Reload) بدون إعادة تشغيل الخادم
    config.keys.gemini = finalGemini;
    config.keys.groq = finalGroq;
    config.keys.openRouter = finalOpenRouter;

    modelRouter.gemini.keyPool = new KeyPool('GEMINI', finalGemini, 65_000);
    modelRouter.gemini.discoveredModels = null;
    modelRouter.groq.keyPool = new KeyPool('GROQ', finalGroq, 60_000);
    modelRouter.openRouter.keyPool = new KeyPool('OPENROUTER', finalOpenRouter, 60_000);

    return this.getSettings();
  }
}
```

---

## `backend\src\core\memory\CodebaseIndexer.js`

```javascript
import fs from 'node:fs/promises';
import path from 'node:path';
import { localVectorStore, LocalVectorStore } from './LocalVectorStore.js';

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  '.next',
  'dist',
  'build',
  'out',
  '__pycache__',
  'venv',
  '.venv',
  'vector_store',
  'chroma_db',
  'qdrant_storage',
  'temp',
  'uploads',
]);

const ALLOWED_EXTENSIONS = new Set([
  '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs',
  '.py', '.json', '.md', '.txt', '.html', '.css',
  '.sql', '.sh', '.ps1', '.yaml', '.yml', '.env.example',
]);

/**
 * مفهرس المشاريع البرمجية الذكي لـ XERIF-AI AGENT
 * يقرأ مستودعاتك المحلية ويقسمها إلى مقاطع متداخلة ويضّمنها محلياً على كرت RTX 2060
 */
export class CodebaseIndexer {
  static splitIntoLineChunks(content, linesPerChunk = 65, overlapLines = 12) {
    const lines = content.split(/\r?\n/);
    if (lines.length <= linesPerChunk) {
      return [{ text: content, startLine: 1, endLine: lines.length }];
    }

    const chunks = [];
    let start = 0;

    while (start < lines.length) {
      const end = Math.min(start + linesPerChunk, lines.length);
      const slice = lines.slice(start, end).join('\n');
      chunks.push({
        text: slice,
        startLine: start + 1,
        endLine: end,
      });

      if (end === lines.length) break;
      start += linesPerChunk - overlapLines;
    }

    return chunks;
  }

  static async walkDirectory(rootDir, currentDir = rootDir, collected = []) {
    const entries = await fs.readdir(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      if (IGNORED_DIRS.has(entry.name)) continue;

      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        await this.walkDirectory(rootDir, fullPath, collected);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (ALLOWED_EXTENSIONS.has(ext) || entry.name === '.env.example') {
          const stats = await fs.stat(fullPath);
          if (stats.size > 0 && stats.size <= 400 * 1024) {
            collected.push(fullPath);
          }
        }
      }
    }

    return collected;
  }

  static async indexDirectory(targetDir) {
    const resolvedRoot = path.resolve(targetDir);
    await localVectorStore.init();

    const files = await this.walkDirectory(resolvedRoot);
    let indexedFiles = 0;
    let skippedUnchanged = 0;
    let totalChunks = 0;

    for (const filePath of files) {
      const relativePath = path.relative(resolvedRoot, filePath).replace(/\\/g, '/');
      const sourceKey = `repo:${resolvedRoot}::${relativePath}`;

      try {
        const content = await fs.readFile(filePath, 'utf-8');
        const fullHash = LocalVectorStore.computeHash(content);

        if (localVectorStore.isSourceUnchanged(sourceKey, fullHash)) {
          skippedUnchanged++;
          continue;
        }

        localVectorStore.removeBySource(sourceKey);

        const chunks = this.splitIntoLineChunks(content);
        for (let i = 0; i < chunks.length; i++) {
          const chunk = chunks[i];
          const enrichedText = `File: ${relativePath} (Lines ${chunk.startLine}-${chunk.endLine})\n\`\`\`\n${chunk.text}\n\`\`\``;

          await localVectorStore.upsertChunk({
            source: sourceKey,
            chunkIndex: i,
            content: enrichedText,
            metadata: {
              rootDir: resolvedRoot,
              relativePath,
              startLine: chunk.startLine,
              endLine: chunk.endLine,
              type: 'codebase',
            },
          });
          totalChunks++;
        }

        localVectorStore.setSourceHash(sourceKey, fullHash);
        indexedFiles++;
      } catch (err) {
        console.warn(`[XERIF-AI Indexer] ⚠️ تخطي الملف ${relativePath}: ${err.message}`);
      }
    }

    await localVectorStore.persistNow();

    return {
      rootDirectory: resolvedRoot,
      scannedFiles: files.length,
      newlyIndexedFiles: indexedFiles,
      skippedUnchangedFiles: skippedUnchanged,
      newChunksEmbedded: totalChunks,
      storeStats: localVectorStore.getStats(),
    };
  }
}
```

---

## `backend\src\core\memory\LocalVectorStore.js`

```javascript
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { modelRouter } from '../router/ModelRouter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_DIR = path.resolve(__dirname, '../../../vector_store');
const STORE_FILE = path.join(STORE_DIR, 'xerif_vectors.json');

const STOP_WORDS = new Set([
  'في', 'من', 'عن', 'على', 'إلى', 'حول', 'أو', 'و', 'ما', 'هي', 'هو', 'لي', 'لخّص', 'لخص',
  'ابحث', 'ذاكرتك', 'الدلالية', 'المحادثة', 'المستوردة', 'الخلاصة', 'التي', 'توصلت', 'إليها',
  'the', 'and', 'for', 'with', 'about', 'from', 'into', 'summary', 'imported', 'conversation',
]);

export class LocalVectorStore {
  constructor() {
    this.documents = [];
    this.fileHashes = {};
    this.initialized = false;
    this.saveTimer = null;
  }

  async init() {
    if (this.initialized) return;
    try {
      await fs.mkdir(STORE_DIR, { recursive: true });
      const raw = await fs.readFile(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      this.documents = Array.isArray(parsed.documents) ? parsed.documents : [];
      this.fileHashes = parsed.fileHashes || {};
      console.log(`🧠 [XERIF-AI VectorStore]: تم تحميل ${this.documents.length} قطعة معرفية مفهرسة محلياً.`);
    } catch {
      this.documents = [];
      this.fileHashes = {};
      await this.persistNow();
    }
    this.initialized = true;
  }

  schedulePersist() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.persistNow().catch((err) => console.error('[XERIF-AI VectorStore] Save error:', err.message));
    }, 1000);
  }

  async persistNow() {
    await fs.mkdir(STORE_DIR, { recursive: true });
    const payload = JSON.stringify({
      system: 'XERIF-AI AGENT',
      version: 1,
      updatedAt: new Date().toISOString(),
      fileHashes: this.fileHashes,
      documents: this.documents,
    });
    await fs.writeFile(STORE_FILE, payload, 'utf-8');
  }

  static computeHash(text) {
    return crypto.createHash('sha256').update(text).digest('hex');
  }

  static cosineSimilarity(vecA, vecB) {
    if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
      dot += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    const denom = Math.sqrt(normA) * Math.sqrt(normB);
    return denom === 0 ? 0 : dot / denom;
  }

  static computeLexicalScore(query, content) {
    const tokens = query
      .toLowerCase()
      .split(/[\s,.;:!?()[\]{}"'`/\\-]+/)
      .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

    if (tokens.length === 0) return 0;
    const lowerContent = content.toLowerCase();
    let hits = 0;
    for (const token of tokens) {
      if (lowerContent.includes(token)) hits++;
    }
    return hits / tokens.length;
  }

  isSourceUnchanged(source, fullContentHash) {
    return this.fileHashes[source] === fullContentHash;
  }

  setSourceHash(source, fullContentHash) {
    this.fileHashes[source] = fullContentHash;
  }

  removeBySource(source) {
    this.documents = this.documents.filter((doc) => doc.source !== source);
    delete this.fileHashes[source];
    this.schedulePersist();
  }

  async upsertChunk({ source, chunkIndex = 0, content, metadata = {} }) {
    await this.init();
    const cleanText = content.trim();
    if (!cleanText) return null;

    const hash = LocalVectorStore.computeHash(cleanText);
    const id = `${source}::${chunkIndex}`;
    const existing = this.documents.find((d) => d.id === id);

    if (existing && existing.hash === hash) {
      return existing;
    }

    const embedding = await modelRouter.createEmbedding(cleanText);
    const record = {
      id,
      source,
      chunkIndex,
      content: cleanText,
      hash,
      metadata,
      embedding,
      updatedAt: new Date().toISOString(),
    };

    if (existing) {
      Object.assign(existing, record);
    } else {
      this.documents.push(record);
    }

    this.schedulePersist();
    return record;
  }

  async search(query, { topK = 6, minScore = 0.22, sourcePrefix = null, sourceType = 'all' } = {}) {
    await this.init();
    if (this.documents.length === 0) return [];

    const queryEmbedding = await modelRouter.createEmbedding(query);

    return this.documents
      .filter((doc) => {
        if (sourcePrefix && !doc.source.startsWith(sourcePrefix)) return false;
        if (sourceType && sourceType !== 'all') {
          const docType = doc.metadata?.type || (doc.source.startsWith('repo:') ? 'codebase' : 'memory');
          return docType === sourceType;
        }
        return true;
      })
      .map((doc) => {
        const semantic = LocalVectorStore.cosineSimilarity(queryEmbedding, doc.embedding);
        const lexical = LocalVectorStore.computeLexicalScore(query, doc.content);
        const docType = doc.metadata?.type || '';
        const conversationalBoost =
          sourceType === 'all' && (docType === 'shared_chat' || docType === 'episodic_fact') ? 0.08 : 0;

        const hybridScore = semantic * 0.72 + lexical * 0.28 + conversationalBoost;

        return {
          id: doc.id,
          source: doc.source,
          chunkIndex: doc.chunkIndex,
          content: doc.content,
          metadata: doc.metadata,
          score: hybridScore,
        };
      })
      .filter((item) => item.score >= minScore)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  getStats() {
    return {
      totalChunks: this.documents.length,
      indexedSourcesCount: Object.keys(this.fileHashes).length,
    };
  }
}

export const localVectorStore = new LocalVectorStore();
```

---

## `backend\src\core\memory\MemoryManager.js`

```javascript
import { isDatabaseConnected } from '../../config/db.js';
import { Conversation } from './models/Conversation.js';
import { EpisodicMemory } from './models/EpisodicMemory.js';
import { localVectorStore } from './LocalVectorStore.js';
import { modelRouter } from '../router/ModelRouter.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DEFAULT_USER_WORKSPACE = path.resolve(__dirname, '../../../../workspace');

// إنشاء المجلد تلقائياً إن لم يكن موجوداً
fs.mkdirSync(DEFAULT_USER_WORKSPACE, { recursive: true });
export class MemoryManager {
  constructor() {
    this.fallbackConversations = new Map();
    this.fallbackFacts = new Map();
  }

  async generateSmartArabicTitle(sampleText) {
    const cleanInput = String(sampleText || '')
      .replace(/^You said\s*/i, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 600);

    if (!cleanInput) return 'محادثة جديدة';

    try {
      const res = await modelRouter.generate({
        systemPrompt:
          'أنت مولد عناوين محادثات ذكي. لخص موضوع النص التالي في عنوان عربي احترافي موجز من 3 إلى 5 كلمات فقط بدون علامات تنصيص أو نقاط أو مقدمات.',
        messages: [{ role: 'user', content: cleanInput }],
        taskType: 'fast',
        temperature: 0.2,
        maxTokens: 60,
      });
      const generated = (res.text || '')
        .replace(/["'«».*#:]/g, '')
        .replace(/\n+/g, ' ')
        .trim();
      if (generated && generated.length >= 3 && generated.length <= 65) {
        return generated;
      }
    } catch {
      // احتياطي نظيف في حال تعذر التوليد
    }

    return cleanInput.slice(0, 42);
  }

  async getOrCreateConversation(sessionId, activeWorkspace = process.cwd()) {
    if (isDatabaseConnected()) {
      let conv = await Conversation.findOne({ sessionId });
      if (!conv) {
        conv = await Conversation.create({ sessionId, activeWorkspace, isPinned: false, messages: [] });
      }
      return conv;
    }

    if (!this.fallbackConversations.has(sessionId)) {
      this.fallbackConversations.set(sessionId, {
        sessionId,
        title: 'محادثة جديدة',
        isPinned: false,
        activeWorkspace,
        messages: [],
        updatedAt: new Date(),
      });
    }
    return this.fallbackConversations.get(sessionId);
  }

  async appendMessage(sessionId, messageObj) {
    const conv = await this.getOrCreateConversation(sessionId);
    const isFirstUserTurn =
      conv.messages.filter((m) => m.role === 'user').length === 0 && messageObj.role === 'user';

    if (isDatabaseConnected()) {
      conv.messages.push(messageObj);
      await conv.save();
    } else {
      conv.messages.push({ ...messageObj, timestamp: new Date() });
      conv.updatedAt = new Date();
    }

    // توليد عنوان عربي ذكي تلقائي عند أول رسالة للمستخدم دون تعطيل الاستجابة
    if (isFirstUserTurn && (!conv.title || conv.title === 'محادثة جديدة' || conv.title === 'محادثة محلية')) {
      this.generateSmartArabicTitle(messageObj.content)
        .then((smartTitle) => this.updateConversation(sessionId, { title: smartTitle }))
        .catch(() => {});
    }

    return conv;
  }

  async updateConversation(sessionId, updates = {}) {
    const allowed = {};
    if (typeof updates.title === 'string' && updates.title.trim()) {
      allowed.title = updates.title.trim().slice(0, 80);
    }
    if (typeof updates.isPinned === 'boolean') {
      allowed.isPinned = updates.isPinned;
    }
    if (typeof updates.activeWorkspace === 'string' && updates.activeWorkspace.trim()) {
      allowed.activeWorkspace = updates.activeWorkspace.trim();
    }

    if (isDatabaseConnected()) {
      const updated = await Conversation.findOneAndUpdate(
        { sessionId },
        { $set: allowed },
        { new: true }
      ).lean();
      return updated;
    }

    const conv = await this.getOrCreateConversation(sessionId);
    Object.assign(conv, allowed, { updatedAt: new Date() });
    return conv;
  }

  async deleteConversation(sessionId) {
    if (isDatabaseConnected()) {
      await Conversation.deleteOne({ sessionId });
    } else {
      this.fallbackConversations.delete(sessionId);
    }
    localVectorStore.removeBySource(`shared_chat:${sessionId}`);
    return { deleted: true, sessionId };
  }

  async truncateConversationFromIndex(sessionId, fromIndex) {
    const conv = await this.getOrCreateConversation(sessionId);
    const safeIndex = Math.max(0, Number(fromIndex) || 0);
    conv.messages = conv.messages.slice(0, safeIndex);

    if (isDatabaseConnected()) {
      await conv.save();
    } else {
      conv.updatedAt = new Date();
    }
    return conv;
  }

  async exportConversation(sessionId, format = 'md') {
    const conv = await this.getOrCreateConversation(sessionId);
    if (format === 'json') {
      return {
        filename: `${sessionId}.json`,
        mimeType: 'application/json; charset=utf-8',
        content: JSON.stringify(conv, null, 2),
      };
    }

    const header = `# ${conv.title || sessionId}\n\n- **معرّف الجلسة:** \`${conv.sessionId}\`\n- **مسار العمل:** \`${conv.activeWorkspace}\`\n\n---\n\n`;
    const body = (conv.messages || [])
      .map((m) => `### ${m.role === 'user' ? '👤 المستخدم' : '🤖 XERIF-AI AGENT'}\n\n${m.content}`)
      .join('\n\n---\n\n');

    return {
      filename: `${(conv.title || sessionId).replace(/[\\/:*?"<>|]/g, '_')}.md`,
      mimeType: 'text/markdown; charset=utf-8',
      content: header + body,
    };
  }

  async getRecentHistory(sessionId, limit = 12) {
    const conv = await this.getOrCreateConversation(sessionId);
    return conv.messages.slice(-limit).map((m) => ({
      role: m.role,
      content: m.content,
    }));
  }

  async listConversations(limit = 50) {
    if (isDatabaseConnected()) {
      return Conversation.find(
        {},
        { sessionId: 1, title: 1, isPinned: 1, activeWorkspace: 1, updatedAt: 1 }
      )
        .sort({ isPinned: -1, updatedAt: -1 })
        .limit(limit)
        .lean();
    }
    return Array.from(this.fallbackConversations.values())
      .map(({ sessionId, title, isPinned, activeWorkspace, updatedAt, messages }) => ({
        sessionId,
        title,
        isPinned: Boolean(isPinned),
        activeWorkspace,
        updatedAt,
        snippet: (messages?.[0]?.content || '').slice(0, 120),
      }))
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, limit);
  }

  async saveEpisodicFact({ key, content, category = 'fact', importance = 7, tags = [] }) {
    const cleanKey = key.trim().toLowerCase().replace(/\s+/g, '_');

    if (isDatabaseConnected()) {
      await EpisodicMemory.findOneAndUpdate(
        { key: cleanKey },
        { category, content, importance, tags, lastAccessedAt: new Date() },
        { upsert: true, new: true }
      );
    } else {
      this.fallbackFacts.set(cleanKey, {
        key: cleanKey,
        category,
        content,
        importance,
        tags,
        updatedAt: new Date(),
      });
    }

    try {
      await localVectorStore.upsertChunk({
        source: `memory:${category}:${cleanKey}`,
        chunkIndex: 0,
        content: `[${category.toUpperCase()}] ${key}: ${content}`,
        metadata: { type: 'episodic_fact', category, key: cleanKey, importance },
      });
    } catch (err) {
      console.warn(`[XERIF-AI MemoryManager] ⚠️ تعذر تضمين الحقيقة دلالياً: ${err.message}`);
    }

    return { saved: true, key: cleanKey, category, content };
  }

  async getTopEpisodicFacts(limit = 15) {
    if (isDatabaseConnected()) {
      return EpisodicMemory.find({}).sort({ importance: -1, updatedAt: -1 }).limit(limit).lean();
    }
    return Array.from(this.fallbackFacts.values())
      .sort((a, b) => b.importance - a.importance)
      .slice(0, limit);
  }

  async semanticSearch(query, topK = 5) {
    try {
      return await localVectorStore.search(query, { topK, minScore: 0.25 });
    } catch {
      return [];
    }
  }

  async buildAugmentedContext(sessionId, userQuery) {
    const [recentMessages, topFacts, ragMatches] = await Promise.all([
      this.getRecentHistory(sessionId, 10),
      this.getTopEpisodicFacts(8),
      this.semanticSearch(userQuery, 4),
    ]);

    let contextBlock = '';

    if (topFacts.length > 0) {
      contextBlock += '### LONG-TERM USER & PROJECT FACTS:\n';
      contextBlock += topFacts.map((f) => `- [${f.category}] ${f.key}: ${f.content}`).join('\n');
      contextBlock += '\n\n';
    }

    if (ragMatches.length > 0) {
      contextBlock += '### RELEVANT SEMANTIC MEMORY & CODEBASE SNIPPETS:\n';
      contextBlock += ragMatches
        .map((m, idx) => `[Match ${idx + 1} | Score: ${m.score.toFixed(2)} | Source: ${m.source}]\n${m.content}`)
        .join('\n---\n');
      contextBlock += '\n\n';
    }

    return {
      recentMessages,
      contextBlock: contextBlock.trim(),
      retrievedCount: ragMatches.length,
    };
  }
}

export const memoryManager = new MemoryManager();
```

---

## `backend\src\core\memory\models\Conversation.js`

```javascript
import mongoose from 'mongoose';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DEFAULT_USER_WORKSPACE = path.resolve(__dirname, '../../../../workspace');

// إنشاء المجلد تلقائياً إن لم يكن موجوداً
fs.mkdirSync(DEFAULT_USER_WORKSPACE, { recursive: true });
const ExecutionStepSchema = new mongoose.Schema(
  {
    stepNumber: Number,
    thought: String,
    toolName: String,
    toolInput: mongoose.Schema.Types.Mixed,
    toolOutput: mongoose.Schema.Types.Mixed,
    status: {
      type: String,
      enum: ['success', 'error', 'awaiting_approval', 'skipped'],
      default: 'success',
    },
    durationMs: Number,
  },
  { _id: false }
);

const MessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
    content: { type: String, required: true },
    images: { type: [String], default: [] },
    executionSteps: { type: [ExecutionStepSchema], default: [] },
    meta: {
      provider: String,
      model: String,
      tier: String,
      durationMs: Number,
    },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ConversationSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    title: { type: String, default: 'محادثة جديدة' },
    isPinned: { type: Boolean, default: false, index: true },
    activeWorkspace: { type: String, default: process.cwd() },
    messages: { type: [MessageSchema], default: [] },
  },
  { timestamps: true }
);

export const Conversation = mongoose.model('Conversation', ConversationSchema);
```

---

## `backend\src\core\memory\models\EpisodicMemory.js`

```javascript
import mongoose from 'mongoose';

const EpisodicMemorySchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: ['preference', 'project', 'fact', 'solution', 'rule'],
      default: 'fact',
      index: true,
    },
    key: { type: String, required: true, unique: true, trim: true },
    content: { type: String, required: true },
    importance: { type: Number, min: 1, max: 10, default: 5 },
    tags: { type: [String], default: [] },
    lastAccessedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const EpisodicMemory = mongoose.model('EpisodicMemory', EpisodicMemorySchema);
```

---

## `backend\src\core\memory\models\ScheduledTask.js`

```javascript
import mongoose from 'mongoose';

const ScheduledTaskSchema = new mongoose.Schema(
  {
    taskId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    cronExpression: { type: String, required: true }, // مثال: "0 9 * * *" أو "*/30 * * * *"
    prompt: { type: String, required: true },
    autoApproveDestructive: { type: Boolean, default: false },
    enabled: { type: Boolean, default: true },
    lastRunAt: { type: Date, default: null },
    lastStatus: { type: String, enum: ['never', 'success', 'error'], default: 'never' },
    lastOutputPreview: { type: String, default: '' },
    runCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const ScheduledTask = mongoose.model('ScheduledTask', ScheduledTaskSchema);
```

---

## `backend\src\core\router\ModelRouter.js`

```javascript
import { config } from '../../config/env.js';
import { SelfHealingParser } from '../../utils/selfHealingParser.js';
import { OllamaProvider } from './providers/ollamaProvider.js';
import { GeminiProvider } from './providers/geminiProvider.js';
import { GroqProvider } from './providers/groqProvider.js';
import { OpenRouterProvider } from './providers/openRouterProvider.js';

export class ModelRouter {
  constructor() {
    this.ollama = new OllamaProvider();
    this.gemini = new GeminiProvider();
    this.groq = new GroqProvider();
    this.openRouter = new OpenRouterProvider();
    this.mode = config.defaultRouterMode;
  }

  setMode(newMode) {
    const allowed = ['auto', 'local', 'cloud'];
    if (!allowed.includes(newMode)) {
      throw new Error(`Invalid router mode "${newMode}". Allowed: ${allowed.join(', ')}`);
    }
    this.mode = newMode;
    console.log(`[XERIF-AI Router] 🔀 تم تغيير وضع التوجيه إلى: ${this.mode.toUpperCase()}`);
    return this.mode;
  }

  async getSystemStatus() {
    const ollamaHealth = await this.ollama.checkHealth();
    return {
      activeMode: this.mode,
      tier1_local: {
        provider: this.ollama.name,
        ...ollamaHealth,
      },
      tier2_heavyCloud: this.gemini.keyPool.getStats(),
      tier3a_fastCloud: this.groq.keyPool.getStats(),
      tier3b_backupCloud: this.openRouter.keyPool.getStats(),
    };
  }

  estimatePayloadChars(systemPrompt, messages) {
    const sysLen = typeof systemPrompt === 'string' ? systemPrompt.length : 0;
    const msgsLen = Array.isArray(messages)
      ? messages.reduce((sum, m) => sum + (typeof m?.content === 'string' ? m.content.length : 0), 0)
      : 0;
    return sysLen + msgsLen;
  }

  resolveExecutionChain(taskType, activeMode, hasImages, estimatedChars = 0) {
    if (hasImages) {
      if (activeMode === 'local') {
        throw new Error('Vision tasks require Cloud Multimodal (Gemini). Switch mode to "auto" or "cloud".');
      }
      return ['gemini'];
    }

    if (activeMode === 'local') {
      return ['ollama'];
    }

    // السياقات الضخمة (>18K حرف) تتجه مباشرة إلى Gemini لتجنب حدود TPM في Groq
    if (estimatedChars > 18_000) {
      return activeMode === 'cloud'
        ? ['gemini', 'openRouter', 'groq']
        : ['gemini', 'openRouter', 'groq', 'ollama'];
    }

    if (activeMode === 'cloud') {
      switch (taskType) {
        case 'fast':
          return ['groq', 'gemini', 'openRouter'];
        case 'reasoning':
        case 'coding':
        default:
          return ['gemini', 'groq', 'openRouter'];
      }
    }

    // الوضع الهجين الذكي (auto):
    // المهام السريعة والقصيرة (< 800 حرف) -> RTX 2060 محلياً لتوفير حصة السحابة
    if (taskType === 'fast' && estimatedChars < 800) {
      return ['ollama', 'groq', 'gemini', 'openRouter'];
    }

    // المهام البرمجية والتوليد الكثيف -> السحابة الفائقة أولاً (< 8 ثوانٍ) مع بقاء Ollama كاحتياطي مضمون
    switch (taskType) {
      case 'private_coding':
        return ['ollama', 'gemini', 'groq', 'openRouter'];
      case 'fast':
        return ['groq', 'gemini', 'openRouter', 'ollama'];
      case 'reasoning':
      case 'coding':
      default:
        return ['gemini', 'groq', 'openRouter', 'ollama'];
    }
  }

  async generate({
    messages,
    systemPrompt = '',
    taskType = 'fast',
    modeOverride = null,
    temperature = 0.5,
    maxTokens = 8192,
    jsonMode = false,
    requiredJsonKeys = [],
    allowTextFallback = false,
    images = [],
  }) {
    const activeMode = modeOverride || this.mode;
    const hasImages = Array.isArray(images) && images.length > 0;
    const estimatedChars = this.estimatePayloadChars(systemPrompt, messages);

    const chain = this.resolveExecutionChain(taskType, activeMode, hasImages, estimatedChars);
    const errors = [];

    for (let i = 0; i < chain.length; i++) {
      const providerKey = chain[i];
      const isLastProvider = i === chain.length - 1;

      try {
        let rawResult;

        if (providerKey === 'ollama') {
          const health = await this.ollama.checkHealth();
          if (!health.online) {
            throw new Error('Ollama local server is offline.');
          }
          rawResult = await this.ollama.generate({
            messages,
            systemPrompt,
            temperature,
            maxTokens: Math.min(maxTokens, 3072),
            jsonMode,
          });
        } else if (providerKey === 'gemini') {
          if (!this.gemini.isAvailable()) continue;
          rawResult = await this.gemini.generate({
            messages,
            systemPrompt,
            temperature,
            maxTokens,
            jsonMode,
            images,
          });
        } else if (providerKey === 'groq') {
          if (!this.groq.isAvailable()) continue;
          rawResult = await this.groq.generate({
            messages,
            systemPrompt,
            temperature,
            maxTokens: Math.min(maxTokens, 4096),
            jsonMode,
          });
        } else if (providerKey === 'openRouter') {
          if (!this.openRouter.isAvailable()) continue;
          rawResult = await this.openRouter.generate({
            messages,
            systemPrompt,
            temperature,
            maxTokens: Math.min(maxTokens, 4096),
            jsonMode,
          });
        }

        if (!rawResult) continue;

        const cleanText = SelfHealingParser.stripThinkingBlocks(rawResult.text);
        let parsedJson = null;

        if (jsonMode) {
          try {
            parsedJson = SelfHealingParser.parseJSON(cleanText, requiredJsonKeys);
          } catch (parseErr) {
            if (allowTextFallback && isLastProvider && cleanText.length > 0) {
              parsedJson = null;
            } else {
              throw parseErr;
            }
          }
        }

        return {
          success: true,
          text: cleanText,
          json: parsedJson,
          codeBlocks: SelfHealingParser.extractCodeBlocks(cleanText),
          meta: {
            provider: rawResult.provider,
            model: rawResult.model,
            tier: rawResult.tier,
            keyUsed: rawResult.keyUsed || 'LOCAL_GPU_RTX2060',
          },
        };
      } catch (err) {
        errors.push(`${providerKey}: ${err.message}`);
        console.warn(`[XERIF-AI Router] 🔄 فشل المسار (${providerKey})، الانتقال للتالي... السبب: ${err.message}`);
      }
    }

    throw new Error(`XERIF-AI AGENT Router exhausted all available tiers. Details: ${errors.join(' | ')}`);
  }

  async createEmbedding(text) {
    return this.ollama.embed(text);
  }
}

export const modelRouter = new ModelRouter();
```

---

## `backend\src\core\router\providers\geminiProvider.js`

```javascript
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
```

---

## `backend\src\core\router\providers\groqProvider.js`

```javascript
import Groq from 'groq-sdk';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

export class GroqProvider {
  constructor() {
    this.name = 'Groq-Fast-Cloud';
    this.keyPool = new KeyPool('GROQ', config.keys.groq, 60_000);

    // النماذج المعتمدة من التدقيق الفعلي مع ترتيب الأسرع والأقوى في الكود
    this.primaryCascade = [
      'qwen/qwen3.8-27b',
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
    ];
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

  computeSafeMaxTokens(estimatedInputTokens, requestedMaxTokens) {
    // التدقيق الميداني أثبت أن سقف الباقة المجانية هو 8,000 TPM
    const freeTierTpmCap = 7_600;
    const remainingBudget = freeTierTpmCap - estimatedInputTokens;

    if (remainingBudget < 900) {
      return null;
    }

    return Math.min(requestedMaxTokens, remainingBudget, 5_500);
  }

  async generate({
    messages,
    systemPrompt = '',
    temperature = 0.35,
    maxTokens = 5500,
    jsonMode = false,
    preferredModels = null,
  }) {
    if (!this.isAvailable()) {
      throw new Error('No Groq API keys configured.');
    }

    const formattedMessages = [];
    if (systemPrompt) {
      formattedMessages.push({ role: 'system', content: systemPrompt });
    }
    formattedMessages.push(...messages);

    const totalChars = formattedMessages.reduce(
      (sum, m) => sum + (typeof m.content === 'string' ? m.content.length : 0),
      0
    );
    const estimatedInputTokens = Math.ceil(totalChars / 2.5);
    const safeMaxTokens = this.computeSafeMaxTokens(estimatedInputTokens, maxTokens);

    if (!safeMaxTokens) {
      throw new Error(
        `Groq free-tier 8,000 TPM guard: input (~${estimatedInputTokens} tokens) leaves insufficient completion window.`
      );
    }

    const modelsToTry = preferredModels || this.primaryCascade;
    let lastError = null;

    for (const modelName of modelsToTry) {
      const keyObj = this.keyPool.getNextKey();
      const groq = new Groq({
        apiKey: keyObj.value,
        timeout: 22_000,
        maxRetries: 0,
      });

      const isGptOss = modelName.includes('gpt-oss');
      const requestPayload = {
        model: modelName,
        messages: formattedMessages,
        temperature,
        max_tokens: safeMaxTokens,
        ...(isGptOss ? { reasoning_effort: 'low' } : {}),
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      };

      try {
        const completion = await groq.chat.completions.create(requestPayload);
        const text = completion.choices?.[0]?.message?.content;
        if (!text) throw new Error(`Empty response from Groq model ${modelName}`);

        return {
          text,
          provider: this.name,
          model: modelName,
          keyUsed: keyObj.id,
          tier: 'TIER_3_CLOUD_FAST',
        };
      } catch (err) {
        const errMsg = String(err.message || '');

        if (jsonMode && errMsg.includes('json_validate_failed')) {
          try {
            const { response_format, ...fallbackPayload } = requestPayload;
            const retryCompletion = await groq.chat.completions.create(fallbackPayload);
            const retryText = retryCompletion.choices?.[0]?.message?.content;
            if (retryText) {
              return {
                text: retryText,
                provider: this.name,
                model: modelName,
                keyUsed: keyObj.id,
                tier: 'TIER_3_CLOUD_FAST',
              };
            }
          } catch {
            // الانتقال للنموذج التالي
          }
        }

        lastError = err;
        const status = err?.status || err?.response?.status;
        if (status === 429 || status === 401 || status === 403 || errMsg.includes('429')) {
          this.keyPool.markRateLimited(keyObj.id);
        }
        console.warn(`[XERIF-AI GroqProvider] ⚠️ تعذر استخدام ${modelName} (${keyObj.id}): ${errMsg}`);
      }
    }

    throw new Error(`All Groq models failed. Last error: ${lastError?.message}`);
  }
}
```

---

## `backend\src\core\router\providers\ollamaProvider.js`

```javascript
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
```

---

## `backend\src\core\router\providers\openRouterProvider.js`

```javascript
import axios from 'axios';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

/**
 * الطبقة الثالثة (ب): خط الدفاع السحابي الإضافي عبر النماذج المجانية في OpenRouter (:free)
 */
export class OpenRouterProvider {
  constructor() {
    this.name = 'OpenRouter-Free-Cloud';
    this.keyPool = new KeyPool('OPENROUTER', config.keys.openRouter, 60_000);
    this.modelCascade = [
      'qwen/qwen-2.5-coder-32b-instruct:free',
      'deepseek/deepseek-r1:free',
      'meta-llama/llama-3.3-70b-instruct:free',
    ];
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

  async generate({
    messages,
    systemPrompt = '',
    temperature = 0.5,
    maxTokens = 4096,
    jsonMode = false,
  }) {
    if (!this.isAvailable()) {
      throw new Error('No OpenRouter API keys configured.');
    }

    const formattedMessages = [];
    if (systemPrompt) {
      formattedMessages.push({ role: 'system', content: systemPrompt });
    }
    formattedMessages.push(...messages);

    let lastError = null;

    for (const modelName of this.modelCascade) {
      const keyObj = this.keyPool.getNextKey();
      try {
        const res = await axios.post(
          'https://openrouter.ai/api/v1/chat/completions',
          {
            model: modelName,
            messages: formattedMessages,
            temperature,
            max_tokens: maxTokens,
            ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
          },
          {
            headers: {
              Authorization: `Bearer ${keyObj.value}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': 'http://localhost:5050',
              'X-Title': 'XERIF-AI AGENT',
            },
            timeout: 45_000,
          }
        );

        const text = res.data?.choices?.[0]?.message?.content;
        if (!text) {
          throw new Error(`Empty response from OpenRouter ${modelName}`);
        }

        return {
          text,
          provider: this.name,
          model: modelName,
          keyUsed: keyObj.id,
          tier: 'TIER_3B_OPENROUTER_FREE',
        };
      } catch (err) {
        lastError = err;
        const status = err?.response?.status;
        if (status === 429) {
          this.keyPool.markRateLimited(keyObj.id);
        }
        console.warn(`[XERIF-AI OpenRouterProvider] ⚠️ تعذر استخدام ${modelName}: ${err.message}`);
      }
    }

    throw new Error(`All OpenRouter free models failed. Last error: ${lastError?.message}`);
  }
}
```

---

## `backend\src\routes\agentRoutes.js`

```javascript
import express from 'express';
import { agentLoop } from '../core/agent/AgentLoop.js';
import { toolRegistry } from '../core/agent/ToolRegistry.js';
import { memoryManager } from '../core/memory/MemoryManager.js';
import { CodebaseIndexer } from '../core/memory/CodebaseIndexer.js';
import { localVectorStore } from '../core/memory/LocalVectorStore.js';
import { sharedChatReaderTool } from '../tools/sharedChatReaderTool.js';
import { fsManagerTool } from '../tools/fsManagerTool.js';
import { modelRouter } from '../core/router/ModelRouter.js';
import { SettingsVault } from '../core/automation/SettingsVault.js';

const router = express.Router();

router.post('/chat', async (req, res) => {
  try {
    const {
      sessionId = 'default-session',
      message,
      taskType = 'reasoning',
      modeOverride = null,
      autoApproveDestructive = false,
      images = [],
    } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, error: 'Message is required.' });
    }

    const result = await agentLoop.run({
      sessionId,
      userMessage: message,
      taskType,
      modeOverride,
      autoApproveDestructive,
      images,
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/stream', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendSSE = (data) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const {
      sessionId = 'default-session',
      message,
      taskType = 'reasoning',
      modeOverride = null,
      autoApproveDestructive = false,
      images = [],
    } = req.body;

    if (!message || !message.trim()) {
      sendSSE({ type: 'error', error: 'Message is required.' });
      return res.end();
    }

    await agentLoop.run({
      sessionId,
      userMessage: message,
      taskType,
      modeOverride,
      autoApproveDestructive,
      images,
      onEvent: (eventPayload) => sendSSE(eventPayload),
    });

    res.end();
  } catch (error) {
    sendSSE({ type: 'error', error: error.message });
    res.end();
  }
});

// الإيقاف الفوري للتوليد وحلقة الوكيل
router.post('/stop', (req, res) => {
  const { sessionId } = req.body;
  const result = agentLoop.abortSession(sessionId);
  res.json({ success: true, ...result });
});

router.post('/approve', async (req, res) => {
  try {
    const { approvalId, approved } = req.body;
    const result = await agentLoop.resolveApproval({ approvalId, approved: Boolean(approved) });
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.post('/prompt-enhance', async (req, res) => {
  try {
    const { draft, sessionId } = req.body;
    if (!draft || !String(draft).trim()) {
      return res.status(400).json({ success: false, error: 'Draft prompt is required.' });
    }

    let sessionContext = '';
    if (sessionId) {
      const conv = await memoryManager.getOrCreateConversation(sessionId);
      const recentFiles = (conv.messages || [])
        .flatMap((m) => m.executionSteps || [])
        .filter((s) => s.toolName === 'fs_manager' && s.toolOutput?.path)
        .map((s) => s.toolOutput.path);

      if (recentFiles.length > 0) {
        sessionContext = `\nالملفات الموجودة حالياً في مساحة عمل الجلسة: ${Array.from(new Set(recentFiles)).join(', ')}`;
      }
    }

    const result = await modelRouter.generate({
      systemPrompt: `أنت مهندس برمجيات خبير تصوغ أوامر تنفيذية دقيقة لوكيل برمجة مستقل.
حوّل طلب المستخدم إلى مواصفات برمجية مركزة ومباشرة (أقل من 140 كلمة) وفق القواعد التالية:
- اذكر الملفات المطلوب إنشاؤها أو تعديلها بالاسم الدقيق فقط (بدون طلب تقارير تحليلية أو README.md إلا إذا طلب المستخدم ذلك).
- حدد المتطلبات الوظيفية والتقنية في نقاط قصيرة واضحة.
- أعد النص المحسّن فقط بنفس لغة المستخدم بدون أي مقدمات.${sessionContext}`,
      messages: [{ role: 'user', content: String(draft).trim() }],
      taskType: 'fast',
      modeOverride: 'cloud',
      temperature: 0.25,
      maxTokens: 512,
      allowTextFallback: true,
    });

    const enhancedPrompt = (result?.text || String(draft)).trim();
    return res.json({ success: true, enhancedPrompt });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});



router.get('/tools', (req, res) => {
  res.json({ success: true, tools: toolRegistry.listTools() });
});

// إدارة الجلسات الكاملة (قائمة، عرض، تعديل/تثبيت، حذف، تصدير، اقتطاع)
router.get('/conversations', async (req, res) => {
  const list = await memoryManager.listConversations();
  res.json({ success: true, conversations: list });
});

router.get('/conversations/:sessionId', async (req, res) => {
  const conv = await memoryManager.getOrCreateConversation(req.params.sessionId);
  res.json({ success: true, conversation: conv });
});

router.patch('/conversations/:sessionId', async (req, res) => {
  try {
    const updated = await memoryManager.updateConversation(req.params.sessionId, req.body);
    res.json({ success: true, conversation: updated });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.delete('/conversations/:sessionId', async (req, res) => {
  try {
    const result = await memoryManager.deleteConversation(req.params.sessionId);
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.get('/conversations/:sessionId/export', async (req, res) => {
  try {
    const format = req.query.format === 'json' ? 'json' : 'md';
    const exported = await memoryManager.exportConversation(req.params.sessionId, format);
    res.json({ success: true, ...exported });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.post('/conversations/:sessionId/truncate', async (req, res) => {
  try {
    const { fromIndex } = req.body;
    const conv = await memoryManager.truncateConversationFromIndex(req.params.sessionId, fromIndex);
    res.json({ success: true, conversation: conv });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// إدارة الذاكرة الدلالية والمتجهات
router.post('/memory/fact', async (req, res) => {
  try {
    const saved = await memoryManager.saveEpisodicFact(req.body);
    res.json({ success: true, fact: saved });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.get('/memory/facts', async (req, res) => {
  const facts = await memoryManager.getTopEpisodicFacts(30);
  res.json({ success: true, facts, vectorStats: localVectorStore.getStats() });
});

router.get('/memory/vectors', async (req, res) => {
  await localVectorStore.init();
  const q = String(req.query.q || '').trim();
  if (q) {
    const matches = await localVectorStore.search(q, { topK: 15, minScore: 0.15 });
    return res.json({ success: true, chunks: matches });
  }
  const latest = localVectorStore.documents
    .slice(-25)
    .reverse()
    .map(({ id, source, chunkIndex, content, metadata }) => ({ id, source, chunkIndex, content, metadata }));
  res.json({ success: true, chunks: latest });
});

router.delete('/memory/vectors/:id', async (req, res) => {
  await localVectorStore.init();
  const targetId = decodeURIComponent(req.params.id);
  const before = localVectorStore.documents.length;
  localVectorStore.documents = localVectorStore.documents.filter((d) => d.id !== targetId);
  await localVectorStore.persistNow();
  res.json({ success: true, removed: before - localVectorStore.documents.length });
});

router.post('/memory/index-codebase', async (req, res) => {
  try {
    const { directoryPath } = req.body;
    if (!directoryPath) {
      return res.status(400).json({ success: false, error: 'directoryPath is required.' });
    }
    const stats = await CodebaseIndexer.indexDirectory(directoryPath);
    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// حفظ كود من لوحة الأكواد مباشرة إلى القرص
router.post('/write-artifact', async (req, res) => {
  try {
    const { targetPath, content } = req.body;
    const result = await fsManagerTool.execute({ operation: 'write_file', targetPath, content });
    res.json({ success: true, result });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// استيراد رابط محادثة مُشاركة
router.post('/import-shared-chat', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ success: false, error: 'URL is required.' });
    }
    const result = await sharedChatReaderTool.execute({ url, importAsSession: true });
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// خزنة الإعدادات ومفاتيح API
router.get('/settings', async (req, res) => {
  const settings = await SettingsVault.getSettings();
  res.json({ success: true, settings });
});

router.post('/settings', async (req, res) => {
  try {
    const settings = await SettingsVault.updateSettings(req.body);
    res.json({ success: true, settings });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

export default router;
```

---

## `backend\src\routes\routerTestRoutes.js`

```javascript
import express from 'express';
import { modelRouter } from '../core/router/ModelRouter.js';

const router = express.Router();

router.get('/status', async (req, res) => {
  try {
    const status = await modelRouter.getSystemStatus();
    res.json({ success: true, status });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/mode', (req, res) => {
  try {
    const { mode } = req.body;
    const activeMode = modelRouter.setMode(mode);
    res.json({ success: true, activeMode });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.post('/test', async (req, res) => {
  try {
    const {
      prompt = 'اكتب دالة بايثون سريعة لحساب أعداد فيبوناتشي وأعد النتيجة بصيغة JSON.',
      taskType = 'coding',
      modeOverride = null,
      jsonMode = false,
    } = req.body;

    const systemPrompt = jsonMode
      ? 'You are XERIF-AI AGENT. Respond strictly in valid JSON with keys: "language", "code", "explanation_ar".'
      : 'You are XERIF-AI AGENT, an elite bilingual AI coding assistant.';

    const result = await modelRouter.generate({
      systemPrompt,
      messages: [{ role: 'user', content: prompt }],
      taskType,
      modeOverride,
      jsonMode,
      requiredJsonKeys: jsonMode ? ['language', 'code', 'explanation_ar'] : [],
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
```

---

## `backend\src\routes\voiceAndCronRoutes.js`

```javascript
import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { voiceService } from '../services/voiceService.js';
import { cronSchedulerService } from '../services/cronSchedulerService.js';
import { agentLoop } from '../core/agent/AgentLoop.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOAD_DIR = path.resolve(__dirname, '../../../temp/audio_in');

const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.webm';
    cb(null, `voice_${Date.now()}${ext}`);
  },
});

const upload = multer({ storage, limits: { fileSize: 25 * 1024 * 1024 } });
const router = express.Router();

// ==========================================
// 1. مسارات محرك الصوت (Voice Companion API)
// ==========================================

// تقديم ملفات الصوت المولدة (MP3) للواجهة
router.use('/voice/audio', express.static(voiceService.getAudioOutputDirectory()));

// تحويل صوت المستخدم إلى نص فقط (Whisper STT)
router.post('/voice/transcribe', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No audio file uploaded.' });
    }
    const { language = 'auto', modelSize = 'small' } = req.body;
    const transcript = await voiceService.transcribeAudio(req.file.path, { language, modelSize });
    res.json(transcript);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// تحويل نص إلى صوت بشري مجاني (Edge-TTS)
router.post('/voice/speak', async (req, res) => {
  try {
    const { text, voice = null, rate = '+5%' } = req.body;
    const audioResult = await voiceService.synthesizeSpeech({ text, voice, rate });
    res.json(audioResult);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// محادثة صوتية متكاملة (صوت المستخدم -> تفكير الوكيل -> رد صوتي ونصي)
router.post('/voice/chat', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Audio file is required.' });
    }

    const { sessionId = 'voice-session', language = 'auto', voice = null } = req.body;

    // 1. تفريغ صوت المستخدم محلياً على كرت RTX 2060
    const stt = await voiceService.transcribeAudio(req.file.path, { language, modelSize: 'small' });

    // 2. تمرير النص إلى حلقة الوكيل المستقلة
    const agentRes = await agentLoop.run({
      sessionId,
      userMessage: stt.text,
      taskType: 'fast',
    });

    // 3. تحويل رد الوكيل إلى صوت MP3
    const tts = await voiceService.synthesizeSpeech({
      text: agentRes.response,
      voice,
    });

    res.json({
      success: true,
      userTranscript: stt.text,
      detectedLanguage: stt.language,
      agentResponse: agentRes.response,
      executionSteps: agentRes.executionSteps,
      audioUrl: tts.audioUrl,
      voiceUsed: tts.voiceUsed,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// 2. مسارات المُجدول الاستباقي (Cron Scheduler)
// ==========================================

router.get('/cron/tasks', async (req, res) => {
  const tasks = await cronSchedulerService.listTasks();
  res.json({ success: true, tasks });
});

router.post('/cron/tasks', async (req, res) => {
  try {
    const task = await cronSchedulerService.createTask(req.body);
    res.json({ success: true, task });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.post('/cron/tasks/:taskId/run', async (req, res) => {
  try {
    const result = await cronSchedulerService.executeTaskNow(req.params.taskId);
    res.json(result);
  } catch (error) {
    res.status(404).json({ success: false, error: error.message });
  }
});

router.delete('/cron/tasks/:taskId', async (req, res) => {
  try {
    const result = await cronSchedulerService.deleteTask(req.params.taskId);
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});



router.patch('/cron/tasks/:taskId/toggle', async (req, res) => {
  try {
    const task = await cronSchedulerService.toggleTask(req.params.taskId);
    res.json({ success: true, task });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});



export default router;
```

---

## `backend\src\services\cronSchedulerService.js`

```javascript
import cron from 'node-cron';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v4 as uuidv4 } from 'uuid';
import { isDatabaseConnected } from '../config/db.js';
import { ScheduledTask } from '../core/memory/models/ScheduledTask.js';
import { agentLoop } from '../core/agent/AgentLoop.js';
import { toolRegistry } from '../core/agent/ToolRegistry.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCHEDULES_FILE = path.resolve(__dirname, '../../data/schedules.json');

export class CronSchedulerService {
  constructor() {
    this.activeJobs = new Map();
    this.fallbackTasks = new Map();
  }

  async persistJsonStore() {
    await fs.mkdir(path.dirname(SCHEDULES_FILE), { recursive: true });
    const list = Array.from(this.fallbackTasks.values());
    await fs.writeFile(SCHEDULES_FILE, JSON.stringify(list, null, 2), 'utf-8');
  }

  async loadJsonStore() {
    try {
      const raw = await fs.readFile(SCHEDULES_FILE, 'utf-8');
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        list.forEach((t) => this.fallbackTasks.set(t.taskId, t));
      }
    } catch {
      await this.persistJsonStore();
    }
  }

  async init() {
    await this.loadJsonStore();
    let tasks = [];
    if (isDatabaseConnected()) {
      tasks = await ScheduledTask.find({ enabled: true }).lean();
    } else {
      tasks = Array.from(this.fallbackTasks.values()).filter((t) => t.enabled);
    }

    for (const task of tasks) {
      this.scheduleInMemory(task);
    }

    this.registerAgentCronTool();
    console.log(`⏰ [XERIF-AI CronScheduler]: تم تفعيل ${tasks.length} مهام مجدولة استباقية.`);
  }

  scheduleInMemory(task) {
    if (this.activeJobs.has(task.taskId)) {
      this.activeJobs.get(task.taskId).stop();
      this.activeJobs.delete(task.taskId);
    }

    if (!task.enabled || !cron.validate(task.cronExpression)) return;

    const job = cron.schedule(task.cronExpression, async () => {
      await this.executeTaskNow(task.taskId);
    });

    this.activeJobs.set(task.taskId, job);
  }

  async createTask({ name, cronExpression, prompt, autoApproveDestructive = false }) {
    if (!cron.validate(cronExpression)) {
      throw new Error(
        `Invalid cron expression "${cronExpression}". Examples: "*/15 * * * *", "0 9 * * *".`
      );
    }

    const taskId = `cron_${uuidv4().slice(0, 8)}`;
    const taskData = {
      taskId,
      name,
      cronExpression,
      prompt,
      autoApproveDestructive: Boolean(autoApproveDestructive),
      enabled: true,
      lastRunAt: null,
      lastStatus: 'never',
      lastOutputPreview: '',
      runCount: 0,
    };

    if (isDatabaseConnected()) {
      await ScheduledTask.create(taskData);
    }
    this.fallbackTasks.set(taskId, taskData);
    await this.persistJsonStore();

    this.scheduleInMemory(taskData);
    return taskData;
  }

  async toggleTask(taskId) {
    let task = isDatabaseConnected()
      ? await ScheduledTask.findOne({ taskId })
      : this.fallbackTasks.get(taskId);

    if (!task) throw new Error(`Task "${taskId}" not found.`);
    task.enabled = !task.enabled;

    if (isDatabaseConnected()) await task.save();
    this.fallbackTasks.set(taskId, task.toObject ? task.toObject() : task);
    await this.persistJsonStore();

    this.scheduleInMemory(task);
    return task;
  }

  async listTasks() {
    if (isDatabaseConnected()) {
      return ScheduledTask.find({}).sort({ createdAt: -1 }).lean();
    }
    return Array.from(this.fallbackTasks.values());
  }

  async deleteTask(taskId) {
    if (this.activeJobs.has(taskId)) {
      this.activeJobs.get(taskId).stop();
      this.activeJobs.delete(taskId);
    }

    if (isDatabaseConnected()) {
      await ScheduledTask.deleteOne({ taskId });
    }
    this.fallbackTasks.delete(taskId);
    await this.persistJsonStore();

    return { deleted: true, taskId };
  }

  async executeTaskNow(taskId) {
    const task = isDatabaseConnected()
      ? await ScheduledTask.findOne({ taskId })
      : this.fallbackTasks.get(taskId);

    if (!task) {
      throw new Error(`Scheduled task "${taskId}" not found.`);
    }

    try {
      const result = await agentLoop.run({
        sessionId: `scheduled_${task.taskId}`,
        userMessage: `[PROACTIVE SCHEDULED TASK: ${task.name}]\n${task.prompt}`,
        taskType: 'reasoning',
        autoApproveDestructive: task.autoApproveDestructive,
      });

      const preview = (result.response || '').slice(0, 600);
      task.lastRunAt = new Date();
      task.lastStatus = 'success';
      task.lastOutputPreview = preview;
      task.runCount = (task.runCount || 0) + 1;

      if (isDatabaseConnected()) await task.save();
      this.fallbackTasks.set(taskId, task.toObject ? task.toObject() : task);
      await this.persistJsonStore();

      return { success: true, taskId, output: result.response };
    } catch (err) {
      task.lastRunAt = new Date();
      task.lastStatus = 'error';
      task.lastOutputPreview = err.message;
      if (isDatabaseConnected()) await task.save();
      this.fallbackTasks.set(taskId, task.toObject ? task.toObject() : task);
      await this.persistJsonStore();

      return { success: false, taskId, error: err.message };
    }
  }

  registerAgentCronTool() {
    toolRegistry.registerTool({
      name: 'cron_scheduler',
      description:
        'Create, list, trigger immediately, or delete proactive background scheduled tasks using 5-field cron expressions.',
      riskLevel: 'elevated',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['create', 'list', 'run_now', 'delete'] },
          name: { type: 'string' },
          cronExpression: { type: 'string' },
          prompt: { type: 'string' },
          taskId: { type: 'string' },
        },
        required: ['action'],
      },
      execute: async (args) => {
        switch (args.action) {
          case 'create':
            return this.createTask({
              name: args.name || 'مهمة مجدولة',
              cronExpression: args.cronExpression,
              prompt: args.prompt,
            });
          case 'list':
            return { tasks: await this.listTasks() };
          case 'run_now':
            return this.executeTaskNow(args.taskId);
          case 'delete':
            return this.deleteTask(args.taskId);
          default:
            throw new Error(`Unsupported cron_scheduler action: ${args.action}`);
        }
      },
    });
  }
}

export const cronSchedulerService = new CronSchedulerService();
```

---

## `backend\src\services\voiceService.js`

```javascript
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v4 as uuidv4 } from 'uuid';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BACKEND_ROOT = path.resolve(__dirname, '../..');
const PROJECT_ROOT = path.resolve(BACKEND_ROOT, '..');
const VENV_PYTHON = path.join(BACKEND_ROOT, 'venv', 'Scripts', 'python.exe');
const WHISPER_SCRIPT = path.join(BACKEND_ROOT, 'python_services', 'whisper_transcribe.py');
const WHISPER_CACHE_DIR = path.join(PROJECT_ROOT, 'models', 'whisper');
const AUDIO_OUT_DIR = path.join(PROJECT_ROOT, 'temp', 'audio_out');

export class VoiceService {
  constructor() {
    this.defaultArabicVoice = 'ar-SA-HamedNeural'; // صوت عربي رجالي واضح واحترافي
    this.defaultEnglishVoice = 'en-US-AndrewNeural';
  }

  async resolvePythonBinary() {
    try {
      await fs.access(VENV_PYTHON);
      return VENV_PYTHON;
    } catch {
      return 'python';
    }
  }

  /**
   * تنظيف النص من كتل الأكواد ورموز Markdown لكي يُنطق بسلاسة طبيعية
   */
  sanitizeTextForSpeech(rawText) {
    if (!rawText) return '';
    return rawText
      .replace(/```[\s\S]*?```/g, ' تم إرفاق الكود البرمجي في الشاشة. ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/[#>*_~|-]+/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 3500);
  }

  /**
   * تحويل ملف صوتي إلى نص محلياً عبر faster-whisper
   */
  async transcribeAudio(audioFilePath, { language = 'auto', modelSize = 'small' } = {}) {
    const pythonBin = await this.resolvePythonBinary();

    const { stdout, stderr } = await execFileAsync(
      pythonBin,
      [
        WHISPER_SCRIPT,
        '--audio',
        audioFilePath,
        '--model',
        modelSize,
        '--language',
        language,
        '--cache_dir',
        WHISPER_CACHE_DIR,
      ],
      {
        timeout: 120_000,
        maxBuffer: 1024 * 1024 * 5,
      }
    );

    const lines = stdout.trim().split(/\r?\n/);
    const lastJsonLine = lines[lines.length - 1];
    const parsed = JSON.parse(lastJsonLine);

    if (!parsed.success) {
      throw new Error(parsed.error || stderr || 'Whisper transcription failed.');
    }

    return parsed;
  }

  /**
   * تحويل النص إلى ملف صوتي MP3 مجاني عالي الجودة عبر edge-tts
   */
  async synthesizeSpeech({ text, voice = null, rate = '+5%' }) {
    const spokenText = this.sanitizeTextForSpeech(text);
    if (!spokenText) {
      throw new Error('No speakable text provided for TTS synthesis.');
    }

    await fs.mkdir(AUDIO_OUT_DIR, { recursive: true });

    // الكشف التلقائي عن اللغة لاختيار الصوت المناسب
    const hasArabic = /[\u0600-\u06FF]/.test(spokenText);
    const selectedVoice = voice || (hasArabic ? this.defaultArabicVoice : this.defaultEnglishVoice);

    const fileName = `xerif_tts_${uuidv4()}.mp3`;
    const outputPath = path.join(AUDIO_OUT_DIR, fileName);
    const pythonBin = await this.resolvePythonBinary();

    await execFileAsync(
      pythonBin,
      [
        '-m',
        'edge_tts',
        '--voice',
        selectedVoice,
        '--rate',
        rate,
        '--text',
        spokenText,
        '--write-media',
        outputPath,
      ],
      { timeout: 45_000 }
    );

    return {
      success: true,
      fileName,
      filePath: outputPath,
      audioUrl: `/api/voice/audio/${fileName}`,
      voiceUsed: selectedVoice,
      spokenTextPreview: spokenText.slice(0, 150),
    };
  }

  getAudioOutputDirectory() {
    return AUDIO_OUT_DIR;
  }
}

export const voiceService = new VoiceService();
```

---

## `backend\src\tools\fsManagerTool.js`

```javascript
import fs from 'node:fs/promises';
import path from 'node:path';

const FORBIDDEN_SYSTEM_PREFIXES = [
  'c:\\windows',
  'c:\\program files',
  'c:\\program files (x86)',
  'c:\\programdata',
];

function resolveSafePath(targetPath, workspacePath) {
  const base = workspacePath || process.cwd();
  const resolved = path.isAbsolute(targetPath)
    ? path.normalize(targetPath)
    : path.resolve(base, targetPath);

  const lower = resolved.toLowerCase();
  for (const forbidden of FORBIDDEN_SYSTEM_PREFIXES) {
    if (lower.startsWith(forbidden)) {
      throw new Error(`Security Block: Access to Windows system path "${resolved}" is strictly forbidden.`);
    }
  }
  return resolved;
}

export const fsManagerTool = {
  name: 'fs_manager',
  description:
    'Manage local files and directories: list directory contents, read file content, write/create files, apply surgical search-and-replace patches, search text across files, or delete files.',
  riskLevel: 'elevated',
  parameters: {
    type: 'object',
    properties: {
      operation: {
        type: 'string',
        enum: ['list_dir', 'read_file', 'write_file', 'patch_file', 'search_text', 'delete_path'],
        description: 'File system operation to perform',
      },
      targetPath: {
        type: 'string',
        description: 'Absolute path (e.g. E:\\MyProject\\index.js) or path relative to workspace',
      },
      content: {
        type: 'string',
        description: 'Full file content for write_file',
      },
      searchBlock: {
        type: 'string',
        description: 'Exact existing code snippet to replace (for patch_file)',
      },
      replaceBlock: {
        type: 'string',
        description: 'New code snippet to insert in place of searchBlock (for patch_file)',
      },
      query: {
        type: 'string',
        description: 'Text or regex pattern to search for (for search_text)',
      },
    },
    required: ['operation', 'targetPath'],
  },

  async execute(args, context = {}) {
    const { operation, targetPath, content, searchBlock, replaceBlock, query } = args;
    const resolvedPath = resolveSafePath(targetPath, context.workspacePath);

    switch (operation) {
      case 'list_dir': {
        const entries = await fs.readdir(resolvedPath, { withFileTypes: true });
        const items = entries
          .filter((e) => e.name !== 'node_modules' && e.name !== '.git')
          .map((e) => ({
            name: e.name,
            type: e.isDirectory() ? 'directory' : 'file',
            fullPath: path.join(resolvedPath, e.name),
          }));
        return { path: resolvedPath, count: items.length, items };
      }

      case 'read_file': {
        const stat = await fs.stat(resolvedPath);
        if (stat.size > 500 * 1024) {
          throw new Error(`File "${resolvedPath}" is too large (${stat.size} bytes). Max allowed is 500KB.`);
        }
        const fileText = await fs.readFile(resolvedPath, 'utf-8');
        const lines = fileText.split(/\r?\n/);
        return {
          path: resolvedPath,
          totalLines: lines.length,
          content: fileText,
        };
      }

      case 'write_file': {
        if (typeof content !== 'string') {
          throw new Error('Parameter "content" is required for write_file.');
        }
        await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
        await fs.writeFile(resolvedPath, content, 'utf-8');
        return {
          status: 'written',
          path: resolvedPath,
          bytesWritten: Buffer.byteLength(content, 'utf-8'),
        };
      }

      case 'patch_file': {
        if (!searchBlock || typeof replaceBlock !== 'string') {
          throw new Error('Parameters "searchBlock" and "replaceBlock" are required for patch_file.');
        }
        const original = await fs.readFile(resolvedPath, 'utf-8');
        if (!original.includes(searchBlock)) {
          throw new Error(
            `patch_file failed: Exact "searchBlock" not found in "${resolvedPath}". Read the file first to verify exact indentation and lines.`
          );
        }
        const updated = original.replace(searchBlock, replaceBlock);
        await fs.writeFile(resolvedPath, updated, 'utf-8');
        return {
          status: 'patched',
          path: resolvedPath,
          message: 'Code block successfully replaced.',
        };
      }

      case 'search_text': {
        if (!query) {
          throw new Error('Parameter "query" is required for search_text.');
        }
        const matches = [];
        const ignoreDirs = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'vector_store', '__pycache__']);

        async function scan(dir) {
          if (matches.length >= 40) return;
          const entries = await fs.readdir(dir, { withFileTypes: true });
          for (const entry of entries) {
            if (ignoreDirs.has(entry.name)) continue;
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
              await scan(full);
            } else if (entry.isFile()) {
              try {
                const stat = await fs.stat(full);
                if (stat.size > 300 * 1024) continue;
                const text = await fs.readFile(full, 'utf-8');
                const lines = text.split(/\r?\n/);
                lines.forEach((line, idx) => {
                  if (matches.length < 40 && line.toLowerCase().includes(query.toLowerCase())) {
                    matches.push({
                      file: full,
                      line: idx + 1,
                      preview: line.trim().slice(0, 180),
                    });
                  }
                });
              } catch {
                // تجاهل الملفات الثنائية غير النصية
              }
            }
          }
        }

        await scan(resolvedPath);
        return { root: resolvedPath, query, matchesCount: matches.length, matches };
      }

      case 'delete_path': {
        await fs.rm(resolvedPath, { recursive: true, force: true });
        return { status: 'deleted', path: resolvedPath };
      }

      default:
        throw new Error(`Unsupported fs_manager operation: ${operation}`);
    }
  },
};
```

---

## `backend\src\tools\registerAllTools.js`

```javascript
import { toolRegistry } from '../core/agent/ToolRegistry.js';
import { fsManagerTool } from './fsManagerTool.js';
import { terminalExecutorTool } from './terminalExecutorTool.js';
import { webResearcherTool } from './webResearcherTool.js';
import { visionInspectorTool } from './visionInspectorTool.js';
import { sharedChatReaderTool } from './sharedChatReaderTool.js';

export function registerAllTools() {
  toolRegistry.registerTool(fsManagerTool);
  toolRegistry.registerTool(terminalExecutorTool);
  toolRegistry.registerTool(webResearcherTool);
  toolRegistry.registerTool(visionInspectorTool);
  toolRegistry.registerTool(sharedChatReaderTool);
}
```

---

## `backend\src\tools\sharedChatReaderTool.js`

```javascript
﻿import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { memoryManager } from '../core/memory/MemoryManager.js';
import { localVectorStore } from '../core/memory/LocalVectorStore.js';

function findInstalledBrowserExecutable() {
  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
  ];

  for (const exePath of candidates) {
    if (exePath && fs.existsSync(exePath)) {
      return exePath;
    }
  }
  return null;
}

function chunkTextForEmbedding(text, chunkSize = 700, overlap = 100) {
  const chunks = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    chunks.push(text.slice(start, end));
    if (end === text.length) break;
    start += chunkSize - overlap;
  }
  return chunks;
}

async function scrapeSharedConversation(url) {
  const executablePath = findInstalledBrowserExecutable();
  if (!executablePath) {
    throw new Error('لم يتم العثور على متصفح Edge أو Chrome مثبت على النظام.');
  }

  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--disable-blink-features=AutomationControlled', '--no-sandbox'],
  });

  try {
    const context = await browser.newContext({
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      locale: 'en-US',
    });

    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 35_000 });

    try {
      const consentBtn = page
        .locator(
          'button:has-text("Accept all"), button:has-text("I agree"), button:has-text("قبول الكل"), form[action*="consent"] button'
        )
        .first();
      if (await consentBtn.isVisible({ timeout: 2500 })) {
        await consentBtn.click();
        await page.waitForTimeout(1500);
      }
    } catch {
      // لا توجد نافذة موافقة
    }

    await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
    await page
      .waitForSelector('user-query, model-response, message-content, [data-message-author-role], main', {
        timeout: 12_000,
      })
      .catch(() => {});
    await page.waitForTimeout(2500);

    const extracted = await page.evaluate(() => {
      const rawTitle = (document.title || 'محادثة مستوردة').replace(/^Gemini\s*-\s*/i, '').trim();
      const turns = [];

      const geminiNodes = document.querySelectorAll(
        'user-query, model-response, .user-query-container, .model-response-text, message-content'
      );

      if (geminiNodes.length > 0) {
        geminiNodes.forEach((node) => {
          const tag = node.tagName.toLowerCase();
          if (tag === 'model-response' && node.querySelector('message-content')) return;

          // إزالة بادئة You said المخفية في DOM الخاص بـ Gemini
          const text = (node.innerText || '').replace(/^You said\s*/i, '').trim();
          if (!text || text.length < 2) return;

          const isUser = tag.includes('user') || String(node.className || '').includes('user');
          turns.push({
            role: isUser ? 'user' : 'assistant',
            content: text,
          });
        });
      }

      if (turns.length === 0) {
        const gptMessages = document.querySelectorAll('[data-message-author-role]');
        gptMessages.forEach((el) => {
          const role = el.getAttribute('data-message-author-role');
          const text = (el.innerText || '').trim();
          if (text && (role === 'user' || role === 'assistant')) {
            turns.push({ role, content: text });
          }
        });
      }

      const mainContainer = document.querySelector('main') || document.body;
      const clone = mainContainer.cloneNode(true);
      clone.querySelectorAll('script, style, nav, footer, header, button, svg').forEach((el) => el.remove());
      const cleanBodyText = (clone.innerText || '').replace(/\n{3,}/g, '\n\n').trim();

      return {
        title: rawTitle,
        turns,
        cleanBodyText,
      };
    });

    return extracted;
  } finally {
    await browser.close();
  }
}

export const sharedChatReaderTool = {
  name: 'shared_chat_reader',
  description:
    'Read, extract, and optionally import shared AI conversation links (share.gemini.google/..., gemini.google.com/share/..., chatgpt.com/share/..., claude.ai/share/...).',
  riskLevel: 'safe',
  parameters: {
    type: 'object',
    properties: {
      url: {
        type: 'string',
        description: 'The full shared conversation URL',
      },
      importAsSession: {
        type: 'boolean',
        description: 'If true, saves the conversation into XERIF-AI memory as a new session and indexes it.',
      },
    },
    required: ['url'],
  },

  async execute(args) {
    const { url, importAsSession = false } = args;

    if (!url || !url.startsWith('http')) {
      throw new Error('يرجى تزويد رابط صحيح يبدأ بـ http أو https.');
    }

    const data = await scrapeSharedConversation(url);
    const structuredTranscript =
      data.turns.length > 0
        ? data.turns.map((t) => `[${t.role.toUpperCase()}]: ${t.content}`).join('\n\n---\n\n')
        : data.cleanBodyText;

    if (!structuredTranscript || structuredTranscript.length < 15) {
      throw new Error('تعذر استخراج محتوى المحادثة. تأكد من أن الرابط عام (Public) وليس محذوفاً.');
    }

    let importedSessionId = null;

    if (importAsSession) {
      importedSessionId = `shared_${Date.now()}`;
      const firstUserSnippet = data.turns.find((t) => t.role === 'user')?.content || data.title;
      const cleanSessionTitle = `مستورد: ${firstUserSnippet.slice(0, 42)}`;

      const conv = await memoryManager.getOrCreateConversation(importedSessionId);
      conv.title = cleanSessionTitle;

      if (data.turns.length > 0) {
        for (const turn of data.turns) {
          await memoryManager.appendMessage(importedSessionId, {
            role: turn.role,
            content: turn.content,
          });
        }
      } else {
        await memoryManager.appendMessage(importedSessionId, {
          role: 'user',
          content: `[محتوى محادثة مُشاركة من الرابط: ${url}]\n\n${structuredTranscript.slice(0, 15000)}`,
        });
      }

      // تقسيم المحادثة إلى مقاطع 1200 حرف لتتوافق مع حد 2048 توكن في nomic-embed-text
      const chunks = chunkTextForEmbedding(structuredTranscript.slice(0, 16000), 700, 100);
      for (let i = 0; i < chunks.length; i++) {
        try {
          await localVectorStore.upsertChunk({
            source: `shared_chat:${importedSessionId}`,
            chunkIndex: i,
            content: `[Imported Shared Chat | Part ${i + 1}/${chunks.length} | URL: ${url}]\n${chunks[i]}`,
            metadata: { type: 'shared_chat', url, sessionId: importedSessionId, part: i + 1 },
          });
        } catch (embedErr) {
          console.warn(`[XERIF-AI SharedChat] ⚠️ تعذر تضمين المقطع ${i + 1}: ${embedErr.message}`);
        }
      }
      await localVectorStore.persistNow();
    }

    return {
      success: true,
      url,
      title: data.title,
      turnsCount: data.turns.length,
      importedSessionId,
      conversationContent: structuredTranscript.slice(0, 9500),
    };
  },
};

```

---

## `backend\src\tools\terminalExecutorTool.js`

```javascript
import { modelRouter } from '../core/router/ModelRouter.js';
import { CommandSandbox } from '../utils/CommandSandbox.js';

export const terminalExecutorTool = {
  name: 'terminal_executor',
  description:
    'Execute shell commands (PowerShell, Node.js, Python, npm, git) inside CommandSandbox with path protection and strict timeout. Captures stdout, stderr, exitCode, and diagnoses errors automatically.',
  riskLevel: 'destructive',
  parameters: {
    type: 'object',
    properties: {
      command: {
        type: 'string',
        description: 'The shell command to execute (e.g. "node script.js" or "python test.py")',
      },
      cwd: {
        type: 'string',
        description: 'Working directory path where the command should run',
      },
      timeoutMs: {
        type: 'number',
        description: 'Execution timeout in milliseconds (default 30000)',
      },
    },
    required: ['command'],
  },

  async execute(args, context = {}) {
    const { command, cwd, timeoutMs = 30_000 } = args;
    const workingDir = cwd || context.workspacePath || process.cwd();

    try {
      const result = await CommandSandbox.execute(command, {
        cwd: workingDir,
        timeoutMs,
      });

      return {
        success: true,
        exitCode: 0,
        command: result.sanitizedCommand,
        cwd: result.cwd,
        durationMs: result.durationMs,
        stdout: result.stdout.slice(0, 6000),
        stderr: result.stderr.slice(0, 2000),
      };
    } catch (err) {
      const stdout = (err.stdout || '').trim().slice(0, 3000);
      const stderr = (err.stderr || err.message || '').trim().slice(0, 4000);
      const exitCode = typeof err.code === 'number' ? err.code : 1;

      let autoDebug = null;
      try {
        const diagRes = await modelRouter.generate({
          systemPrompt:
            'You are an expert Windows/Node/Python debugging engine. Analyze the failed terminal command and stderr, and return ONLY valid JSON: {"rootCause": "...", "fixStrategy": "...", "suggestedCommand": "..."}',
          messages: [
            {
              role: 'user',
              content: `Command: ${command}\nWorking Dir: ${workingDir}\nExit Code: ${exitCode}\nSTDERR:\n${stderr}\nSTDOUT:\n${stdout}`,
            },
          ],
          taskType: 'fast',
          temperature: 0.1,
          jsonMode: true,
        });
        autoDebug = diagRes.json;
      } catch {
        autoDebug = { rootCause: 'Command failed inside sandbox.', fixStrategy: 'Inspect stderr details.' };
      }

      return {
        success: false,
        exitCode,
        command,
        cwd: workingDir,
        stdout,
        stderr,
        autoDebug,
      };
    }
  },
};
```

---

## `backend\src\tools\visionInspectorTool.js`

```javascript
import fs from 'node:fs/promises';
import path from 'node:path';
import { modelRouter } from '../core/router/ModelRouter.js';

const MIME_MAP = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

export const visionInspectorTool = {
  name: 'vision_inspector',
  description:
    'Analyze a local image file or screenshot (UI mockup, error screenshot, diagram, or document) using multimodal vision intelligence.',
  riskLevel: 'safe',
  parameters: {
    type: 'object',
    properties: {
      imagePath: {
        type: 'string',
        description: 'Local file path to the image (e.g. E:\\Screenshots\\error.png)',
      },
      question: {
        type: 'string',
        description: 'Specific question or instruction about what to inspect or extract from the image',
      },
    },
    required: ['imagePath'],
  },

  async execute(args, context = {}) {
    const {
      imagePath,
      question = 'Analyze this image thoroughly. If it shows a UI or error message, explain the exact issue and provide the solution.',
    } = args;

    const resolvedPath = path.isAbsolute(imagePath)
      ? imagePath
      : path.resolve(context.workspacePath || process.cwd(), imagePath);

    const ext = path.extname(resolvedPath).toLowerCase();
    const mimeType = MIME_MAP[ext];
    if (!mimeType) {
      throw new Error(`Unsupported image format "${ext}". Supported: ${Object.keys(MIME_MAP).join(', ')}`);
    }

    const buffer = await fs.readFile(resolvedPath);
    const base64 = buffer.toString('base64');

    const result = await modelRouter.generate({
      systemPrompt:
        'You are XERIF-AI Vision Inspector. Analyze visual inputs with extreme engineering precision. Respond in the same language as the user question.',
      messages: [{ role: 'user', content: question }],
      taskType: 'vision',
      images: [{ base64, mimeType }],
    });

    return {
      imagePath: resolvedPath,
      mimeType,
      analysis: result.text,
      modelUsed: result.meta,
    };
  },
};
```

---

## `backend\src\tools\webResearcherTool.js`

```javascript
import axios from 'axios';
import * as cheerio from 'cheerio';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export const webResearcherTool = {
  name: 'web_researcher',
  description:
    'Search the live web for up-to-date documentation, APIs, error solutions, or news, or scrape clean text from a specific URL.',
  riskLevel: 'safe',
  parameters: {
    type: 'object',
    properties: {
      mode: {
        type: 'string',
        enum: ['search', 'fetch_url'],
        description: '"search" to query DuckDuckGo, or "fetch_url" to read the clean text of a webpage',
      },
      query: {
        type: 'string',
        description: 'Search keywords (required when mode is "search")',
      },
      url: {
        type: 'string',
        description: 'Target webpage URL (required when mode is "fetch_url")',
      },
      maxResults: {
        type: 'number',
        description: 'Maximum search results to return (default 6)',
      },
    },
    required: ['mode'],
  },

  async execute(args) {
    const { mode, query, url, maxResults = 6 } = args;

    if (mode === 'search') {
      if (!query) {
        throw new Error('Parameter "query" is required for web_researcher search mode.');
      }

      const searchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
      const response = await axios.get(searchUrl, {
        headers: { 'User-Agent': USER_AGENT },
        timeout: 15_000,
      });

      const $ = cheerio.load(response.data);
      const results = [];

      $('.result').each((_, el) => {
        if (results.length >= maxResults) return;
        const titleEl = $(el).find('.result__title a');
        const snippetEl = $(el).find('.result__snippet');
        const title = titleEl.text().trim();
        let href = titleEl.attr('href') || '';
        const snippet = snippetEl.text().trim();

        // استخراج الرابط الحقيقي من إعادة توجيه DuckDuckGo إن وُجد
        const uddgMatch = href.match(/uddg=([^&]+)/);
        if (uddgMatch && uddgMatch[1]) {
          href = decodeURIComponent(uddgMatch[1]);
        }

        if (title && href) {
          results.push({ title, url: href, snippet });
        }
      });

      return {
        mode: 'search',
        query,
        resultsCount: results.length,
        results,
      };
    }

    if (mode === 'fetch_url') {
      if (!url) {
        throw new Error('Parameter "url" is required for web_researcher fetch_url mode.');
      }

      const response = await axios.get(url, {
        headers: { 'User-Agent': USER_AGENT },
        timeout: 20_000,
        maxContentLength: 2 * 1024 * 1024,
      });

      const $ = cheerio.load(response.data);
      $('script, style, nav, footer, iframe, noscript, svg').remove();

      const pageTitle = $('title').text().trim();
      const bodyText = $('body')
        .text()
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 8000);

      return {
        mode: 'fetch_url',
        url,
        title: pageTitle,
        contentPreview: bodyText,
      };
    }

    throw new Error(`Unsupported web_researcher mode: ${mode}`);
  },
};
```

---

## `backend\src\utils\CommandSandbox.js`

```javascript
import { spawn } from 'node:child_process';
import path from 'node:path';

const DESTRUCTIVE_PATTERNS = [
  /rm\s+-rf\s+\//i,
  /rm\s+-rf\s+\*/i,
  /del\s+\/s\s+\/q\s+[a-z]:\\/i,
  /rd\s+\/s\s+\/q\s+[a-z]:\\/i,
  /rmdir\s+\/s\s+\/q\s+[a-z]:\\/i,
  /format\s+[a-z]:/i,
  /reg\s+delete/i,
  /shutdown(\.exe)?\s+/i,
  /taskkill\s+\/f\s+\/im\s+node\.exe/i,
  /:\(\)\{\s*:\|:&\s*\};:/, // Fork bomb
  /Remove-Item\s+.*-Recurse\s+.*-Force\s+[a-z]:\\/i,
];

const FORBIDDEN_SYSTEM_ROOTS = [
  'c:\\windows',
  'c:\\program files',
  'c:\\program files (x86)',
  'c:\\programdata',
  'c:\\users\\default',
];

export class CommandSandbox {
  /**
   * التحقق من أمان مسار العمل ومنع الوصول لمجلدات النظام الحساسة
   */
  static validateWorkspaceBoundary(targetCwd) {
    const resolved = path.resolve(targetCwd || process.cwd());
    const normalized = resolved.toLowerCase();

    for (const sysRoot of FORBIDDEN_SYSTEM_ROOTS) {
      if (normalized === sysRoot || normalized.startsWith(`${sysRoot}\\`)) {
        throw new Error(`Security Sandbox Block: يحظر تنفيذ الأوامر داخل مسار النظام "${resolved}".`);
      }
    }
    return resolved;
  }

  /**
   * فحص الأمر ضد الأنماط التدميرية واقتباس مسارات Windows ذات المسافات تلقائياً
   */
  static sanitizeAndValidateCommand(rawCommand) {
    if (!rawCommand || typeof rawCommand !== 'string' || !rawCommand.trim()) {
      throw new Error('Security Sandbox Block: الأمر فارغ أو غير صالح.');
    }

    const trimmed = rawCommand.trim();
    for (const pattern of DESTRUCTIVE_PATTERNS) {
      if (pattern.test(trimmed)) {
        throw new Error(`Security Sandbox Block: تم حظر الأمر لاحتوائه على نمط تدميري خطير (${pattern}).`);
      }
    }

    // اقتباس تلقائي لمسارات E:\XERIF-AI AGENT غير المقتبسة إن وُجدت
    const safeCommand = trimmed.replace(
      /(?<!["'])([A-Za-z]:\\(?:[^\\/:*?"<>|\r\n]+\\)*[^\\/:*?"<>|\r\n]*\s+[^\\/:*?"<>|\r\n]*)(?!["'])/g,
      '"$1"'
    );

    return safeCommand;
  }

  /**
   * تنفيذ معزول مع مهلة زمنية صارمة وإنهاء كامل لشجرة العمليات على Windows
   */
  static execute(rawCommand, { cwd = process.cwd(), timeoutMs = 30_000 } = {}) {
    const safeCwd = this.validateWorkspaceBoundary(cwd);
    const safeCommand = this.sanitizeAndValidateCommand(rawCommand);
    const startTime = Date.now();

    return new Promise((resolve, reject) => {
      const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', safeCommand], {
        cwd: safeCwd,
        windowsHide: true,
      });

      let stdout = '';
      let stderr = '';
      let timedOut = false;

      const timer = setTimeout(() => {
        timedOut = true;
        if (child.pid) {
          spawn('taskkill', ['/pid', String(child.pid), '/f', '/t'], { windowsHide: true });
        } else {
          child.kill('SIGKILL');
        }
      }, timeoutMs);

      child.stdout.on('data', (chunk) => {
        if (stdout.length < 16_000) stdout += chunk.toString('utf-8');
      });

      child.stderr.on('data', (chunk) => {
        if (stderr.length < 16_000) stderr += chunk.toString('utf-8');
      });

      child.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });

      child.on('close', (code) => {
        clearTimeout(timer);
        const durationMs = Date.now() - startTime;

        if (timedOut) {
          const timeoutErr = new Error(`Command execution timed out after ${timeoutMs}ms.`);
          timeoutErr.stdout = stdout;
          timeoutErr.stderr = `${stderr}\n[SANDBOX TIMEOUT]: تم إنهاء العملية لتجاوزها المهلة الزمنية (${timeoutMs}ms).`;
          timeoutErr.code = 124;
          return reject(timeoutErr);
        }

        if (code !== 0) {
          const execErr = new Error(`Command exited with code ${code}`);
          execErr.stdout = stdout;
          execErr.stderr = stderr;
          execErr.code = code ?? 1;
          return reject(execErr);
        }

        resolve({
          stdout: stdout.trim(),
          stderr: stderr.trim(),
          exitCode: 0,
          durationMs,
          cwd: safeCwd,
          sanitizedCommand: safeCommand,
        });
      });
    });
  }
}
```

---

## `backend\src\utils\keyPool.js`

```javascript
/**
 * مدير تدوير المفاتيح الذكي لـ XERIF-AI AGENT
 * يوزع الطلبات بنظام Round-Robin مع عزل مؤقت (Circuit Breaker) لأي مفتاح يتعرض لـ 429 Rate Limit
 */
export class KeyPool {
  constructor(name, keys = [], cooldownMs = 60_000) {
    this.name = name;
    this.keys = keys.map((key, index) => ({
      id: `${name}_KEY_${index + 1}`,
      value: key,
      cooldownUntil: 0,
      usageCount: 0,
      errorCount: 0,
    }));
    this.pointer = 0;
    this.cooldownMs = cooldownMs;
  }

  hasKeys() {
    return this.keys.length > 0;
  }

  getStats() {
    const now = Date.now();
    return {
      provider: this.name,
      totalKeys: this.keys.length,
      availableKeys: this.keys.filter((k) => k.cooldownUntil <= now).length,
      details: this.keys.map((k) => ({
        id: k.id,
        status: k.cooldownUntil <= now ? 'READY' : `COOLDOWN (${Math.ceil((k.cooldownUntil - now) / 1000)}s)`,
        usageCount: k.usageCount,
        errorCount: k.errorCount,
      })),
    };
  }

  getNextKey() {
    if (!this.hasKeys()) {
      return null;
    }

    const now = Date.now();
    const total = this.keys.length;

    for (let i = 0; i < total; i++) {
      const idx = (this.pointer + i) % total;
      const candidate = this.keys[idx];
      if (candidate.cooldownUntil <= now) {
        this.pointer = (idx + 1) % total;
        candidate.usageCount += 1;
        return candidate;
      }
    }

    const earliest = [...this.keys].sort((a, b) => a.cooldownUntil - b.cooldownUntil)[0];
    earliest.usageCount += 1;
    return earliest;
  }

  markRateLimited(keyId, customCooldownMs = null) {
    const target = this.keys.find((k) => k.id === keyId);
    if (target) {
      target.errorCount += 1;
      target.cooldownUntil = Date.now() + (customCooldownMs || this.cooldownMs);
      console.warn(`[XERIF-AI KeyPool:${this.name}] ⚠️ تم عزل ${keyId} مؤقتاً بسبب ضغط الطلبات.`);
    }
  }
}
```

---

## `backend\src\utils\selfHealingParser.js`

```javascript
export class SelfHealingParser {
  static stripThinkingBlocks(rawText) {
    if (!rawText || typeof rawText !== 'string') return '';
    return rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  }

  static parseJSON(rawText, requiredKeys = []) {
    const cleaned = this.stripThinkingBlocks(rawText);
    if (!cleaned) {
      throw new Error('Empty response received from model.');
    }

    let withoutFences = cleaned;
    const fencedMatch = cleaned.match(/```[a-zA-Z0-9_-]*\s*([\s\S]*?)\s*```/);
    if (fencedMatch && fencedMatch[1]) {
      withoutFences = fencedMatch[1].trim();
    }

    let candidate = withoutFences;
    const objectStart = withoutFences.indexOf('{');
    const arrayStart = withoutFences.indexOf('[');
    let startIdx = -1;
    let openChar = '{';
    let closeChar = '}';

    if (objectStart !== -1 && (arrayStart === -1 || objectStart < arrayStart)) {
      startIdx = objectStart;
    } else if (arrayStart !== -1) {
      startIdx = arrayStart;
      openChar = '[';
      closeChar = ']';
    }

    if (startIdx !== -1) {
      let depth = 0;
      let inString = false;
      let escapeNext = false;

      for (let i = startIdx; i < withoutFences.length; i++) {
        const ch = withoutFences[i];
        if (escapeNext) {
          escapeNext = false;
          continue;
        }
        if (ch === '\\') {
          escapeNext = true;
          continue;
        }
        if (ch === '"') {
          inString = !inString;
          continue;
        }
        if (!inString) {
          if (ch === openChar) depth++;
          else if (ch === closeChar) {
            depth--;
            if (depth === 0) {
              candidate = withoutFences.slice(startIdx, i + 1);
              break;
            }
          }
        }
      }
    }

    // إصلاح أخطاء شائعة في JSON النماذج مثل "key",":", "" أو الفواصل الزائدة
    let healedJsonString = candidate
      .replace(/"\s*,\s*":"\s*,\s*/g, '": ')
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/[\u0000-\u0019]+/g, ' ');

    // إغلاق الأقواس المفتوحة إذا انقطع رد النموذج في النهاية
    const openBraces = (healedJsonString.match(/\{/g) || []).length;
    const closeBraces = (healedJsonString.match(/\}/g) || []).length;
    if (openBraces > closeBraces) {
      healedJsonString += '}'.repeat(openBraces - closeBraces);
    }
    const openBrackets = (healedJsonString.match(/\[/g) || []).length;
    const closeBrackets = (healedJsonString.match(/\]/g) || []).length;
    if (openBrackets > closeBrackets) {
      healedJsonString += ']'.repeat(openBrackets - closeBrackets);
    }

    let parsed = JSON.parse(healedJsonString);

    // فك التغليف التلقائي إذا أعاد النموذج مصفوفة تحتوي على كائن قرار واحد
    if (Array.isArray(parsed) && parsed.length === 1 && typeof parsed[0] === 'object' && parsed[0] !== null) {
      parsed = parsed[0];
    }

    if (requiredKeys.length > 0 && typeof parsed === 'object' && parsed !== null) {
      const missing = requiredKeys.filter((key) => !(key in parsed));
      if (missing.length > 0) {
        throw new Error(`JSON missing required keys: ${missing.join(', ')}`);
      }
    }

    return parsed;
  }

  /**
   * استخراج نص مقروء نظيف ومنع تسرب JSON خام إلى واجهة المستخدم عند تعثر التحليل
   */
  static extractReadableFallback(rawText) {
    const cleaned = this.stripThinkingBlocks(rawText);
    const finalMatch = cleaned.match(/"finalResponse"\s*:\s*"([\s\S]*?)(?:"\s*\}|"$)/);
    if (finalMatch && finalMatch[1]?.trim()) {
      return finalMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\').trim();
    }
    if (cleaned.trim().startsWith('{') || cleaned.trim().startsWith('[')) {
      return '⚠️ تعذر تحليل استجابة النموذج المهيكلة لهذه الخطوة. يرجى إعادة المحاولة أو التبديل إلى الوضع السحابي.';
    }
    return cleaned;
  }

  static extractCodeBlocks(rawText) {
    const cleaned = this.stripThinkingBlocks(rawText);
    const blocks = [];
    const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let match;

    while ((match = regex.exec(cleaned)) !== null) {
      blocks.push({
        language: match[1] || 'plaintext',
        code: match[2].trim(),
      });
    }

    return blocks;
  }
}
```

---

## `frontend\package.json`

```json
{
  "name": "xerif-ai-agent-frontend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev -p 3000",
    "build": "next build",
    "start": "next start -p 3000"
  },
  "dependencies": {
    "lucide-react": "^0.469.0",
    "next": "^15.1.6",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.17"
  }
}
```

---

## `frontend\tailwind.config.js`

```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#07090e',
          900: '#0d111a',
          850: '#131926',
          800: '#1a2234',
          700: '#26324b',
        },
      },
    },
  },
  plugins: [],
};
```

---

## `frontend\src\app\globals.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  color-scheme: dark;
}

body {
  background-color: #07090e;
  color: #e2e8f0;
  font-family: system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif;
}

/* شريط تمرير أنيق */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
::-webkit-scrollbar-track {
  background: #0d111a;
}
::-webkit-scrollbar-thumb {
  background: #26324b;
  border-radius: 9999px;
}
::-webkit-scrollbar-thumb:hover {
  background: #3b82f6;
}
```

---

## `frontend\src\app\layout.js`

```javascript
import './globals.css';

export const metadata = {
  title: 'XERIF-AI AGENT | مركز القيادة الذكي',
  description: 'Autonomous Multi-Tier Hybrid AI Workstation powered by RTX 2060 & Cloud Intelligence',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className="dark">
      <body className="min-h-screen bg-obsidian-950 text-slate-100 antialiased selection:bg-blue-500/30 selection:text-blue-200">
        {children}
      </body>
    </html>
  );
}
```

---

## `frontend\src\app\page.js`

```javascript
'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Square,
  Mic,
  Paperclip,
  Volume2,
  VolumeX,
  Code2,
  Cpu,
  Cloud,
  Sparkles,
  ShieldCheck,
  Link2,
  X,
  Loader2,
  PanelRightOpen,
  FolderGit2,
  Download,
  Copy,
  Check,
  Pencil,
  RotateCcw,
  ThumbsUp,
  ThumbsDown,
  FileDown,
  Wand2,
  AudioLines,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import ExecutionTimeline from '../components/ExecutionTimeline';
import ArtifactsPanel from '../components/ArtifactsPanel';
import VoiceModal from '../components/VoiceModal';
import SystemDrawer from '../components/SystemDrawer';
import SettingsModal from '../components/SettingsModal';
import {
  API_BASE,
  fetchSystemHealth,
  switchRouterMode,
  fetchConversations,
  fetchConversationById,
  updateConversationMeta,
  deleteConversationById,
  exportConversationFile,
  truncateConversation,
  stopAgentExecution,
  enhanceUserPrompt,
  streamAgentChat,
  approveAgentAction,
  synthesizeSpeech,
  importSharedChatUrl,
  saveMemoryFact,
} from '../lib/api';

function extractArtifactsFromMessage(msg) {
  if (!msg) return [];
  const artifacts = [];

  // 1. استخراج الملفات التي كتبها الوكيل عبر أداة fs_manager
  if (Array.isArray(msg.executionSteps)) {
    for (const step of msg.executionSteps) {
      if (
        step.toolName === 'fs_manager' &&
        (step.toolInput?.operation === 'write_file' || step.toolInput?.operation === 'patch_file') &&
        step.toolInput?.content
      ) {
        const filePath = step.toolOutput?.path || step.toolInput?.targetPath || 'artifact.txt';
        const fileName = filePath.split(/[\\/]/).pop();
        const ext = (fileName.split('.').pop() || 'plaintext').toLowerCase();
        artifacts.push({
          title: fileName,
          filePath,
          language: ext,
          code: step.toolInput.content,
        });
      }
    }
  }

  // 2. استخراج أي مقاطع برمجية داخل النص النهائي إن لم تُستخرج من الأداة
  if (artifacts.length === 0 && msg.content) {
    const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let match;
    let idx = 1;
    while ((match = regex.exec(msg.content)) !== null) {
      const lang = match[1] || 'plaintext';
      artifacts.push({
        title: `snippet_${idx++}.${lang}`,
        language: lang,
        code: match[2].trim(),
      });
    }
  }

  return artifacts;
}

const STARTER_CARDS = [
  {
    title: 'تحليل معماري عميق',
    desc: 'افحص بنية مشروعي الحالي في src/ وقارنها بأفضل الممارسات الهندسية.',
    prompt: 'افحص بنية مشروعي الحالي XERIF-AI AGENT في مجلد src/ وقدّم تحليلاً معمارياً مفصلاً لأبرز نقاط القوة والفرص التحسينية.',
  },
  {
    title: 'بناء ميزة متعددة الملفات',
    desc: 'أنشئ وحدة برمجية متكاملة واختبرها ذاتياً في الطرفية.',
    prompt: 'أنشئ سكريبت Node.js متكامل للتحقق من سلامة جميع ملفات JSON في المشروع واختبر تشغيله في الطرفية.',
  },
  {
    title: 'البحث في الذاكرة الدلالية',
    desc: 'استرجع الخلاصات من المحادثات المستوردة والملفات المفهرسة.',
    prompt: 'ابحث في ذاكرتك الدلالية عن المحادثات المستوردة والقرارات المعمارية السابقة ولخّصها في نقاط واضحة.',
  },
  {
    title: 'أتمتة مهمة مجدولة',
    desc: 'أنشئ مهمة استباقية تعمل تلقائياً في الخلفية بجدول Cron.',
    prompt: 'أنشئ مهمة مجدولة يومية عند الساعة التاسعة صباحاً تقوم بفحص حالة النظام وتحديث فهرس الكود.',
  },
];

export default function XerifCommandCenter() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sessionId, setSessionId] = useState('xerif-main-session');
  const [sessionTitle, setSessionTitle] = useState('مركز القيادة الذكي');
  const [workspacePath, setWorkspacePath] = useState('E:\\XERIF-AI AGENT\\workspace');
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [routerMode, setRouterMode] = useState('auto');
  const [autoApprove, setAutoApprove] = useState(false);
  const [health, setHealth] = useState(null);

  const [isRunning, setIsRunning] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const [liveEvents, setLiveEvents] = useState([]);
  const [pendingApproval, setPendingApproval] = useState(null);

  const [attachedImages, setAttachedImages] = useState([]);
  const [attachedTextFiles, setAttachedTextFiles] = useState([]);
  const [artifacts, setArtifacts] = useState([]);
  const [modifiedFiles, setModifiedFiles] = useState([]);
  const [showArtifacts, setShowArtifacts] = useState(false);

  const [editingMsgIdx, setEditingMsgIdx] = useState(null);
  const [editingMsgText, setEditingMsgText] = useState('');
  const [copiedMsgIdx, setCopiedMsgIdx] = useState(null);
  const [speakingIdx, setSpeakingIdx] = useState(null);

  const [voiceOpen, setVoiceOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [sharedUrlInput, setSharedUrlInput] = useState('');
  const [importingUrl, setImportingUrl] = useState(false);
  const [importError, setImportError] = useState('');

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const abortControllerRef = useRef(null);
  const activeAudioRef = useRef(null);
  const recognitionRef = useRef(null);

  const refreshHealthAndSessions = async () => {
    try {
      const [h, c] = await Promise.all([fetchSystemHealth(), fetchConversations()]);
      setHealth(h);
      if (h?.router?.activeMode) setRouterMode(h.router.activeMode);
      if (c?.conversations) {
        setConversations(c.conversations);
        const currentMeta = c.conversations.find((item) => item.sessionId === sessionId);
        if (currentMeta?.title) setSessionTitle(currentMeta.title);
      }
    } catch {
      // الخادم غير متصل حالياً
    }
  };

  useEffect(() => {
    refreshHealthAndSessions();
    loadSession('xerif-main-session');
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, liveEvents]);

  const loadSession = async (id) => {
    setSessionId(id);
    setPendingApproval(null);
    setEditingMsgIdx(null);
    try {
      const res = await fetchConversationById(id);
      const conv = res?.conversation || {};
      const loadedMsgs = conv.messages || [];
      setSessionTitle(conv.title || 'محادثة جديدة');
      if (conv.activeWorkspace) setWorkspacePath(conv.activeWorkspace);
      setMessages(loadedMsgs);

      // استرجاع جميع الملفات المعدّلة وآخر الأكواد المكتوبة في الجلسة
      const sessionModified = new Set();
      let latestArtifacts = [];
      for (const m of loadedMsgs) {
        if (m.role === 'assistant') {
          const extracted = extractArtifactsFromMessage(m);
          if (extracted.length > 0) {
            latestArtifacts = extracted;
            extracted.forEach((art) => {
              if (art.filePath) sessionModified.add(art.filePath);
            });
          }
        }
      }
      setArtifacts(latestArtifacts);
      setModifiedFiles(Array.from(sessionModified));
    } catch {
      setMessages([]);
      setArtifacts([]);
      setModifiedFiles([]);
    }
  };

  const handleNewChat = () => {
    const newId = `session-${Date.now()}`;
    setSessionId(newId);
    setSessionTitle('جلسة عمل جديدة');
    setMessages([]);
    setLiveEvents([]);
    setPendingApproval(null);
    setArtifacts([]);
    setModifiedFiles([]);
    setShowArtifacts(false);
  };

  const handleChangeWorkspace = async () => {
    const nextPath = window.prompt('أدخل مسار مجلد العمل الجديد:', workspacePath);
    if (nextPath && nextPath.trim()) {
      setWorkspacePath(nextPath.trim());
      await updateConversationMeta(sessionId, { activeWorkspace: nextPath.trim() });
    }
  };

  const handlePinSession = async (targetId, isPinned) => {
    await updateConversationMeta(targetId, { isPinned });
    await refreshHealthAndSessions();
  };

  const handleRenameSession = async (targetId, title) => {
    await updateConversationMeta(targetId, { title });
    if (targetId === sessionId) setSessionTitle(title);
    await refreshHealthAndSessions();
  };

  const handleDeleteSession = async (targetId) => {
    await deleteConversationById(targetId);
    if (targetId === sessionId) handleNewChat();
    await refreshHealthAndSessions();
  };

  const handleExportSession = async (targetId, format = 'md') => {
    const res = await exportConversationFile(targetId, format);
    if (res?.success && res?.content) {
      const blob = new Blob([res.content], { type: res.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.filename;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    if (!sharedUrlInput.trim() || importingUrl) return;

    setImportingUrl(true);
    setImportError('');
    try {
      const res = await importSharedChatUrl(sharedUrlInput.trim());
      if (!res.success || !res.importedSessionId) {
        throw new Error(res.error || 'فشل استيراد المحادثة من الرابط.');
      }
      setImportModalOpen(false);
      setSharedUrlInput('');
      await refreshHealthAndSessions();
      await loadSession(res.importedSessionId);
    } catch (err) {
      setImportError(err.message);
    } finally {
      setImportingUrl(false);
    }
  };

  const handleModeChange = async (newMode) => {
    setRouterMode(newMode);
    await switchRouterMode(newMode);
    await refreshHealthAndSessions();
  };

  const processFiles = (files) => {
    files.forEach((file) => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result);
          const base64 = result.split(',')[1];
          setAttachedImages((prev) => [
            ...prev,
            { name: file.name || 'pasted-image.png', mimeType: file.type || 'image/png', base64, previewUrl: result },
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          setAttachedTextFiles((prev) => [
            ...prev,
            { name: file.name, content: String(reader.result).slice(0, 12000) },
          ]);
        };
        reader.readAsText(file);
      }
    });
  };

  const handleFileSelect = (e) => {
    processFiles(Array.from(e.target.files || []));
    e.target.value = '';
  };

  const handlePaste = (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const files = items
      .filter((item) => item.kind === 'file')
      .map((item) => item.getAsFile())
      .filter(Boolean);
    if (files.length > 0) {
      e.preventDefault();
      processFiles(files);
    }
  };

  const handleEnhancePrompt = async () => {
    if (!input.trim() || isEnhancing) return;
    setIsEnhancing(true);
    try {
      const res = await enhanceUserPrompt(input, sessionId);
      if (res?.success && res?.enhancedPrompt) {
        setInput(res.enhancedPrompt);
      }
    } finally {
      setIsEnhancing(false);
    }
  };

  const toggleLiveDictation = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceOpen(true);
      return;
    }

    if (isDictating && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsDictating(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = /[\u0600-\u06FF]/.test(input) || !input ? 'ar-SA' : 'en-US';
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onend = () => setIsDictating(false);
    recognition.onerror = () => setIsDictating(false);
    recognitionRef.current = recognition;
    setIsDictating(true);
    recognition.start();
  };

  const executePromptStream = async (promptText, imgs = []) => {
    setIsRunning(true);
    setLiveEvents([]);
    setPendingApproval(null);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await streamAgentChat(
        {
          sessionId,
          message: promptText,
          taskType: imgs.length > 0 ? 'vision' : 'reasoning',
          modeOverride: routerMode,
          autoApproveDestructive: autoApprove,
          images: imgs,
        },
        (evt) => {
          if (evt.type === 'done') {
            setIsRunning(false);
            setLiveEvents([]);
            const assistantMsg = {
              role: 'assistant',
              content: evt.response,
              executionSteps: evt.executionSteps || [],
              meta: evt.meta,
            };
            setMessages((prev) => [...prev, assistantMsg]);

            if (Array.isArray(evt.modifiedFiles) && evt.modifiedFiles.length > 0) {
              setModifiedFiles((prev) => Array.from(new Set([...prev, ...evt.modifiedFiles])));
            }

            const extracted = extractArtifactsFromMessage(assistantMsg);
            if (extracted.length > 0) {
              setArtifacts(extracted);
              setShowArtifacts(true);
            }
            refreshHealthAndSessions();
          } else if (evt.type === 'approval_required') {
            setIsRunning(false);
            setPendingApproval(evt);
          } else if (evt.type === 'error') {
            setIsRunning(false);
            setMessages((prev) => [
              ...prev,
              { role: 'assistant', content: `⚠️ حدث خطأ أثناء التنفيذ: ${evt.error}` },
            ]);
          } else {
            setLiveEvents((prev) => [...prev.slice(-8), evt]);
          }
        },
        controller.signal
      );
    } catch (err) {
      setIsRunning(false);
      if (err.name !== 'AbortError') {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: `⚠️ تعذر الاتصال بالخادم: ${err.message}` },
        ]);
      }
    }
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if ((!input.trim() && attachedImages.length === 0 && attachedTextFiles.length === 0) || isRunning) return;

    const filesPrefix = attachedTextFiles
      .map((f) => `[مرفق ملف: ${f.name}]\n\`\`\`\n${f.content}\n\`\`\``)
      .join('\n\n');

    const userText = [filesPrefix, input.trim() || 'حلل المرفقات بدقة.'].filter(Boolean).join('\n\n');
    const currentImages = attachedImages.map(({ base64, mimeType }) => ({ base64, mimeType }));
    const previewUrls = attachedImages.map((img) => img.previewUrl);

    setMessages((prev) => [...prev, { role: 'user', content: userText, images: previewUrls }]);
    setInput('');
    setAttachedImages([]);
    setAttachedTextFiles([]);

    await executePromptStream(userText, currentImages);
  };

  const handleStopGeneration = async () => {
    abortControllerRef.current?.abort();
    await stopAgentExecution(sessionId);
    setIsRunning(false);
    setLiveEvents([]);
  };

  const handleEditResend = async (msgIdx) => {
    if (!editingMsgText.trim() || isRunning) return;
    const updatedPrompt = editingMsgText.trim();
    setEditingMsgIdx(null);
    await truncateConversation(sessionId, msgIdx);
    setMessages((prev) => [...prev.slice(0, msgIdx), { role: 'user', content: updatedPrompt }]);
    await executePromptStream(updatedPrompt, []);
  };

  const handleRegenerateResponse = async (assistantIdx, extraCritique = '') => {
    if (isRunning) return;
    const prevUserIdx = assistantIdx - 1;
    const prevUserMsg = messages[prevUserIdx];
    if (!prevUserMsg || prevUserMsg.role !== 'user') return;

    const promptToRun = extraCritique
      ? `${prevUserMsg.content}\n\n[ملاحظة تحسين على الإجابة السابقة]: ${extraCritique}`
      : prevUserMsg.content;

    await truncateConversation(sessionId, prevUserIdx);
    setMessages((prev) => [...prev.slice(0, prevUserIdx), { role: 'user', content: promptToRun }]);
    await executePromptStream(promptToRun, []);
  };

  const handleApprovalDecision = async (approvalId, approved) => {
    setPendingApproval(null);
    setIsRunning(true);
    try {
      const res = await approveAgentAction(approvalId, approved);
      setIsRunning(false);
      const assistantMsg = {
        role: 'assistant',
        content: res.response,
        executionSteps: res.executionSteps || [],
        meta: res.meta,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      const extracted = extractArtifactsFromMessage(assistantMsg);
      if (extracted.length > 0) {
        setArtifacts(extracted);
        setShowArtifacts(true);
      }
      refreshHealthAndSessions();
    } catch (err) {
      setIsRunning(false);
      setMessages((prev) => [...prev, { role: 'assistant', content: `⚠️ خطأ: ${err.message}` }]);
    }
  };

  const handleCopyText = async (text, idx) => {
    await navigator.clipboard.writeText(text);
    setCopiedMsgIdx(idx);
    setTimeout(() => setCopiedMsgIdx(null), 1800);
  };

  const handleSpeakToggle = async (text, idx) => {
    if (speakingIdx === idx) {
      activeAudioRef.current?.pause();
      window.speechSynthesis?.cancel();
      setSpeakingIdx(null);
      return;
    }

    setSpeakingIdx(idx);
    try {
      const res = await synthesizeSpeech(text);
      if (res?.audioUrl) {
        const audio = new Audio(`${API_BASE}${res.audioUrl}`);
        activeAudioRef.current = audio;
        audio.onended = () => setSpeakingIdx(null);
        audio.play();
        return;
      }
    } catch {
      // الاعتماد على نطق المتصفح كبديل فوري
    }

    if ('speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(text.replace(/```[\s\S]*?```/g, ''));
      utter.lang = /[\u0600-\u06FF]/.test(text) ? 'ar-SA' : 'en-US';
      utter.onend = () => setSpeakingIdx(null);
      window.speechSynthesis.speak(utter);
    } else {
      setSpeakingIdx(null);
    }
  };

  const handleDownloadSingleMarkdown = (text, idx) => {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xerif_response_${idx + 1}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-obsidian-950">
      {/* 1. الشريط الجانبي القابل للطي */}
      <Sidebar
        isOpen={sidebarOpen}
        onToggleCollapse={() => setSidebarOpen(false)}
        conversations={conversations}
        activeSessionId={sessionId}
        onSelectSession={loadSession}
        onNewChat={handleNewChat}
        onImportSharedChat={() => {
          setImportError('');
          setImportModalOpen(true);
        }}
        onPinSession={handlePinSession}
        onRenameSession={handleRenameSession}
        onExportSession={handleExportSession}
        onDeleteSession={handleDeleteSession}
        health={health}
        onOpenSystemDrawer={(t) => setDrawerTab(t)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* 2. منطقة العمل الرئيسية */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* الشريط العلوي المتكامل */}
        <header className="h-16 px-4 border-b border-obsidian-700/70 bg-obsidian-900/75 backdrop-blur flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700 text-slate-300"
                title="فتح القائمة الجانبية"
              >
                <PanelRightOpen className="w-4 h-4" />
              </button>
            )}

            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate max-w-[220px]">{sessionTitle}</div>
              <button
                onClick={handleChangeWorkspace}
                dir="ltr"
                className="text-[11px] font-mono text-slate-400 hover:text-cyan-300 flex items-center gap-1 truncate max-w-[220px]"
                title="تغيير مسار مجلد العمل"
              >
                <FolderGit2 className="w-3 h-3 shrink-0" />
                <span className="truncate">{workspacePath}</span>
              </button>
            </div>
          </div>

          {/* أزرار التوجيه الثلاثة */}
          <div className="flex items-center gap-1 bg-obsidian-950 p-1 rounded-xl border border-obsidian-700/70">
            <button
              onClick={() => handleModeChange('auto')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                routerMode === 'auto' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> هجين ذكي (Auto)
            </button>
            <button
              onClick={() => handleModeChange('local')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                routerMode === 'local' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" /> محلي RTX 2060
            </button>
            <button
              onClick={() => handleModeChange('cloud')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                routerMode === 'cloud' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" /> سحابي فائق
            </button>
          </div>

          {/* أزرار الأمان والتصدير واستوديو الأكواد */}
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer bg-obsidian-850 px-3 py-1.5 rounded-xl border border-obsidian-700/60">
              <input
                type="checkbox"
                checked={autoApprove}
                onChange={(e) => setAutoApprove(e.target.checked)}
                className="accent-emerald-500"
              />
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="hidden xl:inline">تنفيذ تلقائي للأوامر</span>
            </label>

            <button
              onClick={() => handleExportSession(sessionId, 'md')}
              className="px-3 py-1.5 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 flex items-center gap-1.5 transition"
              title="تصدير الجلسة"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden md:inline">تصدير الجلسة</span>
            </button>

            <button
              onClick={() => setShowArtifacts(!showArtifacts)}
              className="px-3 py-1.5 rounded-xl bg-cyan-600/20 text-cyan-300 border border-cyan-500/40 text-xs font-semibold flex items-center gap-1.5 hover:bg-cyan-600/30 transition"
            >
              <Code2 className="w-4 h-4" />
              <span>استوديو الأكواد ({artifacts.length})</span>
            </button>
          </div>
        </header>

        {/* ساحة المحادثة */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {messages.length === 0 && !isRunning && (
            <div className="max-w-3xl mx-auto py-10 space-y-8">
              <div className="text-center space-y-3">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-xl shadow-blue-600/20">
                  <Sparkles className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-white">أهلاً بك في XERIF-AI AGENT</h2>
                <p className="text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
                  وكيلك الهندسي المستقل. ابدأ بأحد المسارات السريعة أدناه أو اكتب أمرك مباشرة:
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {STARTER_CARDS.map((card, i) => (
                  <button
                    key={i}
                    onClick={() => setInput(card.prompt)}
                    className="p-4 rounded-2xl bg-obsidian-900/90 hover:bg-obsidian-850 border border-obsidian-700/80 hover:border-blue-500/50 text-right transition space-y-1.5"
                  >
                    <div className="text-sm font-bold text-cyan-300">{card.title}</div>
                    <div className="text-xs text-slate-400 leading-relaxed">{card.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, index) => {
            const msgBlocks = msg.role === 'assistant' ? extractArtifactsFromMessage(msg) : [];

            return (
              <div
                key={index}
                className={`group max-w-4xl mx-auto flex flex-col ${
                  msg.role === 'user' ? 'items-start' : 'items-end'
                }`}
              >
                <div
                  className={`w-full rounded-2xl p-4 ${
                    msg.role === 'user'
                      ? 'bg-obsidian-850 border border-obsidian-700/80 text-slate-100'
                      : 'bg-obsidian-900 border border-blue-500/20 text-slate-100 shadow-lg'
                  }`}
                >
                  {/* شريط المعلومات العلوي */}
                  <div className="flex items-center justify-between mb-2.5 gap-2">
                    <span className="text-xs font-bold text-cyan-400">
                      {msg.role === 'user' ? 'أنت' : 'XERIF-AI AGENT'}
                    </span>

                    {msg.role === 'user' ? (
                      <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition">
                        <button
                          onClick={() => handleCopyText(msg.content, index)}
                          className="px-2 py-1 rounded-lg hover:bg-obsidian-800 text-[11px] text-slate-300 flex items-center gap-1"
                        >
                          {copiedMsgIdx === index ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>نسخ</span>
                        </button>
                        <button
                          onClick={() => {
                            setEditingMsgIdx(index);
                            setEditingMsgText(msg.content);
                          }}
                          className="px-2 py-1 rounded-lg hover:bg-obsidian-800 text-[11px] text-slate-300 flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5 text-blue-400" />
                          <span>تعديل وإعادة إرسال</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        {msg.meta?.model && (
                          <span
                            dir="ltr"
                            className="text-[11px] font-mono px-2 py-0.5 rounded bg-obsidian-950 text-slate-400 border border-obsidian-800"
                          >
                            {msg.meta.model}
                          </span>
                        )}
                        {msg.meta?.durationMs > 0 && (
                          <span dir="ltr" className="text-[11px] font-mono text-slate-500">
                            {(msg.meta.durationMs / 1000).toFixed(1)}s
                          </span>
                        )}
                        {msgBlocks.length > 0 && (
                          <button
                            onClick={() => {
                              setArtifacts(msgBlocks);
                              setShowArtifacts(true);
                            }}
                            className="px-2 py-0.5 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[11px] flex items-center gap-1"
                          >
                            <Code2 className="w-3 h-3" />
                            <span>فتح في استوديو الأكواد ({msgBlocks.length})</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* الصور المرفقة في رسالة المستخدم */}
                  {Array.isArray(msg.images) && msg.images.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2.5">
                      {msg.images.map((src, i) => (
                        <img key={i} src={src} alt="attachment" className="w-24 h-24 object-cover rounded-xl border border-obsidian-700" />
                      ))}
                    </div>
                  )}

                  {/* سجل التنفيذ المستقل */}
                  {msg.executionSteps && msg.executionSteps.length > 0 && (
                    <ExecutionTimeline steps={msg.executionSteps} />
                  )}

                  {/* محتوى الرسالة أو محرر التعديل */}
                  {editingMsgIdx === index ? (
                    <div className="space-y-2">
                      <textarea
                        rows={3}
                        value={editingMsgText}
                        onChange={(e) => setEditingMsgText(e.target.value)}
                        className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-blue-500 text-sm text-slate-100 focus:outline-none"
                      />
                      <div className="flex items-center justify-end gap-2 text-xs">
                        <button
                          onClick={() => setEditingMsgIdx(null)}
                          className="px-3 py-1.5 rounded-lg bg-obsidian-800 text-slate-300"
                        >
                          إلغاء
                        </button>
                        <button
                          onClick={() => handleEditResend(index)}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold"
                        >
                          حفظ وإعادة إرسال
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</div>
                  )}

                  {/* شريط أدوات Gemini السفلي على كل رد للوكيل */}
                  {msg.role === 'assistant' && (
                    <div className="mt-3 pt-2.5 border-t border-obsidian-800/80 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                      <button
                        onClick={() => handleCopyText(msg.content, index)}
                        className="px-2 py-1 rounded-lg hover:bg-obsidian-850 hover:text-white flex items-center gap-1 transition"
                      >
                        {copiedMsgIdx === index ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>نسخ الرد</span>
                      </button>

                      <button
                        onClick={() => handleSpeakToggle(msg.content, index)}
                        className="px-2 py-1 rounded-lg hover:bg-obsidian-850 hover:text-cyan-300 flex items-center gap-1 transition"
                      >
                        {speakingIdx === index ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
                        <span>{speakingIdx === index ? 'إيقاف الصوت' : 'قراءة صوتية'}</span>
                      </button>

                      <button
                        onClick={() => handleRegenerateResponse(index)}
                        className="px-2 py-1 rounded-lg hover:bg-obsidian-850 hover:text-blue-300 flex items-center gap-1 transition"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>إعادة التوليد</span>
                      </button>

                      <button
                        onClick={() =>
                          saveMemoryFact({
                            key: `positive_feedback_${Date.now()}`,
                            content: `أسلوب إجابة مفضل لدى المستخدم: ${msg.content.slice(0, 220)}`,
                            category: 'preference',
                            importance: 7,
                          })
                        }
                        className="px-2 py-1 rounded-lg hover:bg-obsidian-850 hover:text-emerald-400 flex items-center gap-1 transition"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>مفيد</span>
                      </button>

                      <button
                        onClick={() =>
                          handleRegenerateResponse(index, 'الرد السابق غير دقيق أو ناقص، راجع التفاصيل وقدّم إجابة أدق.')
                        }
                        className="px-2 py-1 rounded-lg hover:bg-obsidian-850 hover:text-amber-400 flex items-center gap-1 transition"
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                        <span>غير دقيق</span>
                      </button>

                      <button
                        onClick={() => handleDownloadSingleMarkdown(msg.content, index)}
                        className="px-2 py-1 rounded-lg hover:bg-obsidian-850 hover:text-slate-200 flex items-center gap-1 transition"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>تحميل كملف Markdown</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {(isRunning || pendingApproval) && (
            <div className="max-w-4xl mx-auto">
              <ExecutionTimeline
                liveEvents={liveEvents}
                pendingApproval={pendingApproval}
                onApproveAction={handleApprovalDecision}
                isRunning={isRunning}
              />
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* شريط الإدخال العائم بمستوى Gemini */}
        <div className="p-4 border-t border-obsidian-700/70 bg-obsidian-900/90">
          <form onSubmit={handleSend} className="max-w-4xl mx-auto space-y-2">
            {(attachedImages.length > 0 || attachedTextFiles.length > 0) && (
              <div className="flex flex-wrap items-center gap-2 pb-1">
                {attachedImages.map((img, i) => (
                  <div key={`img-${i}`} className="relative">
                    <img
                      src={img.previewUrl}
                      alt={img.name}
                      className="w-16 h-16 object-cover rounded-xl border border-cyan-500/50"
                    />
                    <button
                      type="button"
                      onClick={() => setAttachedImages((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white text-xs flex items-center justify-center"
                    >
                      ×
                    </button>
                  </div>
                ))}
                {attachedTextFiles.map((file, i) => (
                  <div
                    key={`file-${i}`}
                    className="px-2.5 py-1.5 rounded-xl bg-obsidian-850 border border-obsidian-700 text-xs text-cyan-300 flex items-center gap-2"
                  >
                    <span dir="ltr" className="font-mono">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachedTextFiles((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-rose-400 hover:text-rose-300"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-end gap-1.5 bg-obsidian-950 border border-obsidian-700 focus-within:border-blue-500 rounded-2xl p-2 transition">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,.js,.jsx,.ts,.tsx,.py,.json,.md,.txt,.css,.html"
                multiple
                onChange={handleFileSelect}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-cyan-400 transition"
                title="إرفاق صورة أو ملف"
              >
                <Paperclip className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={handleEnhancePrompt}
                disabled={!input.trim() || isEnhancing}
                className="p-2.5 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-amber-400 disabled:opacity-40 transition"
                title="تحسين البرومبت"
              >
                {isEnhancing ? <Loader2 className="w-5 h-5 animate-spin text-amber-400" /> : <Wand2 className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={toggleLiveDictation}
                className={`p-2.5 rounded-xl transition ${
                  isDictating
                    ? 'bg-rose-600/20 text-rose-400 animate-pulse'
                    : 'hover:bg-obsidian-850 text-slate-400 hover:text-emerald-400'
                }`}
                title="إدخال صوتي مباشر"
              >
                <Mic className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => setVoiceOpen(true)}
                className="p-2.5 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-purple-400 transition"
                title="جلسة حوار صوتية كاملة (Whisper + EdgeTTS)"
              >
                <AudioLines className="w-5 h-5" />
              </button>

              <textarea
                rows={1}
                dir="auto"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onPaste={handlePaste}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="اكتب أمرك هنا... (Enter للإرسال، Shift+Enter لسطر جديد، Ctrl+V للصق صورة)"
                className="flex-1 bg-transparent border-0 focus:outline-none text-sm text-slate-100 placeholder-slate-500 py-2 px-2 resize-none max-h-40"
              />

              {isRunning ? (
                <button
                  type="button"
                  onClick={handleStopGeneration}
                  className="px-3.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 transition shadow-md shadow-rose-600/20"
                  title="إيقاف التوليد"
                >
                  <Square className="w-4 h-4" />
                  <span>إيقاف التوليد</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim() && attachedImages.length === 0 && attachedTextFiles.length === 0}
                  className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white transition shadow-md shadow-blue-600/20"
                  title="إرسال"
                >
                  <Send className="w-5 h-5" />
                </button>
              )}
            </div>
          </form>
        </div>
      </main>

      {/* 3. لوحة الأكواد القابلة لتغيير الحجم */}
      {showArtifacts && (
        <ArtifactsPanel
          artifacts={artifacts}
          modifiedFiles={modifiedFiles}
          workspacePath={workspacePath}
          onClose={() => setShowArtifacts(false)}
        />
      )}

      {/* نافذة استيراد رابط محادثة */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-obsidian-900 border border-obsidian-700 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
                <Link2 className="w-4 h-4" />
                <span>استيراد محادثة مُشاركة (Gemini / ChatGPT)</span>
              </div>
              <button
                onClick={() => !importingUrl && setImportModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-3 text-xs">
              <p className="text-slate-400 leading-relaxed">
                الصق رابط المشاركة العام وسيستخرج المتصفح الخفي المحادثة ويعطيها عنواناً عربياً ذكياً ويفهرسها في الذاكرة:
              </p>
              <input
                type="url"
                dir="ltr"
                required
                value={sharedUrlInput}
                onChange={(e) => setSharedUrlInput(e.target.value)}
                placeholder="https://share.gemini.google/..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-cyan-500 focus:outline-none text-slate-100 font-mono"
              />

              {importError && (
                <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/40 text-rose-300">
                  ⚠️ {importError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={importingUrl}
                  onClick={() => setImportModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={importingUrl || !sharedUrlInput.trim()}
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-semibold flex items-center gap-2"
                >
                  {importingUrl && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{importingUrl ? 'جاري الاستيراد...' : 'استيراد وفتح الجلسة'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <VoiceModal
        isOpen={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        sessionId={sessionId}
        onVoiceTurnComplete={({ userText, assistantText, executionSteps }) => {
          setMessages((prev) => [
            ...prev,
            { role: 'user', content: `🎤 ${userText}` },
            { role: 'assistant', content: assistantText, executionSteps },
          ]);
        }}
      />

      <SystemDrawer
        activeTab={drawerTab}
        onClose={() => setDrawerTab(null)}
        onRefreshHealth={refreshHealthAndSessions}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={refreshHealthAndSessions}
      />
    </div>
  );
}
```

---

## `frontend\src\components\ArtifactsPanel.jsx`

```javascript
'use client';

import React, { useState } from 'react';
import { Code2, Eye, Copy, Check, Download, X, Save, FolderCheck } from 'lucide-react';
import { writeArtifactToDisk } from '../lib/api';

export default function ArtifactsPanel({
  artifacts = [],
  modifiedFiles = [],
  workspacePath = 'E:\\XERIF-AI AGENT',
  onClose,
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [viewMode, setViewMode] = useState('code'); // 'code' | 'preview' | 'files'
  const [copied, setCopied] = useState(false);
  const [panelWidth, setPanelWidth] = useState(500);
  const [savePath, setSavePath] = useState('');
  const [showSaveBar, setShowSaveBar] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');

  if ((!artifacts || artifacts.length === 0) && modifiedFiles.length === 0) return null;

  const active = artifacts[Math.min(selectedIdx, Math.max(0, artifacts.length - 1))] || {
    language: 'plaintext',
    code: '',
  };
  const isHtml = active.language === 'html' || active.code.trim().startsWith('<!DOCTYPE html');

  const startResize = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = panelWidth;
    const onMove = (moveEvent) => {
      // في واجهة RTL، السحب لليمين أو اليسار يعدّل العرض بسلاسة
      const delta = moveEvent.clientX - startX;
      setPanelWidth(Math.min(820, Math.max(360, startW + delta)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(active.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const extMap = {
      javascript: 'js',
      js: 'js',
      jsx: 'jsx',
      typescript: 'ts',
      python: 'py',
      py: 'py',
      html: 'html',
      css: 'css',
      json: 'json',
      bash: 'sh',
      powershell: 'ps1',
    };
    const ext = extMap[active.language?.toLowerCase()] || 'txt';
    const blob = new Blob([active.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xerif_artifact_${selectedIdx + 1}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToDisk = async (e) => {
    e.preventDefault();
    if (!savePath.trim()) return;
    setSaveStatus('جاري الحفظ...');
    try {
      const res = await writeArtifactToDisk(savePath.trim(), active.code);
      if (res.success) {
        setSaveStatus('✅ تم الحفظ على القرص بنجاح');
        setTimeout(() => {
          setShowSaveBar(false);
          setSaveStatus('');
        }, 1800);
      } else {
        setSaveStatus(`⚠️ ${res.error}`);
      }
    } catch (err) {
      setSaveStatus(`⚠️ ${err.message}`);
    }
  };

  const codeLines = (active.code || '').split('\n');

  return (
    <section
      style={{ width: `${panelWidth}px` }}
      className="relative bg-obsidian-900 border-r border-obsidian-700/70 flex flex-col h-screen shrink-0"
    >
      {/* مقبض تغيير العرض */}
      <div
        onMouseDown={startResize}
        title="اسحب لتغيير عرض لوحة الأكواد"
        className="absolute top-0 right-0 w-1.5 h-full cursor-ew-resize hover:bg-cyan-500/50 transition z-20"
      />

      {/* رأس اللوحة */}
      <div className="p-3.5 border-b border-obsidian-700/70 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Code2 className="w-5 h-5 text-cyan-400" />
          <span className="font-bold text-sm text-white">استوديو الأكواد والمخرجات</span>
        </div>

        <div className="flex items-center gap-2">
          {artifacts.length > 1 && (
            <select
              dir="ltr"
              value={selectedIdx}
              onChange={(e) => {
                setSelectedIdx(Number(e.target.value));
                setViewMode('code');
              }}
              className="bg-obsidian-950 border border-obsidian-700 rounded-lg px-2 py-1 text-xs text-slate-200 font-mono"
            >
              {artifacts.map((art, idx) => (
                <option key={idx} value={idx}>
                  Snippet #{idx + 1} ({art.language || 'code'})
                </option>
              ))}
            </select>
          )}
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400 hover:text-white"
            title="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ألسنة العرض الثلاثة + أزرار الأدوات */}
      <div className="px-3 py-2 bg-obsidian-950 border-b border-obsidian-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setViewMode('code')}
            className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 ${
              viewMode === 'code' ? 'bg-obsidian-800 text-cyan-300 font-semibold' : 'text-slate-400'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" /> الكود المصدري
          </button>
          {isHtml && (
            <button
              onClick={() => setViewMode('preview')}
              className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 ${
                viewMode === 'preview' ? 'bg-obsidian-800 text-emerald-300 font-semibold' : 'text-slate-400'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> معاينة حية
            </button>
          )}
          <button
            onClick={() => setViewMode('files')}
            className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 ${
              viewMode === 'files' ? 'bg-obsidian-800 text-amber-300 font-semibold' : 'text-slate-400'
            }`}
          >
            <FolderCheck className="w-3.5 h-3.5" /> ملفات المشروع المعدّلة ({modifiedFiles.length})
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleCopy}
            className="px-2.5 py-1 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-xs text-slate-300 flex items-center gap-1"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'تم النسخ' : 'نسخ الكود'}</span>
          </button>
          <button
            onClick={handleDownload}
            className="px-2.5 py-1 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-xs text-slate-300 flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تحميل الملف</span>
          </button>
          <button
            onClick={() => {
              setSavePath(`${workspacePath}\\generated_${selectedIdx + 1}.js`);
              setShowSaveBar(!showSaveBar);
            }}
            className="px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-xs text-blue-300 flex items-center gap-1"
          >
            <Save className="w-3.5 h-3.5" />
            <span>حفظ في القرص</span>
          </button>
        </div>
      </div>

      {/* شريط الحفظ المباشر على القرص */}
      {showSaveBar && (
        <form onSubmit={handleSaveToDisk} className="p-2.5 bg-obsidian-900 border-b border-obsidian-800 flex items-center gap-2 text-xs">
          <input
            type="text"
            dir="ltr"
            value={savePath}
            onChange={(e) => setSavePath(e.target.value)}
            className="flex-1 px-2.5 py-1.5 rounded-lg bg-obsidian-950 border border-obsidian-700 text-slate-200 font-mono"
            placeholder="E:\XERIF-AI AGENT\file.js"
          />
          <button type="submit" className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold">
            حفظ
          </button>
          {saveStatus && <span className="text-emerald-300">{saveStatus}</span>}
        </form>
      )}

      {/* محتوى اللوحة */}
      <div className="flex-1 overflow-auto bg-obsidian-950">
        {viewMode === 'preview' && isHtml ? (
          <iframe
            title="Live HTML Preview"
            srcDoc={active.code}
            className="w-full h-full bg-white border-0"
            sandbox="allow-scripts"
          />
        ) : viewMode === 'files' ? (
          <div className="p-4 space-y-2 text-xs">
            {modifiedFiles.length === 0 ? (
              <div className="text-slate-500 text-center py-10">لم يتم تعديل أي ملفات على القرص في هذه الجلسة بعد</div>
            ) : (
              modifiedFiles.map((filePath, i) => (
                <div
                  key={i}
                  dir="ltr"
                  className="p-3 rounded-xl bg-obsidian-900 border border-obsidian-800 font-mono text-emerald-300 flex items-center gap-2"
                >
                  <FolderCheck className="w-4 h-4 shrink-0" />
                  <span className="truncate">{filePath}</span>
                </div>
              ))
            )}
          </div>
        ) : (
          <div dir="ltr" className="p-4 text-xs font-mono text-slate-200 leading-relaxed overflow-x-auto">
            {codeLines.map((line, i) => (
              <div key={i} className="table-row hover:bg-obsidian-900/60">
                <span className="table-cell pr-4 text-right select-none text-slate-600 w-10">
                  {i + 1}
                </span>
                <span className="table-cell whitespace-pre">{line}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
```

---

## `frontend\src\components\ExecutionTimeline.jsx`

```javascript
'use client';

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Terminal,
  CheckCircle2,
  XCircle,
  Loader2,
  ShieldAlert,
  BrainCircuit,
} from 'lucide-react';

export default function ExecutionTimeline({
  steps = [],
  liveEvents = [],
  pendingApproval = null,
  onApproveAction,
  isRunning = false,
}) {
  const [expanded, setExpanded] = useState(true);

  if (steps.length === 0 && liveEvents.length === 0 && !pendingApproval && !isRunning) {
    return null;
  }

  return (
    <div className="my-2 rounded-xl bg-obsidian-950/90 border border-obsidian-700/80 overflow-hidden text-xs">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full px-3.5 py-2 bg-obsidian-900/90 flex items-center justify-between text-slate-300 hover:text-white transition"
      >
        <div className="flex items-center gap-2">
          {isRunning ? (
            <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
          ) : (
            <BrainCircuit className="w-4 h-4 text-cyan-400" />
          )}
          <span className="font-semibold">
            {isRunning
              ? 'الوكيل يفكر وينفذ الخطوات الآن...'
              : `سجل التنفيذ المستقل (${steps.length} خطوات)`}
          </span>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {expanded && (
        <div className="p-3 space-y-2.5">
          {/* عرض الأحداث الحية أثناء التنفيذ */}
          {isRunning && liveEvents.length > 0 && (
            <div className="space-y-1.5 border-r-2 border-cyan-500/50 pr-3">
              {liveEvents.map((ev, i) => (
                <div key={i} className="text-slate-300 flex items-start gap-2">
                  <span className="text-cyan-400 font-mono">[{ev.type}]</span>
                  <span>
                    {ev.message || ev.thought || (ev.toolName ? `تشغيل الأداة: ${ev.toolName}` : '')}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* عرض الخطوات المكتملة */}
          {steps.map((step, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-lg bg-obsidian-900 border border-obsidian-800 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-slate-200">
                  {step.status === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : step.status === 'error' ? (
                    <XCircle className="w-4 h-4 text-rose-400" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                  )}
                  <span className="font-mono text-cyan-300">{step.toolName}</span>
                </div>
                {step.durationMs > 0 && (
                  <span className="text-[11px] text-slate-500 font-mono" dir="ltr">
                    {step.durationMs}ms
                  </span>
                )}
              </div>

              {step.thought && <p className="text-slate-400 leading-relaxed">{step.thought}</p>}

              {step.toolInput && (
                <pre
                  dir="ltr"
                  className="p-2 rounded bg-obsidian-950 text-[11px] text-slate-300 overflow-x-auto font-mono"
                >
                  {JSON.stringify(step.toolInput, null, 2)}
                </pre>
              )}
            </div>
          ))}

          {/* بطاقة طلب الموافقة البشرية للأدوات الخطرة (Human-in-the-Loop) */}
          {pendingApproval && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-300 font-bold">
                <ShieldAlert className="w-4 h-4" />
                <span>تأكيد أمني مطلوب قبل تنفيذ: {pendingApproval.toolName}</span>
              </div>
              <pre
                dir="ltr"
                className="p-2 rounded bg-obsidian-950 text-[11px] text-amber-200 overflow-x-auto font-mono"
              >
                {JSON.stringify(pendingApproval.arguments || pendingApproval.toolArgs, null, 2)}
              </pre>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onApproveAction(pendingApproval.approvalId, true)}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition"
                >
                  موافقة وتنفيذ الآن
                </button>
                <button
                  onClick={() => onApproveAction(pendingApproval.approvalId, false)}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-600 text-white font-semibold transition"
                >
                  رفض وإلغاء
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
```

---

## `frontend\src\components\SettingsModal.jsx`

```javascript
'use client';

import React, { useState, useEffect } from 'react';
import { X, KeyRound, Save, Loader2, CheckCircle2 } from 'lucide-react';
import { fetchAgentSettings, saveAgentSettings } from '../lib/api';

export default function SettingsModal({ isOpen, onClose, onSaved }) {
  const [current, setCurrent] = useState(null);
  const [geminiInput, setGeminiInput] = useState('');
  const [groqInput, setGroqInput] = useState('');
  const [openRouterInput, setOpenRouterInput] = useState('');
  const [ollamaModel, setOllamaModel] = useState('qwen2.5-coder:7b');
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    fetchAgentSettings().then((res) => {
      if (res.success && res.settings) {
        setCurrent(res.settings);
        setOllamaModel(res.settings.ollamaCoderModel || 'qwen2.5-coder:7b');
      }
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const parseKeyLines = (raw) =>
    raw
      .split(/[\r\n,]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 15);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    try {
      const payload = {
        ollamaCoderModel: ollamaModel,
        ...(geminiInput.trim() ? { geminiKeys: parseKeyLines(geminiInput) } : {}),
        ...(groqInput.trim() ? { groqKeys: parseKeyLines(groqInput) } : {}),
        ...(openRouterInput.trim() ? { openRouterKeys: parseKeyLines(openRouterInput) } : {}),
      };
      const res = await saveAgentSettings(payload);
      if (res.success) {
        setCurrent(res.settings);
        setGeminiInput('');
        setGroqInput('');
        setOpenRouterInput('');
        setSavedBanner(true);
        if (onSaved) onSaved();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-obsidian-900 border border-obsidian-700 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-obsidian-800 pb-3">
          <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
            <KeyRound className="w-4 h-4" />
            <span>خزنة الإعدادات ومفاتيح API (Hot-Reload)</span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-xs max-h-[75vh] overflow-y-auto">
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Google Gemini API (الحالية: {current?.keys?.gemini?.length || 0})
            </label>
            {current?.keys?.gemini?.length > 0 && (
              <div dir="ltr" className="flex flex-wrap gap-1.5">
                {current.keys.gemini.map((k) => (
                  <span key={k.id} className="px-2 py-0.5 rounded bg-obsidian-950 border border-obsidian-800 font-mono text-slate-400">
                    {k.masked}
                  </span>
                ))}
              </div>
            )}
            <textarea
              rows={2}
              dir="ltr"
              value={geminiInput}
              onChange={(e) => setGeminiInput(e.target.value)}
              placeholder="ألصق مفاتيح Gemini الجديدة هنا (مفتاح في كل سطر أو مفصولة بفاصلة)..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 text-slate-200 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Groq Fast Cloud API (الحالية: {current?.keys?.groq?.length || 0})
            </label>
            <textarea
              rows={2}
              dir="ltr"
              value={groqInput}
              onChange={(e) => setGroqInput(e.target.value)}
              placeholder="ألصق مفاتيح Groq الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 text-slate-200 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح OpenRouter Free Backup API (الحالية: {current?.keys?.openRouter?.length || 0})
            </label>
            <textarea
              rows={2}
              dir="ltr"
              value={openRouterInput}
              onChange={(e) => setOpenRouterInput(e.target.value)}
              placeholder="ألصق مفاتيح OpenRouter الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 text-slate-200 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">النموذج المحلي في Ollama (RTX 2060)</label>
            <input
              type="text"
              dir="ltr"
              value={ollamaModel}
              onChange={(e) => setOllamaModel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-obsidian-700 text-slate-200 font-mono"
            />
          </div>

          {savedBanner && (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>تم حفظ الإعدادات في .env وتحديث المفاتيح في الذاكرة فوراً!</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-300"
            >
              إغلاق
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>حفظ وتطبيق فوراً</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
```

---

## `frontend\src\components\Sidebar.jsx`

```javascript
'use client';

import React, { useState } from 'react';
import {
  Bot,
  Plus,
  MessageSquare,
  Cpu,
  Cloud,
  Database,
  Clock,
  FolderSearch,
  Sparkles,
  Link2,
  Search,
  X,
  MoreVertical,
  Pin,
  Pencil,
  Download,
  Trash2,
  Settings,
  PanelRightClose,
  Check,
} from 'lucide-react';

export default function Sidebar({
  isOpen,
  onToggleCollapse,
  conversations = [],
  activeSessionId,
  onSelectSession,
  onNewChat,
  onImportSharedChat,
  onPinSession,
  onRenameSession,
  onExportSession,
  onDeleteSession,
  health,
  onOpenSystemDrawer,
  onOpenSettings,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editTitleValue, setEditTitleValue] = useState('');

  if (!isOpen) return null;

  const ollamaOnline = health?.router?.tier1_local?.online;
  const geminiKeys = health?.router?.tier2_heavyCloud?.totalKeys || 0;
  const groqKeys = health?.router?.tier3a_fastCloud?.totalKeys || 0;
  const openRouterKeys = health?.router?.tier3b_backupCloud?.totalKeys || 0;
  const vectorChunks = health?.vectorStore?.totalChunks || 0;

  const filtered = conversations.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (c.title || '').toLowerCase().includes(q) ||
      (c.sessionId || '').toLowerCase().includes(q) ||
      (c.snippet || '').toLowerCase().includes(q)
    );
  });

  const pinnedList = filtered.filter((c) => c.isPinned);
  const recentList = filtered.filter((c) => !c.isPinned);

  const startRename = (conv) => {
    setMenuOpenId(null);
    setEditingId(conv.sessionId);
    setEditTitleValue(conv.title || '');
  };

  const commitRename = async (sessionId) => {
    if (editTitleValue.trim()) {
      await onRenameSession(sessionId, editTitleValue.trim());
    }
    setEditingId(null);
  };

  const renderSessionItem = (conv) => {
    const isActive = conv.sessionId === activeSessionId;
    const isEditing = editingId === conv.sessionId;

    return (
      <div
        key={conv.sessionId}
        className={`group relative rounded-xl text-xs flex items-center justify-between px-2.5 py-2 transition ${
          isActive
            ? 'bg-blue-600/20 text-blue-200 border border-blue-500/40'
            : 'text-slate-400 hover:bg-obsidian-850 hover:text-slate-200 border border-transparent'
        }`}
      >
        {isEditing ? (
          <div className="flex items-center gap-1 w-full">
            <input
              type="text"
              autoFocus
              value={editTitleValue}
              onChange={(e) => setEditTitleValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename(conv.sessionId);
                if (e.key === 'Escape') setEditingId(null);
              }}
              className="flex-1 bg-obsidian-950 border border-blue-500 rounded px-2 py-1 text-slate-100 focus:outline-none"
            />
            <button
              onClick={() => commitRename(conv.sessionId)}
              className="p-1 text-emerald-400 hover:bg-obsidian-800 rounded"
              title="حفظ"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <>
            <button
              onClick={() => onSelectSession(conv.sessionId)}
              className="flex-1 flex items-center gap-2 text-right min-w-0 py-0.5"
            >
              {conv.isPinned ? (
                <Pin className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              ) : (
                <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-75" />
              )}
              <span className="truncate">{conv.title || 'محادثة جديدة'}</span>
            </button>

            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpenId(menuOpenId === conv.sessionId ? null : conv.sessionId);
                }}
                className="p-1 rounded-lg opacity-60 group-hover:opacity-100 hover:bg-obsidian-800 text-slate-300 transition"
                title="خيارات السجل"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>

              {menuOpenId === conv.sessionId && (
                <div
                  onMouseLeave={() => setMenuOpenId(null)}
                  className="absolute left-0 top-7 z-40 w-44 rounded-xl bg-obsidian-900 border border-obsidian-700 shadow-2xl py-1 text-xs space-y-0.5"
                >
                  <button
                    onClick={() => {
                      setMenuOpenId(null);
                      onPinSession(conv.sessionId, !conv.isPinned);
                    }}
                    className="w-full px-3 py-1.5 text-right hover:bg-obsidian-800 flex items-center gap-2 text-slate-200"
                  >
                    <Pin className="w-3.5 h-3.5 text-amber-400" />
                    <span>{conv.isPinned ? 'إلغاء التثبيت' : 'تثبيت في الأعلى'}</span>
                  </button>

                  <button
                    onClick={() => startRename(conv)}
                    className="w-full px-3 py-1.5 text-right hover:bg-obsidian-800 flex items-center gap-2 text-slate-200"
                  >
                    <Pencil className="w-3.5 h-3.5 text-blue-400" />
                    <span>إعادة تسمية</span>
                  </button>

                  <button
                    onClick={() => {
                      setMenuOpenId(null);
                      onExportSession(conv.sessionId, 'md');
                    }}
                    className="w-full px-3 py-1.5 text-right hover:bg-obsidian-800 flex items-center gap-2 text-slate-200"
                  >
                    <Download className="w-3.5 h-3.5 text-cyan-400" />
                    <span>تصدير (Markdown)</span>
                  </button>

                  <button
                    onClick={() => {
                      setMenuOpenId(null);
                      onExportSession(conv.sessionId, 'json');
                    }}
                    className="w-full px-3 py-1.5 text-right hover:bg-obsidian-800 flex items-center gap-2 text-slate-200"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                    <span>تصدير (JSON)</span>
                  </button>

                  <div className="border-t border-obsidian-800 my-1" />

                  <button
                    onClick={() => {
                      setMenuOpenId(null);
                      onDeleteSession(conv.sessionId);
                    }}
                    className="w-full px-3 py-1.5 text-right hover:bg-rose-500/20 flex items-center gap-2 text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف السجل</span>
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <aside className="w-76 max-w-[300px] bg-obsidian-900 border-l border-obsidian-700/70 flex flex-col h-screen shrink-0">
      {/* رأس القائمة الجانبية + زر الطي */}
      <div className="p-3.5 border-b border-obsidian-700/70 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-600/20">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-wide text-white">XERIF-AI AGENT</h1>
            <p className="text-[10px] text-cyan-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> استوديو الذكاء المستقل
            </p>
          </div>
        </div>

        <button
          onClick={onToggleCollapse}
          className="p-2 rounded-lg hover:bg-obsidian-800 text-slate-400 hover:text-white transition"
          title="طي القائمة الجانبية"
        >
          <PanelRightClose className="w-4 h-4" />
        </button>
      </div>

      {/* زر محادثة جديدة + البحث الحي + استيراد رابط */}
      <div className="p-3 space-y-2">
        <button
          onClick={onNewChat}
          className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center justify-center gap-2 transition shadow-md shadow-blue-600/20"
        >
          <Plus className="w-4 h-4" />
          جلسة عمل جديدة
        </button>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث في السجلات والمحادثات..."
            className="w-full pr-8 pl-7 py-2 rounded-xl bg-obsidian-950 border border-obsidian-700/80 focus:border-blue-500 focus:outline-none text-xs text-slate-200 placeholder-slate-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute left-2.5 top-2 text-slate-400 hover:text-white"
              title="مسح البحث"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          onClick={onImportSharedChat}
          className="w-full py-2 px-3 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-cyan-500/30 text-cyan-300 font-medium text-xs flex items-center justify-center gap-2 transition"
        >
          <Link2 className="w-3.5 h-3.5" />
          استيراد رابط محادثة (Gemini / GPT)
        </button>
      </div>

      {/* أزرار الأدوات الثلاث: الفهرسة، الذاكرة، الجدولة */}
      <div className="px-3 pb-2.5 grid grid-cols-3 gap-1.5">
        <button
          onClick={() => onOpenSystemDrawer('indexer')}
          className="flex flex-col items-center justify-center p-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
        >
          <FolderSearch className="w-4 h-4 text-cyan-400" />
          <span>الفهرسة</span>
        </button>
        <button
          onClick={() => onOpenSystemDrawer('memory')}
          className="flex flex-col items-center justify-center p-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
        >
          <Database className="w-4 h-4 text-emerald-400" />
          <span>الذاكرة</span>
        </button>
        <button
          onClick={() => onOpenSystemDrawer('cron')}
          className="flex flex-col items-center justify-center p-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
        >
          <Clock className="w-4 h-4 text-amber-400" />
          <span>الجدولة</span>
        </button>
      </div>

      {/* قائمة الجلسات (المثبتة + الأخيرة) */}
      <div className="flex-1 overflow-y-auto px-3 space-y-3">
        {pinnedList.length > 0 && (
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-amber-400/90 px-2 pt-1">
              المثبتة ({pinnedList.length})
            </div>
            {pinnedList.map(renderSessionItem)}
          </div>
        )}

        <div className="space-y-1">
          <div className="text-[11px] font-semibold text-slate-500 px-2 pt-1">
            الأخيرة ({recentList.length})
          </div>
          {filtered.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-6">لا توجد سجلات مطابقة</div>
          ) : (
            recentList.map(renderSessionItem)
          )}
        </div>
      </div>

      {/* بطاقة حالة الطبقات الثلاث + زر الإعدادات ومفاتيح API */}
      <div className="p-3 m-3 rounded-xl bg-obsidian-950 border border-obsidian-700/70 space-y-2 text-xs">
        <div className="font-semibold text-slate-300 flex items-center justify-between">
          <span>حالة الطبقات الثلاث</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            {vectorChunks} متجه
          </span>
        </div>

        <div className="flex items-center justify-between text-slate-400">
          <span className="flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-purple-400" /> RTX 2060 Ollama
          </span>
          <span className={ollamaOnline ? 'text-emerald-400 font-medium' : 'text-rose-400'}>
            {ollamaOnline ? 'متصل ●' : 'غير متصل'}
          </span>
        </div>

        <div className="flex items-center justify-between text-slate-400">
          <span className="flex items-center gap-1.5">
            <Cloud className="w-3.5 h-3.5 text-blue-400" /> Cloud Key Pool
          </span>
          <span className="text-slate-200 font-mono" dir="ltr">
            {geminiKeys}G / {groqKeys}Q / {openRouterKeys}R
          </span>
        </div>

        <button
          onClick={onOpenSettings}
          className="w-full mt-1 py-1.5 px-3 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-700 text-slate-300 hover:text-white flex items-center justify-center gap-1.5 transition"
        >
          <Settings className="w-3.5 h-3.5 text-cyan-400" />
          <span>الإعدادات ومفاتيح API</span>
        </button>
      </div>
    </aside>
  );
}






```

---

## `frontend\src\components\SystemDrawer.jsx`

```javascript
'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  FolderSearch,
  Database,
  Clock,
  Play,
  Trash2,
  Plus,
  Loader2,
  Search,
  Power,
} from 'lucide-react';
import {
  indexCodebaseDirectory,
  fetchMemoryFacts,
  saveMemoryFact,
  fetchMemoryVectors,
  deleteMemoryVector,
  fetchCronTasks,
  createCronTask,
  toggleCronTask,
  runCronTaskNow,
  deleteCronTask,
} from '../lib/api';

export default function SystemDrawer({ activeTab, onClose, onRefreshHealth }) {
  const [tab, setTab] = useState(activeTab || 'indexer');

  // حالة الفهرسة
  const [dirPath, setDirPath] = useState('E:\\XERIF-AI AGENT\\backend\\src');
  const [indexing, setIndexing] = useState(false);
  const [indexResult, setIndexResult] = useState(null);

  // حالة الذاكرة والمتجهات
  const [facts, setFacts] = useState([]);
  const [vectors, setVectors] = useState([]);
  const [vectorQuery, setVectorQuery] = useState('');
  const [factKey, setFactKey] = useState('');
  const [factContent, setFactContent] = useState('');

  // حالة الجدولة
  const [tasks, setTasks] = useState([]);
  const [taskName, setTaskName] = useState('');
  const [taskCron, setTaskCron] = useState('0 9 * * *');
  const [taskPrompt, setTaskPrompt] = useState('');

  useEffect(() => {
    if (activeTab) setTab(activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (!activeTab) return;
    if (tab === 'memory') {
      loadFacts();
      loadVectors('');
    }
    if (tab === 'cron') loadTasks();
  }, [tab, activeTab]);

  if (!activeTab) return null;

  const loadFacts = async () => {
    const res = await fetchMemoryFacts();
    if (res.success) setFacts(res.facts || []);
  };

  const loadVectors = async (q = '') => {
    const res = await fetchMemoryVectors(q);
    if (res.success) setVectors(res.chunks || []);
  };

  const loadTasks = async () => {
    const res = await fetchCronTasks();
    if (res.success) setTasks(res.tasks || []);
  };

  const handleIndex = async (e) => {
    e.preventDefault();
    setIndexing(true);
    setIndexResult(null);
    try {
      const res = await indexCodebaseDirectory(dirPath);
      setIndexResult(res.stats || res);
      if (onRefreshHealth) onRefreshHealth();
    } finally {
      setIndexing(false);
    }
  };

  const handleAddFact = async (e) => {
    e.preventDefault();
    if (!factKey.trim() || !factContent.trim()) return;
    await saveMemoryFact({ key: factKey, content: factContent, category: 'project', importance: 8 });
    setFactKey('');
    setFactContent('');
    await loadFacts();
    await loadVectors(vectorQuery);
    if (onRefreshHealth) onRefreshHealth();
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskName.trim() || !taskPrompt.trim()) return;
    await createCronTask({
      name: taskName,
      cronExpression: taskCron,
      prompt: taskPrompt,
      autoApproveDestructive: true,
    });
    setTaskName('');
    setTaskPrompt('');
    await loadTasks();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl rounded-2xl bg-obsidian-900 border border-obsidian-700 overflow-hidden shadow-2xl">
        <div className="px-4 py-3 bg-obsidian-950 border-b border-obsidian-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab('indexer')}
              className={`px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 ${
                tab === 'indexer' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-obsidian-800'
              }`}
            >
              <FolderSearch className="w-4 h-4" /> الفهرسة
            </button>
            <button
              onClick={() => setTab('memory')}
              className={`px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 ${
                tab === 'memory' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-obsidian-800'
              }`}
            >
              <Database className="w-4 h-4" /> خزنة الذاكرة الدلالية
            </button>
            <button
              onClick={() => setTab('cron')}
              className={`px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 ${
                tab === 'cron' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-obsidian-800'
              }`}
            >
              <Clock className="w-4 h-4" /> المهام الاستباقية
            </button>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[78vh] overflow-y-auto text-xs space-y-5">
          {tab === 'indexer' && (
            <form onSubmit={handleIndex} className="space-y-3">
              <p className="text-slate-300 leading-relaxed">
                حدد مسار مجلد المشروع ليقوم نموذج <code className="text-cyan-400">nomic-embed-text</code>{' '}
                على كرت RTX 2060 بفهرسة جميع الملفات البرمجية محلياً:
              </p>
              <input
                type="text"
                dir="ltr"
                value={dirPath}
                onChange={(e) => setDirPath(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 text-slate-200 font-mono"
                placeholder="E:\XERIF-AI AGENT\backend\src"
              />
              <button
                type="submit"
                disabled={indexing}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-2"
              >
                {indexing && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{indexing ? 'جاري الفهرسة المحلية...' : 'بدء الفهرسة الشاملة الآن'}</span>
              </button>
              {indexResult && (
                <pre dir="ltr" className="p-3 rounded-xl bg-obsidian-950 text-emerald-300 font-mono overflow-x-auto">
                  {JSON.stringify(indexResult, null, 2)}
                </pre>
              )}
            </form>
          )}

          {tab === 'memory' && (
            <div className="space-y-5">
              {/* إضافة قاعدة جديدة للذاكرة */}
              <form onSubmit={handleAddFact} className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={factKey}
                  onChange={(e) => setFactKey(e.target.value)}
                  placeholder="مفتاح (مثال: preferred_stack)"
                  className="px-3 py-2 rounded-lg bg-obsidian-950 border border-obsidian-700 text-slate-200"
                />
                <input
                  type="text"
                  value={factContent}
                  onChange={(e) => setFactContent(e.target.value)}
                  placeholder="القاعدة أو المعلومة الدائمة..."
                  className="px-3 py-2 rounded-lg bg-obsidian-950 border border-obsidian-700 text-slate-200"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center justify-center gap-1"
                >
                  <Plus className="w-4 h-4" /> إضافة قاعدة ذاكرة
                </button>
              </form>

              {/* الحقائق المحفوظة */}
              <div className="space-y-2">
                <div className="font-bold text-slate-300">القواعد والحقائق الدائمة ({facts.length})</div>
                {facts.map((f, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-800">
                    <div className="font-mono text-cyan-400 font-bold">{f.key}</div>
                    <div className="text-slate-300 mt-1">{f.content}</div>
                  </div>
                ))}
              </div>

              {/* البحث وحذف القطع المتجهة */}
              <div className="space-y-2 border-t border-obsidian-800 pt-4">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-2.5" />
                    <input
                      type="text"
                      value={vectorQuery}
                      onChange={(e) => setVectorQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && loadVectors(vectorQuery)}
                      placeholder="ابحث داخل المتجهات المفهرسة..."
                      className="w-full pr-8 pl-3 py-2 rounded-lg bg-obsidian-950 border border-obsidian-700 text-slate-200"
                    />
                  </div>
                  <button
                    onClick={() => loadVectors(vectorQuery)}
                    className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold"
                  >
                    بحث دلالي
                  </button>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {vectors.map((v) => (
                    <div
                      key={v.id}
                      className="p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-800 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div dir="ltr" className="text-[11px] font-mono text-cyan-400 truncate">
                          {v.source}
                        </div>
                        <p className="text-slate-300 mt-1 line-clamp-2">{v.content}</p>
                      </div>
                      <button
                        onClick={async () => {
                          await deleteMemoryVector(v.id);
                          await loadVectors(vectorQuery);
                          if (onRefreshHealth) onRefreshHealth();
                        }}
                        className="p-1.5 rounded-lg bg-rose-600/20 text-rose-400 hover:bg-rose-600/30 shrink-0"
                        title="حذف المتجه"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'cron' && (
            <div className="space-y-4">
              <form onSubmit={handleCreateTask} className="space-y-2.5 bg-obsidian-950 p-3.5 rounded-xl border border-obsidian-800">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={taskName}
                    onChange={(e) => setTaskName(e.target.value)}
                    placeholder="اسم المهمة الدورية"
                    className="px-3 py-2 rounded-lg bg-obsidian-900 border border-obsidian-700 text-slate-200"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={taskCron}
                    onChange={(e) => setTaskCron(e.target.value)}
                    placeholder="0 9 * * *"
                    className="px-3 py-2 rounded-lg bg-obsidian-900 border border-obsidian-700 text-slate-200 font-mono"
                  />
                </div>
                <textarea
                  rows={2}
                  value={taskPrompt}
                  onChange={(e) => setTaskPrompt(e.target.value)}
                  placeholder="الأمر الذي سينفذه الوكيل تلقائياً في الموعد المحدد..."
                  className="w-full px-3 py-2 rounded-lg bg-obsidian-900 border border-obsidian-700 text-slate-200"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold"
                >
                  إضافة مهمة مجدولة
                </button>
              </form>

              <div className="space-y-2">
                {tasks.map((t) => (
                  <div
                    key={t.taskId}
                    className="p-3 rounded-xl bg-obsidian-950 border border-obsidian-800 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-slate-200 flex items-center gap-2">
                        <span>{t.name}</span>
                        <span dir="ltr" className="text-amber-400 font-mono text-[11px]">
                          ({t.cronExpression})
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded ${
                            t.enabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700 text-slate-400'
                          }`}
                        >
                          {t.enabled ? 'مفعّلة' : 'متوقفة'}
                        </span>
                      </div>
                      <div className="text-slate-400 mt-0.5">{t.prompt}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={async () => {
                          await toggleCronTask(t.taskId);
                          await loadTasks();
                        }}
                        className="p-2 rounded-lg bg-blue-600/20 text-blue-300 hover:bg-blue-600/30"
                        title="تفعيل / إيقاف"
                      >
                        <Power className="w-4 h-4" />
                      </button>
                      <button
                        onClick={async () => {
                          await runCronTaskNow(t.taskId);
                          await loadTasks();
                        }}
                        className="p-2 rounded-lg bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30"
                        title="تشغيل الآن"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                      <button
                        onClick={async () => {
                          await deleteCronTask(t.taskId);
                          await loadTasks();
                        }}
                        className="p-2 rounded-lg bg-rose-600/20 text-rose-300 hover:bg-rose-600/30"
                        title="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

---

## `frontend\src\components\VoiceModal.jsx`

```javascript
'use client';

import React, { useState, useRef } from 'react';
import { Mic, Square, X, Volume2, Loader2 } from 'lucide-react';
import { sendVoiceChat, API_BASE } from '../lib/api';

export default function VoiceModal({ isOpen, onClose, sessionId, onVoiceTurnComplete }) {
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [statusText, setStatusText] = useState('اضغط على الميكروفون وتحدث مع XERIF-AI AGENT');
  const [transcript, setTranscript] = useState('');
  const [replyText, setReplyText] = useState('');

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  if (!isOpen) return null;

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await processAudio(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setStatusText('جاري الاستماع إليك... اضغط إيقاف عند الانتهاء');
    } catch (err) {
      setStatusText(`تعذر الوصول للميكروفون: ${err.message}`);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const processAudio = async (audioBlob) => {
    setProcessing(true);
    setStatusText('جاري تفريغ الصوت محلياً على RTX 2060 وتحليل الطلب...');
    try {
      const res = await sendVoiceChat(audioBlob, sessionId);
      if (!res.success) throw new Error(res.error || 'Voice chat failed');

      setTranscript(res.userTranscript);
      setReplyText(res.agentResponse);
      setStatusText('يرد XERIF-AI AGENT صوتياً الآن...');

      if (res.audioUrl) {
        const audio = new Audio(`${API_BASE}${res.audioUrl}`);
        audio.play();
      }

      if (onVoiceTurnComplete) {
        onVoiceTurnComplete({
          userText: res.userTranscript,
          assistantText: res.agentResponse,
          executionSteps: res.executionSteps || [],
        });
      }
    } catch (err) {
      setStatusText(`خطأ: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-obsidian-900 border border-obsidian-700 p-6 shadow-2xl space-y-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 rounded-lg hover:bg-obsidian-800 text-slate-400"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 text-xs border border-cyan-500/30">
            <Volume2 className="w-3.5 h-3.5" /> وضع المحادثة الصوتية المباشرة
          </div>
          <h2 className="text-xl font-bold text-white">XERIF-AI Voice Companion</h2>
          <p className="text-xs text-slate-400">{statusText}</p>
        </div>

        {/* زر الميكروفون التفاعلي */}
        <div className="flex justify-center py-4">
          {processing ? (
            <div className="w-24 h-24 rounded-full bg-blue-600/20 border-2 border-blue-500 flex items-center justify-center">
              <Loader2 className="w-10 h-10 text-blue-400 animate-spin" />
            </div>
          ) : recording ? (
            <button
              onClick={stopRecording}
              className="w-24 h-24 rounded-full bg-rose-600 hover:bg-rose-500 flex items-center justify-center shadow-lg shadow-rose-600/40 animate-pulse transition"
            >
              <Square className="w-9 h-9 text-white" />
            </button>
          ) : (
            <button
              onClick={startRecording}
              className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 hover:scale-105 flex items-center justify-center shadow-lg shadow-blue-600/30 transition"
            >
              <Mic className="w-10 h-10 text-white" />
            </button>
          )}
        </div>

        {(transcript || replyText) && (
          <div className="space-y-3 text-xs bg-obsidian-950 p-4 rounded-xl border border-obsidian-800 max-h-56 overflow-y-auto">
            {transcript && (
              <div>
                <span className="text-cyan-400 font-bold">أنت: </span>
                <span className="text-slate-200">{transcript}</span>
              </div>
            )}
            {replyText && (
              <div className="pt-2 border-t border-obsidian-800">
                <span className="text-emerald-400 font-bold">XERIF-AI: </span>
                <span className="text-slate-200 leading-relaxed">{replyText}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
```

---

## `frontend\src\lib\api.js`

```javascript
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050';

export async function fetchSystemHealth() {
  const res = await fetch(`${API_BASE}/api/health`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Backend offline');
  return res.json();
}

export async function switchRouterMode(mode) {
  const res = await fetch(`${API_BASE}/api/router/mode`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode }),
  });
  return res.json();
}

export async function fetchConversations() {
  const res = await fetch(`${API_BASE}/api/agent/conversations`, { cache: 'no-store' });
  return res.json();
}

export async function fetchConversationById(sessionId) {
  const res = await fetch(`${API_BASE}/api/agent/conversations/${encodeURIComponent(sessionId)}`, {
    cache: 'no-store',
  });
  return res.json();
}

export async function updateConversationMeta(sessionId, payload) {
  const res = await fetch(`${API_BASE}/api/agent/conversations/${encodeURIComponent(sessionId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function deleteConversationById(sessionId) {
  const res = await fetch(`${API_BASE}/api/agent/conversations/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
  });
  return res.json();
}

export async function exportConversationFile(sessionId, format = 'md') {
  const res = await fetch(
    `${API_BASE}/api/agent/conversations/${encodeURIComponent(sessionId)}/export?format=${format}`,
    { cache: 'no-store' }
  );
  return res.json();
}

export async function truncateConversation(sessionId, fromIndex) {
  const res = await fetch(
    `${API_BASE}/api/agent/conversations/${encodeURIComponent(sessionId)}/truncate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromIndex }),
    }
  );
  return res.json();
}

export async function stopAgentExecution(sessionId) {
  const res = await fetch(`${API_BASE}/api/agent/stop`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId }),
  });
  return res.json();
}

export async function enhanceUserPrompt(draft, sessionId = null) {
  const res = await fetch(`${API_BASE}/api/agent/prompt-enhance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ draft, sessionId }),
  });
  return res.json();
}

export async function approveAgentAction(approvalId, approved) {
  const res = await fetch(`${API_BASE}/api/agent/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approvalId, approved }),
  });
  return res.json();
}

export async function streamAgentChat(payload, onEvent, signal = null) {
  const response = await fetch(`${API_BASE}/api/agent/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    ...(signal ? { signal } : {}),
  });

  if (!response.ok || !response.body) {
    throw new Error(`HTTP Error ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n\n');
    buffer = parts.pop() || '';

    for (const part of parts) {
      const line = part.trim();
      if (line.startsWith('data: ')) {
        try {
          const parsed = JSON.parse(line.slice(6));
          onEvent(parsed);
        } catch {
          // تجاهل أي حزمة جزئية
        }
      }
    }
  }
}

export async function synthesizeSpeech(text) {
  const res = await fetch(`${API_BASE}/api/voice/speak`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  return res.json();
}

export async function sendVoiceChat(audioBlob, sessionId) {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'recording.webm');
  formData.append('sessionId', sessionId);

  const res = await fetch(`${API_BASE}/api/voice/chat`, {
    method: 'POST',
    body: formData,
  });
  return res.json();
}

export async function indexCodebaseDirectory(directoryPath) {
  const res = await fetch(`${API_BASE}/api/agent/memory/index-codebase`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ directoryPath }),
  });
  return res.json();
}

export async function fetchMemoryFacts() {
  const res = await fetch(`${API_BASE}/api/agent/memory/facts`, { cache: 'no-store' });
  return res.json();
}

export async function saveMemoryFact(factPayload) {
  const res = await fetch(`${API_BASE}/api/agent/memory/fact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(factPayload),
  });
  return res.json();
}

export async function fetchMemoryVectors(q = '') {
  const res = await fetch(`${API_BASE}/api/agent/memory/vectors?q=${encodeURIComponent(q)}`, {
    cache: 'no-store',
  });
  return res.json();
}

export async function deleteMemoryVector(id) {
  const res = await fetch(`${API_BASE}/api/agent/memory/vectors/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return res.json();
}

export async function fetchCronTasks() {
  const res = await fetch(`${API_BASE}/api/cron/tasks`, { cache: 'no-store' });
  return res.json();
}

export async function createCronTask(taskPayload) {
  const res = await fetch(`${API_BASE}/api/cron/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(taskPayload),
  });
  return res.json();
}

export async function toggleCronTask(taskId) {
  const res = await fetch(`${API_BASE}/api/cron/tasks/${encodeURIComponent(taskId)}/toggle`, {
    method: 'PATCH',
  });
  return res.json();
}

export async function runCronTaskNow(taskId) {
  const res = await fetch(`${API_BASE}/api/cron/tasks/${encodeURIComponent(taskId)}/run`, {
    method: 'POST',
  });
  return res.json();
}

export async function deleteCronTask(taskId) {
  const res = await fetch(`${API_BASE}/api/cron/tasks/${encodeURIComponent(taskId)}`, {
    method: 'DELETE',
  });
  return res.json();
}

export async function importSharedChatUrl(url) {
  const res = await fetch(`${API_BASE}/api/agent/import-shared-chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  return res.json();
}

export async function writeArtifactToDisk(targetPath, content) {
  const res = await fetch(`${API_BASE}/api/agent/write-artifact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetPath, content }),
  });
  return res.json();
}

export async function fetchAgentSettings() {
  const res = await fetch(`${API_BASE}/api/agent/settings`, { cache: 'no-store' });
  return res.json();
}

export async function saveAgentSettings(payload) {
  const res = await fetch(`${API_BASE}/api/agent/settings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}
```

---

## `temp\hello_xerif.py`

```python
import platform
import datetime

print("=== XERIF-AI SYSTEM SPECIFICATIONS ===")
print(f"Operating System: {platform.system()} {platform.release()} ({platform.version})")
print(f"Machine Architecture: {platform.machine()}")
print(f"Processor: {platform.processor()}")
print(f"Python Version: {platform.python_version()}")
print(f"Current Date & Time: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
print("====================================")

```

---

## `workspace\sales_landing_page.html`

```html
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<title>صفحة هبوط مبيعات احترافية</title>
<meta name="description" content="اكتشف مميزات منتجنا المميز واحصل على عرض خاص الآن!">
<meta name="keywords" content="منتج, مبيعات, عرض, خدمة, تحويل الزوار, CTA">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" integrity="sha512-..." crossorigin="anonymous" referrerpolicy="no-referrer" />
<style>
  body{font-family:'Cairo',sans-serif;margin:0;padding:0;background:#f9f9f9;color:#333;}
  a{color:inherit;text-decoration:none;}
  .container{max-width:1200px;margin:auto;padding:0 15px;}
  header{background:#0d6efd;color:#fff;padding:60px 0;text-align:center;}
  header h1{font-size:2.8rem;margin-bottom:15px;}
  header p{font-size:1.2rem;margin-bottom:25px;}
  .cta-btn{background:#ffc107;color:#212529;padding:12px 30px;border:none;border-radius:5px;font-size:1rem;cursor:pointer;transition:background .3s;}
  .cta-btn:hover{background:#e0a800;}
  .features{display:flex;flex-wrap:wrap;justify-content:space-between;margin:40px 0;}
  .feature-card{background:#fff;flex:1 1 calc(33% - 20px);margin:10px;padding:20px;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,0.1);text-align:center;}
  .feature-card i{font-size:2.5rem;color:#0d6efd;margin-bottom:10px;}
  .testimonials{background:#e9ecef;padding:40px 0;}
  .testimonial{max-width:800px;margin:auto;background:#fff;padding:20px;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,0.1);margin-bottom:20px;}
  .testimonial img{width:60px;height:60px;border-radius:50%;object-fit:cover;margin-right:15px;}
  .testimonial-content{display:flex;align-items:center;}
  .testimonial-text{flex:1;}
  .subscribe{background:#fff;padding:30px;margin:40px 0;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,0.1);}
  .subscribe h2{margin-bottom:20px;}
  .subscribe form{display:flex;flex-wrap:wrap;gap:10px;}
  .subscribe input{flex:1;padding:10px;border:1px solid #ced4da;border-radius:5px;}
  .subscribe button{padding:10px 20px;background:#0d6efd;color:#fff;border:none;border-radius:5px;cursor:pointer;}
  footer{background:#212529;color:#fff;padding:20px 0;text-align:center;}
  .social-icons a{margin:0 8px;color:#fff;font-size:1.2rem;}
  @media(max-width:768px){
    .features{flex-direction:column;}
    .feature-card{flex:1 1 100%;}
    header h1{font-size:2.2rem;}
  }
</style>
</head>
<body>
<header class="container">
  <h1>اكتشف القوة الحقيقية لمنتجنا</h1>
  <p>حل مبتكر يرفع مستوى أعمالك ويزيد من مبيعاتك بسرعة.</p>
  <button class="cta-btn" onclick="document.getElementById('subscribe-section').scrollIntoView({behavior:'smooth'});">احصل على العرض الآن</button>
</header>

<section class="container features">
  <div class="feature-card">
    <i class="fas fa-bolt"></i>
    <h3>سرعة فائقة</h3>
    <p>أداء عالي يضمن استجابة سريعة وتجربة مستخدم سلسة.</p>
  </div>
  <div class="feature-card">
    <i class="fas fa-shield-alt"></i>
    <h3>أمان موثوق</h3>
    <p>حماية متكاملة لبياناتك ومعلومات عملائك.</p>
  </div>
  <div class="feature-card">
    <i class="fas fa-thumbs-up"></i>
    <h3>سهولة الاستخدام</h3>
    <p>واجهة بديهية تجعل الإدارة بسيطة حتى للمبتدئين.</p>
  </div>
</section>

<section class="testimonials">
  <div class="container">
    <h2 style="text-align:center;margin-bottom:30px;">آراء العملاء</h2>
    <div class="testimonial">
      <div class="testimonial-content">
        <img src="https://i.pravatar.cc/60?img=1" alt="عميل 1">
        <div class="testimonial-text">
          <p>"هذا المنتج غير توقعاتي! زادت مبيعاتي بنسبة 30% خلال شهر واحد فقط."</p>
          <strong>- أحمد علي</strong>
        </div>
      </div>
    </div>
    <div class="testimonial">
      <div class="testimonial-content">
        <img src="https://i.pravatar.cc/60?img=2" alt="عميل 2">
        <div class="testimonial-text">
          <p>"دعم فني ممتاز وتجربة مستخدم لا مثيل لها. أوصي به للجميع."</p>
          <strong>- سارة محمد</strong>
        </div>
      </div>
    </div>
  </div>
</section>

<section id="subscribe-section" class="container subscribe">
  <h2>اشترك الآن للحصول على عرض خاص</h2>
  <form id="subscribe-form" onsubmit="return validateForm();">
    <input type="text" id="name" placeholder="الاسم الكامل" required>
    <input type="email" id="email" placeholder="البريد الإلكتروني" required>
    <button type="submit">إرسال</button>
  </form>
</section>

<footer>
  <div class="container">
    <div class="social-icons">
      <a href="#" aria-label="فيسبوك"><i class="fab fa-facebook-f"></i></a>
      <a href="#" aria-label="تويتر"><i class="fab fa-twitter"></i></a>
      <a href="#" aria-label="إنستغرام"><i class="fab fa-instagram"></i></a>
      <a href="#" aria-label="لينكدإن"><i class="fab fa-linkedin-in"></i></a>
    </div>
    <p>© 2026 جميع الحقوق محفوظة. شركتنا.</p>
    <p><a href="#" style="color:#fff;">سياسة الخصوصية</a> | <a href="#" style="color:#fff;">الشروط والأحكام</a></p>
  </div>
</footer>

<script>
function validateForm(){
  const name=document.getElementById('name').value.trim();
  const email=document.getElementById('email').value.trim();
  if(!name||!email){
    alert('الرجاء ملء جميع الحقول.');
    return false;
  }
  // Simple email regex
  const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if(!emailPattern.test(email)){
    alert('الرجاء إدخال بريد إلكتروني صالح.');
    return false;
  }
  alert('تم الإرسال بنجاح! سنقوم بالتواصل معك قريباً.');
  // Here you could add AJAX request to backend.
  return false; // Prevent actual form submission for demo
}
</script>

<!-- Google Analytics Placeholder -->
<script>
// Replace with your GA tracking code
</script>
</body>
</html>

```

---

## `workspace\scripts.js`

```javascript
/* -------------------------------------------------
   scripts.js – Landing Page Interactivity
   ------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
    // Handle Contact Form Submission
    const contactForm = document.querySelector('.cta form');
    if (contactForm) {
        contactForm.addEventListener('submit', (event) => {
            event.preventDefault(); // Prevent default form submission

            const nameInput = contactForm.querySelector('input[type="text"]');
            const emailInput = contactForm.querySelector('input[type="email"]');

            const formData = {
                name: nameInput.value,
                email: emailInput.value,
                timestamp: new Date().toISOString()
            };

            // Store data in LocalStorage
            let submissions = JSON.parse(localStorage.getItem('contactSubmissions')) || [];
            submissions.push(formData);
            localStorage.setItem('contactSubmissions', JSON.stringify(submissions));

            alert('تم استلام رسالتك بنجاح! سنتواصل معك قريباً.');

            // Clear form fields
            nameInput.value = '';
            emailInput.value = '';

            console.log('Form Data Submitted:', formData);
        });
    }

    // Add a 'Scroll to Top' button
    const createScrollToTopButton = () => {
        const button = document.createElement('button');
        button.textContent = '▲';
        button.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background-color: #0d6efd;
            color: white;
            border: none;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            font-size: 1.5rem;
            cursor: pointer;
            display: none; /* Hidden by default */
            z-index: 1000;
            box-shadow: 0 2px 5px rgba(0,0,0,0.2);
            transition: background-color 0.3s;
        `;
        document.body.appendChild(button);

        button.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        window.addEventListener('scroll', () => {
            if (window.scrollY > 200) { // Show button after scrolling 200px
                button.style.display = 'block';
            } else {
                button.style.display = 'none';
            }
        });

        button.addEventListener('mouseenter', () => {
            button.style.backgroundColor = '#0a58ca';
        });

        button.addEventListener('mouseleave', () => {
            button.style.backgroundColor = '#0d6efd';
        });
    };

    createScrollToTopButton();
});

```

---

## `workspace\styles.css`

```css
/* -------------------------------------------------
   styles.css – Landing Page (Arabic RTL)
   ------------------------------------------------- */

/* Reset & basic typography */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
html {
  scroll-behavior: smooth;
  font-family: 'Cairo', sans-serif;
  direction: rtl;
}
body {
  line-height: 1.6;
  color: #333;
  background: #f9f9f9;
}

/* Layout helpers */
.container {
  width: 90%;
  max-width: 1200px;
  margin: 0 auto;
}

/* Header & Navigation */
header {
  background: #0d6efd;
  padding: 1rem 0;
}
nav ul {
  list-style: none;
  display: flex;
  justify-content: flex-start;
  gap: 2rem;
}
nav a {
  color: #fff;
  text-decoration: none;
  font-weight: 600;
  transition: opacity 0.3s;
}
nav a:hover { opacity: 0.8; }

/* Hero Section */
.hero {
  background: url('https://images.unsplash.com/photo-1522199710521-72d69614c702?auto=format&fit=crop&w=1400&q=80') center/cover no-repeat;
  color: #fff;
  text-align: center;
  padding: 6rem 1rem;
}
.hero h1 { font-size: 2.8rem; margin-bottom: 1rem; }
.hero p { font-size: 1.2rem; margin-bottom: 2rem; }
.hero button {
  background: #ffc107;
  border: none;
  padding: 0.8rem 1.5rem;
  font-size: 1rem;
  cursor: pointer;
  border-radius: 4px;
  transition: background 0.3s;
}
.hero button:hover { background: #e0a800; }

/* Features */
.features {
  background: #fff;
  padding: 4rem 1rem;
  text-align: center;
}
.features h2 { margin-bottom: 2rem; font-size: 2rem; }
.feature {
  display: inline-block;
  width: 30%;
  min-width: 250px;
  margin: 1rem;
  padding: 1.5rem;
  border-radius: 8px;
  background: #f1f1f1;
  transition: transform 0.3s;
}
.feature:hover { transform: translateY(-5px); }
.feature h3 { margin-bottom: 0.5rem; color: #0d6efd; }

/* Testimonials */
.testimonials {
  background: #e9ecef;
  padding: 4rem 1rem;
  text-align: center;
}
.testimonials h2 { margin-bottom: 2rem; }
.testimonial {
  max-width: 600px;
  margin: 1rem auto;
  font-style: italic;
  color: #555;
}

/* Call‑to‑Action */
.cta {
  background: #0d6efd;
  color: #fff;
  padding: 4rem 1rem;
  text-align: center;
}
.cta h2 { margin-bottom: 1rem; }
.cta form {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.8rem;
  max-width: 400px;
  margin: 0 auto;
}
.cta input {
  width: 100%;
  padding: 0.6rem;
  border: none;
  border-radius: 4px;
}
.cta button {
  background: #ffc107;
  color: #212529;
  border: none;
  padding: 0.7rem 1.2rem;
  cursor: pointer;
  border-radius: 4px;
  font-weight: 600;
}
.cta button:hover { background: #e0a800; }

/* Footer */
footer {
  background: #212529;
  color: #adb5bd;
  text-align: center;
  padding: 1rem 0;
  font-size: 0.9rem;
}

/* Responsive */
@media (max-width: 768px) {
  nav ul { flex-direction: column; align-items: flex-start; }
  .feature { width: 80%; }
}

```

---

