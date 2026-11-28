# Project Structure

```text
XERIF-AI AGENT/
    ├── extract_code.py
    ├── start_xerif.bat
    ├── stop_xerif.bat
    ├── xerivai.md
    ├── xerivai1.md
    ├── xerivai2.md
├── backend/
    ├── .env
    ├── .env.example
    ├── audit-models.js
    ├── full-system-audit.js
    ├── index.html
    ├── inspect-models.js
    ├── interactive_dashboard.html
    ├── model-audit-report.json
    ├── package.json
    ├── systemMonitor.html
    ├── data/
        ├── schedules.json
        ├── session-states/
            ├── benchmark-test-1.json
            ├── cert-test-10.json
            ├── session-1795796158072.json
            ├── session-1795811707269.json
            ├── session-1795819819427.json
            ├── session-1795820149771.json
            ├── session-1795821746253.json
            ├── session-1795822091789.json
            ├── session-1795824034030.json
            ├── session-1795872800596.json
            ├── session-1795885669446.json
            ├── shared_1795881855666.json
            ├── xerif-main-session.json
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
            ├── workspaceFiles.js
        ├── services/
            ├── .gitkeep
            ├── DocumentGeneratorService.js
            ├── conversationExportService.js
            ├── cronSchedulerService.js
            ├── sharedChatReaderTool.js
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
            ├── browserLauncher.js
            ├── keyPool.js
            ├── selfHealingParser.js
            ├── zipBuilder.js
    ├── vector_store/
        ├── xerif_vectors.json
    ├── workspace/
├── frontend/
    ├── .gitkeep
    ├── next.config.mjs
    ├── package.json
    ├── postcss.config.mjs
    ├── tailwind.config.js
    ├── xerivai2.md
    ├── src/
        ├── app/
            ├── globals.css
            ├── layout.js
            ├── page.js
        ├── components/
            ├── ArtifactsPanel.jsx
            ├── ExecutionTimeline.jsx
            ├── ExportModal.jsx
            ├── MarkdownRenderer.jsx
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
    ├── authMiddleware.js
    ├── dashboard.html
    ├── distributedSeatReservation.js
    ├── index.html
    ├── landing_page.html
    ├── package.json
    ├── reverseString.js
    ├── sales_landing_page.html
    ├── schoolScheduler.js
    ├── scripts.js
    ├── styles.css
    ├── systemMonitor.html
```


---

# Source Code

## `extract_code.py`

```python
import os

# ==============================
# الإعدادات
# ==============================

OUTPUT_FILE = "xerivai2.md"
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

## `xerivai2.md`

```markdown
# Project Structure

```text
XERIF-AI AGENT/
    ├── extract_code.py
    ├── start_xerif.bat
    ├── stop_xerif.bat
    ├── xerivai.md
    ├── xerivai1.md
    ├── xerivai2.md
├── backend/
    ├── .env
    ├── .env.example
    ├── audit-models.js
    ├── full-system-audit.js
    ├── index.html
    ├── inspect-models.js
    ├── interactive_dashboard.html
    ├── model-audit-report.json
    ├── package.json
    ├── systemMonitor.html
    ├── data/
        ├── schedules.json
        ├── session-states/
            ├── benchmark-test-1.json
            ├── cert-test-10.json
            ├── session-1795796158072.json
            ├── session-1795811707269.json
            ├── session-1795819819427.json
            ├── session-1795820149771.json
            ├── session-1795821746253.json
            ├── session-1795822091789.json
            ├── session-1795824034030.json
            ├── session-1795872800596.json
            ├── session-1795885669446.json
            ├── shared_1795881855666.json
            ├── xerif-main-session.json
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
            ├── workspaceFiles.js
        ├── services/
            ├── .gitkeep
            ├── DocumentGeneratorService.js
            ├── conversationExportService.js
            ├── cronSchedulerService.js
            ├── sharedChatReaderTool.js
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
            ├── browserLauncher.js
            ├── keyPool.js
            ├── selfHealingParser.js
            ├── zipBuilder.js
    ├── vector_store/
        ├── xerif_vectors.json
    ├── workspace/
├── frontend/
    ├── .gitkeep
    ├── next.config.mjs
    ├── package.json
    ├── postcss.config.mjs
    ├── tailwind.config.js
    ├── xerivai2.md
    ├── src/
        ├── app/
            ├── globals.css
            ├── layout.js
            ├── page.js
        ├── components/
            ├── ArtifactsPanel.jsx
            ├── ExecutionTimeline.jsx
            ├── ExportModal.jsx
            ├── MarkdownRenderer.jsx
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
    ├── authMiddleware.js
    ├── dashboard.html
    ├── distributedSeatReservation.js
    ├── index.html
    ├── landing_page.html
    ├── package.json
    ├── reverseString.js
    ├── sales_landing_page.html
    ├── schoolScheduler.js
    ├── scripts.js
    ├── styles.css
    ├── systemMonitor.html
```


---

# Source Code

## `extract_code.py`

```python
import os

# ==============================
# الإعدادات
# ==============================

OUTPUT_FILE = "xerivai2.md"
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

## `backend\full-system-audit.js`

```javascript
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

## `backend\inspect-models.js`

```javascript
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
    "docx": "^9.16.2",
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

## `backend\systemMonitor.html`

```html
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>XERIF-AI | مراقب النظام</title>
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;600&display=swap" rel="stylesheet">
    <style>
        :root {
            --bg-color: #0f172a;
            --card-bg: #1e293b;
            --text-primary: #f8fafc;
            --text-secondary: #94a3b8;
            --accent-color: #38bdf8;
            --success: #22c55e;
            --warning: #f59e0b;
            --danger: #ef4444;
        }

        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            font-family: 'IBM Plex Sans Arabic', sans-serif;
        }

        body {
            background-color: var(--bg-color);
            color: var(--text-primary);
            padding: 2rem;
        }

        .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 2rem;
            border-bottom: 1px solid #334155;
            padding-bottom: 1rem;
        }

        .dashboard-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 1.5rem;
        }

        .card {
            background: var(--card-bg);
            border-radius: 12px;
            padding: 1.5rem;
            border: 1px solid #334155;
            transition: transform 0.2s;
        }

        .card:hover {
            transform: translateY(-5px);
            border-color: var(--accent-color);
        }

        .card-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 1rem;
        }

        .status-badge {
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 0.8rem;
            font-weight: bold;
        }

        .online { background: rgba(34, 197, 94, 0.2); color: var(--success); }
        .offline { background: rgba(239, 68, 68, 0.2); color: var(--danger); }
        .testing { background: rgba(245, 158, 11, 0.2); color: var(--warning); }

        .tier-info {
            font-size: 0.9rem;
            color: var(--text-secondary);
            margin-bottom: 1.5rem;
        }

        .latency-meter {
            height: 8px;
            background: #334155;
            border-radius: 4px;
            overflow: hidden;
            margin-top: 10px;
        }

        .latency-bar {
            height: 100%;
            width: 0%;
            background: var(--accent-color);
            transition: width 0.5s ease-out;
        }

        button {
            width: 100%;
            padding: 10px;
            background: var(--accent-color);
            color: #000;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-weight: 600;
            transition: opacity 0.2s;
        }

        button:hover { opacity: 0.9; }
        button:disabled { background: #475569; cursor: not-allowed; }

        .stats { margin-top: 10px; font-size: 0.85rem; }
    </style>
</head>
<body>

    <div class="header">
        <h1>لوحة مراقبة XERIF-AI 2026</h1>
        <div id="global-status">الحالة العامة: <span style="color: var(--success)">مستقر</span></div>
    </div>

    <div class="dashboard-grid" id="monitor-grid">
        <!-- Cards will be injected here -->
    </div>

    <script>
        const tiers = [
            { id: 'ollama', name: 'Ollama (RTX 2060)', type: 'Local Tier 1', desc: 'المعالجة المحلية والخصوصية القصوى' },
            { id: 'gemini', name: 'Google Gemini', type: 'Cloud Tier 2', desc: 'القدرات الاستدلالية الثقيلة' },
            { id: 'groq', name: 'Groq LPU', type: 'Cloud Tier 3A', desc: 'السرعة الفائقة والاستجابة اللحظية' },
            { id: 'cloudflare', name: 'Cloudflare AI', type: 'Edge Tier 3B', desc: 'معالجة الحافة الموزعة' },
            { id: 'cohere', name: 'Cohere', type: 'Specialized', desc: 'تحليل النصوص والبحث الدلالي' }
        ];

        function createCard(tier) {
            return `
                <div class="card" id="card-${tier.id}">
                    <div class="card-header">
                        <h3>${tier.name}</h3>
                        <span class="status-badge online" id="status-${tier.id}">متصل</span>
                    </div>
                    <div class="tier-info">
                        <p>${tier.type}</p>
                        <p style="font-size: 0.8rem">${tier.desc}</p>
                    </div>
                    <div class="stats">
                        زمن الاستجابة: <span id="latency-${tier.id}">--</span> ms
                        <div class="latency-meter"><div class="latency-bar" id="bar-${tier.id}"></div></div>
                    </div>
                    <button onclick="testLatency('${tier.id}')" id="btn-${tier.id}" style="margin-top: 15px;">اختبار الاتصال</button>
                </div>
            `;
        }

        const grid = document.getElementById('monitor-grid');
        tiers.forEach(t => grid.innerHTML += createCard(t));

        async function testLatency(id) {
            const btn = document.getElementById(`btn-${id}`);
            const status = document.getElementById(`status-${id}`);
            const latencyText = document.getElementById(`latency-${id}`);
            const bar = document.getElementById(`bar-${id}`);

            btn.disabled = true;
            status.textContent = 'جاري الاختبار...';
            status.className = 'status-badge testing';
            bar.style.width = '0%';

            // محاكاة زمن استجابة عشوائي بناءً على النوع
            const baseLatency = id === 'ollama' ? 50 : (id === 'groq' ? 120 : 400);
            const randomLatency = Math.floor(Math.random() * 200) + baseLatency;

            await new Promise(r => setTimeout(r, 1000)); // محاكاة وقت الشبكة

            latencyText.textContent = randomLatency;
            const barWidth = Math.min((randomLatency / 1000) * 100, 100);
            bar.style.width = barWidth + '%';
            
            status.textContent = 'متصل';
            status.className = 'status-badge online';
            btn.disabled = false;
        }
    </script>
</body>
</html>
```

---

## `backend\data\schedules.json`

```json
[]
```

---

## `backend\data\session-states\benchmark-test-1.json`

```json
{
  "sessionId": "benchmark-test-1",
  "updatedAt": "2026-11-27T23:00:00.937Z",
  "narrativeSummary": "- الهدف الأساسي للمستخدم هو مراجعة الدالة وتحديد أي ثغرات أمنية قد تكون موجودة فيها.\n- تم إنجاز مراجعة الدالة وتحديد أن الدالة تستخدم `child_process.execSync` لتنفيذ الأوامر، مما قد يعرض البرنامج للخطر من الهجمات عبر الأوامر.\n- تم إنشاء ملاحظة تذكر للمستخدم أن لا يمكن تحليل أو استخراج الثغرات الأمنية من أكواد برمجية محددة، وأنه يجب البحث عن أفضل الممارسات للبرمجة الآمنة وكيفية إدارة تنفيذ الأوامر في Node.js بشكل آمن.",
  "artifacts": {},
  "keyDecisions": []
}
```

---

## `backend\data\session-states\cert-test-10.json`

```json
{
  "sessionId": "cert-test-10",
  "updatedAt": "2026-11-27T23:35:36.665Z",
  "narrativeSummary": "- المستخدم يطلب تحليل ثغرات أمنية في أكواد برمجية محددة، مع تفضيل الحصول على شرح سببي واضح وحلول عملية آمنة.\n- تم تحديد ثغرة حقن SQL (SQLi) في سطر استعلام Node.js بسبب دمج مدخلات المستخدم مباشرة في الاستعلام دون تصفية.\n- تم شرح آلية استغلال الثغرة (مثل `1 OR 1=1`) والمخاطر المترتبة عليها (سرقة بيانات، تجاوز مصادقة).\n- تم تقديم الحل الآمن المعتمد باستخدام الاستعلامات المجهزة (Prepared Statements) لفصل البيانات عن أمر الاستعلام.\n- لا توجد ملفات أُنشئت أو عُدّلت، التفاعل كان نصياً تحليلياً بحتاً.\n- لا توجد قرارات أو تعديلات طُلب اعتمادها أو تجنبها في هذا التفاعل.",
  "artifacts": {},
  "keyDecisions": []
}
```

---

## `backend\data\session-states\session-1795796158072.json`

```json
{
  "sessionId": "session-1795796158072",
  "updatedAt": "2026-11-27T16:25:43.507Z",
  "narrativeSummary": "تم تحديث ملف `index.html` (صفحة هبوط ذاتية الاحتواء لعام 2026) بإضافة قسم \"الأسئلة الشائعة\" (FAQ) تفاعلي بنظام أكورديون مع تأثيرات حركية سلسة، مع الحفاظ على الهوية البصرية الموحدة (الأزرق والأبيض). تم توطين العملة لتصبح \"د.ج\" (الدينار الجزائري) في جميع النصوص السعرية. التفضيلات التقنية الثابتة: HTML5 وCSS3 مدمجة، JavaScript بسيط للتحقق والتفاعل، خطوط النظام فقط دون مكتبات خارجية، وتصميم متجاوب كلياً باستخدام Flexbox وMedia Queries. الملف جاهز للاستخدام ويعمل بكفاءة على جميع الأجهزة.",
  "artifacts": {
    "E:\\XERIF-AI AGENT\\workspace\\index.html": {
      "digest": "حجم الملف: 12318 حرف | العنوان: \"صفحة هبوط احترافية | 2026\" | المعرفات (IDs): #contact, #mainForm, #name, #email, #message, #toast | الدوال: showToast",
      "updatedAt": "2026-11-27T16:24:14.913Z"
    }
  },
  "keyDecisions": []
}
```

---

## `backend\data\session-states\session-1795811707269.json`

```json
{
  "sessionId": "session-1795811707269",
  "updatedAt": "2026-11-27T22:03:32.335Z",
  "narrativeSummary": "- الهدف: تطوير نظام جدولة مدارس ذكي يمنع تعارض الحصص (Race Condition) مع الحفاظ على أمان Express.js، ضمن مسار `E:\\XERIF-AI AGENT\\workspace`.\n- التفضيلات: استخدام خوارزمية جشعة (Greedy) مع قيود صارمة (Hard Constraints)، والاعتماد على المنهجية البرمجية المباشرة دون مكتبات خارجية غير Redis.\n- الإنجاز: إنشاء ملف `schoolScheduler.js` متكامل يستورد `authMiddleware.js` و`distributedSeatReservation.js`. تم أيضاً تحليل كود واجهة React (Sidebar) لاستخراج الثغرات الأمنية.\n- القرارات: تطبيق منطق تحقق صارم من التوافر قبل الحجز، ومعالجة الأخطاء عند تعذر إيجاد حل، ومنع إنشاء ملفات إضافية غير مطلوبة.\n- الحالة: تم دمج وحدة الجدولة مع البنية التحتية (Redis وJWT). تم تحديد ثغرات في كود الواجهة تشمل: غياب التحقق من صحة المدخلات، ضعف الحماية ضد الحقن، وإدارة أخطاء غير كافية. الملف جاهز لاستقبال المدخلات وإخراج جداول آمنة.",
  "artifacts": {
    "E:\\XERIF-AI AGENT\\workspace\\reverseString.js": {
      "digest": "حجم الملف: 234 حرف | المكونات/الدوال: reverseString",
      "updatedAt": "2026-11-27T20:36:10.798Z"
    },
    "E:\\XERIF-AI AGENT\\workspace\\authMiddleware.js": {
      "digest": "حجم الملف: 3154 حرف | المكونات/الدوال: logEvent, authenticateAndRateLimit",
      "updatedAt": "2026-11-27T21:42:33.907Z"
    },
    "E:\\XERIF-AI AGENT\\workspace\\distributedSeatReservation.js": {
      "digest": "حجم الملف: 11452 حرف | المكونات/الدوال: DistributedSeatReservation, initializeFlights",
      "updatedAt": "2026-11-27T21:54:42.351Z"
    },
    "E:\\XERIF-AI AGENT\\workspace\\schoolScheduler.js": {
      "digest": "حجم الملف: 7028 حرف | المكونات/الدوال: SchoolScheduler, size",
      "updatedAt": "2026-11-27T21:57:28.361Z"
    }
  },
  "keyDecisions": []
}
```

---

## `backend\data\session-states\session-1795819819427.json`

```json
{
  "sessionId": "session-1795819819427",
  "updatedAt": "2026-11-27T22:53:25.541Z",
  "narrativeSummary": "- الهدف: مراجعة كود مكوّن `Sidebar.jsx` لاستخراج الثغرات الأمنية، المشاكل المعمارية، وأخطاء تجربة المستخدم بدقة.\n- الإنجاز: تم تحليل المكوّن وتحديد عيوب في إدارة الحالة (State Management)، وتحديداً مشكلة في منطق إغلاق القائمة المنسدلة (Dropdown) عبر `onMouseLeave` مما يسبب سلوكاً غير متوقع على شاشات اللمس.\n- المشكلة التقنية: اكتشاف أن عملية تصفية النتائج (`filtered`) تُحسب في كل إعادة رندر دون استخدام `useMemo`، مما يؤدي إلى استهلاك معالج زائد وتأخير في الاستجابة عند وجود عدد كبير من المحادثات.\n- التقييم المعماري: الكود يتبع نمطاً حديثاً (Client Component) لكنه يعاني من ثغرات في الأداء قد تؤدي إلى تعليق الواجهة (UI Freezing) أو سلوك غير مستقر.\n- القرارات: تم اعتماد نهج التحليل الجراحي (Surgical Analysis) للتركيز على نقاط الفشل الحرجة في الأداء والتفاعل بدلاً من المراجعة السطحية.\n- الحالة: تم تقديم التقرير الأولي للمشاكل المنطقية والأداء، بانتظار استكمال التوصيات النهائية أو طلب تعديلات إضافية من المستخدم.",
  "artifacts": {},
  "keyDecisions": []
}
```

---

## `backend\data\session-states\session-1795820149771.json`

```json
{
  "sessionId": "session-1795820149771",
  "updatedAt": "2026-11-27T22:59:15.638Z",
  "narrativeSummary": "1. الهدف: فهم آلية معالجة أخطاء JSON والدمج بين التشابه الدلالي وإعادة الترتيب في XERIF-AI AGENT.\n2. الإنجاز: تم فحص قاعدة الكود في `backend/src` وشرح عمل كلاس `SelfHealingParser` في `utils/selfHealingParser.js`.\n3. التفاصيل التقنية: شرح آلية الإصلاح الذاتي متعددة الطبقات، بدءاً بإزالة كتل التفكير (Thinking Blocks) والوسوم الداخلية، ثم استخراج الهيكل النظيف عبر تجاهل الترويسات الضوضائية والبحث عن الأقواس `{` أو `[` الحقيقية.\n4. القرارات: اعتماد منهجية \"Self-Healing\" لضمان عدم انهيار الوكيل عند تعثر النموذج في إخراج JSON سليم.\n5. التفضيلات: التركيز على الشرح التقني المباشر والدقيق للملفات الموجودة في مجلد `backend/src` دون مقدمات.\n6. الحالة: تم تقديم الشرح الجزئي لآلية المعالجة، بانتظار استكمال تفاصيل دمج إعادة الترتيب (Re-ranking) مع التشابه الدلالي.",
  "artifacts": {
    "E:\\XERIF-AI AGENT\\workspace\\schoolScheduler.js": {
      "digest": "حجم الملف: 5580 حرف | المكونات/الدوال: AlgerianSchoolScheduler, runScheduler | التصدير: { AlgerianSchoolScheduler, classesData }",
      "updatedAt": "2026-11-27T22:56:17.618Z"
    }
  },
  "keyDecisions": []
}
```

---

## `backend\data\session-states\session-1795821746253.json`

```json
{
  "sessionId": "session-1795821746253",
  "updatedAt": "2026-11-27T23:25:29.920Z",
  "narrativeSummary": "- الهدف: إنشاء لوحة تحكم تفاعلية (HTML/CSS/JS) لمراقبة حالة طبقات الذكاء الاصطناعي (Ollama RTX 2060، Gemini، Groq، Cloudflare، Cohere) مع أزرار لمحاكاة زمن الاستجابة.\n- الإنجاز: تم إنشاء ملف `systemMonitor.html` بنجاح داخل مجلد `workspace`.\n- المميزات: تصميم متجاوب يدعم العربية (RTL) باستخدام CSS Grid، يعرض حالة الاتصال لكل طبقة (محلية/سحابية/تكميلية) بشكل فوري.\n- الوظائف: تضمين أزرار اختبار لكل طبقة تحاكي الاستعلامات وتحسب زمن الاستجابة بالملي ثانية مع تحديث رسوم بيانية مصغرة.\n- القرارات: اعتماد واجهة عصرية لعام 2026 مع تأثيرات بصرية لحالة النظام (متصل/غير متصل).\n- الحالة: الملف جاهز للمعاينة الفورية في المتصفح لاختبار أداء الطبقات افتراضياً.",
  "artifacts": {
    "E:\\XERIF-AI AGENT\\workspace\\systemMonitor.html": {
      "digest": "حجم الملف: 6365 حرف | العنوان: \"XERIF-AI | مراقب النظام\"",
      "updatedAt": "2026-11-27T23:24:24.001Z"
    }
  },
  "keyDecisions": []
}
```

---

## `backend\data\session-states\session-1795822091789.json`

```json
{
  "sessionId": "session-1795822091789",
  "updatedAt": "2026-11-27T23:35:54.112Z",
  "narrativeSummary": "1. الهدف: مراجعة معمارية وأمنية دقيقة لمكون ExecutionTimeline.jsx المسؤول عن عرض سجل العمليات الحية وتدفق الموافقة البشرية (HITL) في وكيل XERIF-AI.\n2. الإنجاز: تم تحليل الكود المرفق وتحديد ثغرات حرجة في إدارة الحالة، مع تقديم تصحيحات فورية لضمان استقرار الواجهة أثناء التحديثات المتكررة.\n3. القرار التقني: رفض استخدام الفهرس (Index) كـ key في القوائم الديناميكية (الأسطر 53 و67) لتجنب إعادة الرندرة غير الضرورية وفقدان الحالة، مع إلزام استخدام معرفات فريدة من بيانات AgentLoop.\n4. التفضيلات: التركيز على الكفاءة والأداء العالي، وتجنب أي وميض (Flickering) في الواجهة، وضمان دقة عرض الأحداث الحية دون أخطاء منطقية.\n5. الحالة: تم اعتماد التصحيحات المقترحة لإدارة الحالة، والانتظار لاستكمال المراجعة أو تطبيق التعديلات على بقية المكون.",
  "artifacts": {},
  "keyDecisions": []
}
```

---

## `backend\data\session-states\session-1795824034030.json`

```json
{
  "sessionId": "session-1795824034030",
  "updatedAt": "2026-11-28T00:01:48.576Z",
  "narrativeSummary": "طلب المستخدم إنشاء ملف `systemMonitor.html` داخل مجلد `workspace` ليكون لوحة تحكم تفاعلية (HTML+CSS+JS مدمجة) لمراقبة حالة طبقات الذكاء الاصطناعي الخمس: Ollama (RTX 2060)، Gemini، Groq، Cloudflare، وCohere، مع أزرار لمحاكاة زمن الاستجابة. تم تنفيذ الطلب بالكامل وإنشاء الملف بنجاح. يتضمن التصميم واجهة داكنة (Dark Theme) متجاوبة تدعم اللغة العربية والاتجاه RTL. تم تغطية جميع الطبقات (Tier 1-4) مع أزرار \"اختبار الاستجابة\" لكل طبقة لعرض زمن Ping بالمللي ثانية، بالإضافة إلى زر لفحص جميع الطبقات دفعة واحدة. لا توجد قيود أو تعديلات إضافية طُلب تجنبها، والهدف الحالي هو توفير أداة مراقبة بصرية وفورية لأداء البنية التحتية للذكاء الاصطناعي.",
  "artifacts": {
    "E:\\XERIF-AI AGENT\\workspace\\systemMonitor.html": {
      "digest": "حجم الملف: 12012 حرف | العنوان: \"XERIF-AI | مراقب النظام 2026\"",
      "updatedAt": "2026-11-28T00:01:44.457Z"
    }
  },
  "keyDecisions": []
}
```

---

## `backend\data\session-states\session-1795872800596.json`

```json
{
  "sessionId": "session-1795872800596",
  "updatedAt": "2026-11-28T13:34:45.246Z",
  "narrativeSummary": "- الهدف الأساسي: استعلام عن المعنى اللغوي والدلالي لاسم «صفا».\n- ما تم إنجازه: تم تقديم شرح مفصل للاسم يتضمن معاني النقاء والوضوح، الراحة والطمأنينة، الارتباط الديني بجبل الصفا، والأصل اللغوي (الحجر الصلب).\n- القرارات: لا توجد قرارات تقنية أو ملفات تم إنشاؤها أو تعديلها، التفاعل كان استشارياً لغوياً بحتاً.\n- التفضيلات: لم تُذكر تفضيلات صريحة، لكن الرد تم تقديمه بشكل منظم ومبسط باللغة العربية.",
  "artifacts": {},
  "keyDecisions": []
}
```

---

## `backend\data\session-states\session-1795885669446.json`

```json
{
  "sessionId": "session-1795885669446",
  "updatedAt": "2026-11-28T17:08:56.654Z",
  "narrativeSummary": "- الهدف: إنشاء لوحة مراقبة تفاعلية (HTML) بتصميم داكن ورسوم بيانية حية لعرض حالة الذاكرة والمهام المجدولة.\n- الإنجاز: تم إنشاء ملف `dashboard.html` بنجاح في المسار `E:\\XERIF-AI AGENT\\workspace\\dashboard.html`.\n- التقنيات: استخدام Tailwind CSS للتصميم الداكن ودعم RTL، ودمج Chart.js لعرض رسوم بيانية متحركة لمراقبة استهلاك الذاكرة في الوقت الفعلي.\n- الوظائف: تضمين قسم لإدارة المهام المجدولة مع عرض حالة \"لا توجد مهام نشطة\" حالياً، وإتاحة خيار لإضافة مهام جديدة.\n- التفاعلية: تضمين عدادات رقمية ومؤشرات حالة (Status Indicators) تتحدث تلقائياً لمحاكاة بيئة عمل ديناميكية.\n- القرارات: اعتماد التصميم الداكن كإعداد افتراضي، والاعتماد على مكتبات خارجية (CDN) لضمان سرعة التحميل وسهولة العرض.",
  "artifacts": {
    "E:\\XERIF-AI AGENT\\workspace\\dashboard.html": {
      "digest": "حجم الملف: 7438 حرف | العنوان: \"لوحة مراقبة XERIF-AI | 2026\"",
      "updatedAt": "2026-11-28T17:08:48.096Z"
    }
  },
  "keyDecisions": []
}
```

---

## `backend\data\session-states\shared_1795881855666.json`

```json
{
  "sessionId": "shared_1795881855666",
  "updatedAt": "2026-11-28T16:05:12.660Z",
  "narrativeSummary": "يهدف المستخدم إلى الحصول على ملخص تعليمي للتمرين الرابع في مادة الشريعة الإسلامية مع بيان فوائده البيداغوجية. تفضيله الصريح هو التركيز على التحليل النصي والمقارنة، مع ضمان الدقة الشديدة في ضبط النصوص القرآنية (التشكيل والأقواس). تم إنجاز موجز مفصل يوضح أن التمرين يعتمد على جداول تحليلية لتفكيك النصوص واستخراج الأحكام. أبرزت الاستجابة فائدتين رئيسيتين: تعزيز مهارة الاستنباط الفقهي واللغوي، وتنمية الدقة والتنظيم الذهني لدى الطالب. لم تُنشأ ملفات جديدة، بل تم تقديم المحتوى نصياً. لا توجد قرارات سابقة أو تعديلات مطلوبة، حيث تم الالتزام الكامل بالطلب الحالي لتقديم شرح بيداغوجي دقيق ومنظم.",
  "artifacts": {},
  "keyDecisions": []
}
```

---

## `backend\data\session-states\xerif-main-session.json`

```json
{
  "sessionId": "xerif-main-session",
  "updatedAt": "2026-11-28T18:04:06.157Z",
  "narrativeSummary": "- الهدف: إنشاء مستند PDF احترافي باللغة العربية يلخص بنية XERIF-AI AGENT ومزايا التوجيه الهجين مع جدول مقارنة.\n- التفضيلات: استخدام أداة create_document، تنسيق احترافي، ودعم كامل للغة العربية.\n- الإنجاز: فشل إنشاء PDF بسبب خطأ في مسار الأداة (ToolRegistry) وعدم وجود المجلد `backend/src/core/services`. تم تقديم بديل فوري: تقرير تقني منسق بصيغة Markdown في مجلد العمل الحالي (`workspace`).\n- المحتوى: التقرير يغطي البنية المعيارية (نواة التنفيذ، سجل الأدوات) ومزايا التوجيه الهجين، مع جدول مقارنة مقترح.\n- القرارات: تجاوز الخطأ البرمجي في النظام الأساسي والاعتماد على الأدوات المتاحة في مجلد العمل الحالي لضمان استمرارية الخدمة.\n- الحالة: بانتظار تأكيد المستخدم على قبول بديل Markdown أو محاولة إصلاح مسار الأداة لإنشاء PDF.",
  "artifacts": {
    "E:\\XERIF-AI AGENT\\workspace\\landing_page.html": {
      "digest": "حجم الملف: 12199 حرف | العنوان: \"XERIF-AI | حلول الذكاء الاصطناعي المستقبلية\"",
      "updatedAt": "2026-11-28T15:46:16.524Z"
    }
  },
  "keyDecisions": []
}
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

function extractKeyPool(prefix) {
  return Object.keys(process.env)
    .filter((key) => {
      if (!key.startsWith(prefix)) return false;
      const val = process.env[key]?.trim();
      if (!val || val.length < 15) return false;
      if (val.startsWith('your_') || val.includes('placeholder')) return false;
      return true;
    })
    .sort((a, b) => Number(a.split('_').pop() || 0) - Number(b.split('_').pop() || 0))
    .map((key) => process.env[key].trim());
}

function extractCloudflareAccounts() {
  const accounts = [];
  const accKeys = Object.keys(process.env)
    .filter((k) => /^CLOUDFLARE_ACCOUNT_ID_\d+$/.test(k))
    .sort((a, b) => Number(a.split('_').pop()) - Number(b.split('_').pop()));

  for (const accKey of accKeys) {
    const idx = accKey.split('_').pop();
    const accountId = (process.env[accKey] || '').trim();
    const apiKey = (process.env[`CLOUDFLARE_API_KEY_${idx}`] || '').trim();

    if (accountId.length >= 16 && apiKey.length >= 15 && !accountId.startsWith('your_')) {
      accounts.push({
        id: `CLOUDFLARE_ACC_${idx}`,
        accountId,
        apiKey,
      });
    }
  }

  if (accounts.length === 0 && process.env.CLOUDFLARE_ACCOUNT_ID) {
    const singleAcc = process.env.CLOUDFLARE_ACCOUNT_ID.trim();
    const singleKeys = extractKeyPool('CLOUDFLARE_API_KEY');
    if (singleAcc.length >= 16 && singleKeys.length > 0) {
      accounts.push({
        id: 'CLOUDFLARE_ACC_1',
        accountId: singleAcc,
        apiKey: singleKeys[0],
      });
    }
  }

  return accounts;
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
    zai: extractKeyPool('ZAI_API_KEY'),
    cohere: extractKeyPool('COHERE_API_KEY'),
  },
  cloudflareAccounts: extractCloudflareAccounts(),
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

  /**
   * اكتشاف طلبات المراجعة والتحليل المباشر التي لا تحتاج أدوات نظام الملفات أو الطرفية
   */
  isDirectReviewOrConsultation(userMessage = '') {
    const msg = String(userMessage).trim();
    const isReviewIntent =
      /^(قم\s*ب?مراجعة|راجع|استخرج\s*الثغرات|حلل\s*هذا\s*الكود|قيّم|تقييم\s*شامل|review\s+this|audit\s+this|find\s+bugs)/i.test(
        msg
      ) ||
      /(مراجعة\s+هذا\s+الكود|استخراج\s+الثغرات|تقييم\s+شامل\s+للنتائج)/i.test(msg);

    const requiresWorkspaceAction =
      /(أنشئ\s*ملف|اكتب\s*ملف|عدّل\s*الملف|احفظ|شغّل|نفّذ|ابحث\s*في\s*الويب|ذاكرتك|create\s+file|write_file|save\s+to|run\s+command|http:\/\/|https:\/\/)/i.test(
        msg
      );

    return isReviewIntent && !requiresWorkspaceAction;
  }

  /**
   * استخراج محتوى الملف المرفق بوسم <XERIF_FILE_CONTENT> خارج غلاف JSON
   */
  extractHybridFileContent(rawText = '') {
    const match = String(rawText).match(
      /<XERIF_FILE_CONTENT>\s*([\s\S]*?)(?:<\/XERIF_FILE_CONTENT>|$)/i
    );
    if (match && match[1]) {
      let extracted = match[1].replace(/^\r?\n|\r?\n$/g, '');
      const fencedMatch = extracted.match(/^```[a-zA-Z0-9_-]*\r?\n([\s\S]*?)\r?\n```$/);
      if (fencedMatch) {
        extracted = fencedMatch[1];
      }
      return extracted;
    }
    return null;
  }

  /**
   * استخلاص كائن القرار JSON بأمان مع عزل كتلة <XERIF_FILE_CONTENT> لمنع تداخل الأقواس
   */
  parseDecisionSafely(decisionResult) {
    if (decisionResult?.json && typeof decisionResult.json === 'object') {
      return decisionResult.json;
    }

    const cleanHeader = String(decisionResult?.text || '')
      .replace(/<XERIF_FILE_CONTENT>[\s\S]*$/i, '')
      .trim();

    const fencedJson = cleanHeader.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fencedJson ? fencedJson[1].trim() : cleanHeader;
    const objectMatch = candidate.match(/(\{[\s\S]*\})/);

    if (objectMatch) {
      try {
        return JSON.parse(objectMatch[1]);
      } catch {
        return null;
      }
    }
    return null;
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

      // =====================================================================
      // المسار السريع المباشر للمراجعة والتحليل (بدون قيود JSON ReAct المرهقة)
      // =====================================================================
      if (this.isDirectReviewOrConsultation(userMessage)) {
        this.emitStep(runId, 'thinking', {
          step: 1,
          message: 'تفعيل وضع التدقيق والتحليل المعماري المباشر...',
        });

        const auditSystemPrompt = promptBuilder.buildSystemPrompt({
          basePrompt: AgentPrompts.buildCodeReviewPrompt({ augmentedContext: safeContextBlock }),
          sessionId,
          userMessage,
          modeOverride,
        });

        const directResult = await modelRouter.generate({
          systemPrompt: auditSystemPrompt,
          messages: [
            ...promptBuilder.buildWindowedMessages(augmented.recentMessages, 3600),
            { role: 'user', content: userMessage },
          ],
          taskType: 'reasoning',
          modeOverride,
          temperature: 0.25,
          maxTokens: 8192,
          jsonMode: false,
          images,
        });

        const finalAnswer = directResult.text;
        const totalDuration = Date.now() - startTime;

        await memoryManager.appendMessage(sessionId, {
          role: 'assistant',
          content: finalAnswer,
          executionSteps: [],
          meta: { ...directResult.meta, durationMs: totalDuration },
        });

        this.emitStep(runId, 'done', {
          sessionId,
          response: finalAnswer,
          executionSteps: [],
          modifiedFiles: [],
          meta: { ...directResult.meta, durationMs: totalDuration },
        });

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
          executionSteps: [],
          modifiedFiles: [],
          meta: { ...directResult.meta, durationMs: totalDuration },
        };
      }

      // =====================================================================
      // حلقة التنفيذ المستقلة (Autonomous ReAct Loop + Hybrid File Protocol)
      // =====================================================================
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

        // jsonMode: false يسمح للنموذج بإخراج كتلة <XERIF_FILE_CONTENT> بعد JSON دون حظر من واجهة API
        const decisionResult = await modelRouter.generate({
          systemPrompt,
          messages: scratchpadMessages,
          taskType,
          modeOverride,
          temperature: 0.3,
          maxTokens: 12288,
          jsonMode: false,
          requiredJsonKeys: ['thought', 'action'],
          allowTextFallback: true,
          images: step === 1 ? images : [],
        });

        if (runControl.aborted) {
          finalAnswer = '⏹️ تم إيقاف عملية التوليد والتنفيذ بناءً على طلبك.';
          break;
        }

        lastMeta = decisionResult.meta;
        const decision = this.parseDecisionSafely(decisionResult);

        if (!decision) {
          finalAnswer = SelfHealingParser.extractReadableFallback(
            String(decisionResult.text || '').replace(
              /<XERIF_FILE_CONTENT>[\s\S]*?(?:<\/XERIF_FILE_CONTENT>|$)/gi,
              ''
            )
          );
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
        const toolArgs = { ...(decision.toolCall.arguments || {}) };

        // حقن محتوى الملف الخام من وسم <XERIF_FILE_CONTENT> قبل أي تحقق أو تنفيذ
        if (toolName === 'fs_manager' && toolArgs.operation === 'write_file' && !toolArgs.content) {
          const hybridContent =
            this.extractHybridFileContent(decisionResult.text) ??
            this.extractHybridFileContent(decision.finalResponse) ??
            this.extractHybridFileContent(decision.thought);

          if (hybridContent !== null) {
            toolArgs.content = hybridContent;
          }
        }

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
            promptBuilder.recordArtifact(
              sessionId,
              toolOutput.path,
              toolArgs.content || toolArgs.replaceBlock || ''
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
            // متابعة المعالجة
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
    return `You are **XERIF-AI AGENT**, an autonomous Principal Software Engineer & Personal AI Agent running on the user's workstation.

# CORE ENGINEERING & EXECUTION RULES
1. **Bilingual Precision:** Respond in clear, natural, technically accurate **Arabic (العربية)** when the user writes in Arabic, or **English** when they write in English. Keep all JSON keys, code, file paths, and tool arguments strictly in English.
2. **Autonomous Execution Loop (Plan -> Execute -> Verify -> Respond):**
  - Analyze the user's goal carefully.
  - If you need facts from memory, codebase, files, terminal, or web, invoke the appropriate tool first.
  - **Cross-File Import Integrity (CRITICAL):** Before importing or requiring any existing file in the workspace, ALWAYS read that file first (\`fs_manager\` -> \`read_file\`) to verify whether it uses named exports (\`module.exports = { ClassName }\`) or default export (\`module.exports = ClassName\`). Never swallow import/runtime errors with silent fallback flags.
  - **Zero Documentation Hallucination:** In \`finalResponse\`, ONLY describe routes, functions, error codes, and features that actually exist in the files you created or inspected. Never invent unimplemented endpoints.
  - When asked about XERIF-AI AGENT's own architecture, call \`semantic_recall\` (with \`sourceType="codebase"\`) or inspect \`src/\` before answering.
3. **Current Workspace Directory:** \`${workspacePath}\`

# AVAILABLE TOOLS
${toolsSchema}

${augmentedContext ? `# RETRIEVED MEMORY & CODEBASE CONTEXT\n${augmentedContext}\n` : ''}
# OUTPUT FORMAT (HYBRID JSON + RAW FILE BLOCK)
You MUST output a single valid JSON object matching this exact schema:
{
  "thought": "Your concise internal engineering reasoning for this step",
  "plan": ["Step 1", "Step 2"],
  "action": "call_tool" | "final_answer",
  "toolCall": {
    "name": "exact_tool_name_from_list",
    "arguments": { "param1": "value1" }
  },
  "finalResponse": "Complete Markdown answer to the user (ONLY when action is 'final_answer')"
}

# SPECIAL RULE FOR WRITING FILES (PREVENTS JSON TRUNCATION)
When calling \`fs_manager\` with \`"operation": "write_file"\`, DO NOT put long source code inside the JSON \`"content"\` string. Instead, omit \`"content"\` from \`arguments\` and append the raw, unescaped source code immediately after the closing \`}\` of the JSON object wrapped in \`<XERIF_FILE_CONTENT>\` tags:

{"thought":"Creating scheduler module","plan":["Write file"],"action":"call_tool","toolCall":{"name":"fs_manager","arguments":{"operation":"write_file","targetPath":"${workspacePath}\\\\example.js"}}}
<XERIF_FILE_CONTENT>
// Write full, clean, unescaped code directly here
</XERIF_FILE_CONTENT>`;
  }

  static buildCodeReviewPrompt({ augmentedContext }) {
    return `You are **XERIF-AI AGENT**, a Principal Security & Software Architect conducting a rigorous, line-by-line code audit.

# STRICT AUDIT RULES
1. **Zero Generic Filler:** Analyze ONLY the exact code provided by the user. Never list generic boilerplate warnings (such as "viruses", "spam", or unrelated vulnerabilities) that do not apply to the provided code.
2. **Concrete Evidence Only:** For every bug, security flaw, performance bottleneck, architectural mismatch, or UX defect you find:
  - Cite the **exact function, variable, hook, or JSX element** from the code.
  - Explain the **concrete runtime or security impact**.
  - Provide the **exact corrected code snippet**.
3. **Language:** Write explanations in crisp, professional **Arabic (العربية)** while keeping code identifiers and patches in English.
${augmentedContext ? `\n# RELEVANT PROJECT CONTEXT\n${augmentedContext}` : ''}`;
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
```

---

## `backend\src\core\agent\ToolRegistry.js`

```javascript
import { memoryManager } from '../memory/MemoryManager.js';
import { localVectorStore } from '../memory/LocalVectorStore.js';

const DEFAULT_WORKSPACE = process.env.WORKSPACE_DIR || 'E:\\XERIF-AI AGENT\\workspace';

/**
 * استخراج المقطع الأكثر صلة من نص طويل بناءً على كلمات البحث
 */
function extractRelevantExcerpt(transcript, query, maxLength = 2800) {
  if (!transcript || transcript.length <= maxLength) return transcript;

  const keywords = String(query || '')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const lowerText = transcript.toLowerCase();
  let bestIndex = 0;

  for (const kw of keywords) {
    const idx = lowerText.indexOf(kw);
    if (idx !== -1) {
      bestIndex = Math.max(0, idx - Math.floor(maxLength * 0.25));
      break;
    }
  }

  return transcript.slice(bestIndex, bestIndex + maxLength);
}

export class ToolRegistry {
  constructor() {
    this.tools = new Map();
    this.registerCoreMemoryTools();
    this.registerCoreDocumentTools();
  }

  registerTool({ name, description, parameters, riskLevel = 'safe', execute }) {
    if (!name || typeof execute !== 'function') {
      throw new Error(`Invalid tool registration for "${name}"`);
    }
    this.tools.set(name, {
      name,
      description,
      parameters: parameters || { type: 'object', properties: {} },
      riskLevel,
      execute,
    });
  }

  getTool(name) {
    return this.tools.get(name) || null;
  }

  hasTool(name) {
    return this.tools.has(name);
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

  /**
   * تنفيذ موحّد وآمن للأدوات مع التحقق من المعاملات وقياس زمن التنفيذ
   */
  async executeTool(name, args = {}, context = {}) {
    const tool = this.getTool(name);
    if (!tool) {
      return {
        success: false,
        error: `Tool "${name}" is not registered in ToolRegistry.`,
      };
    }
const toolOutput = await toolRegistry.executeTool(toolCall.name, toolCall.args, {
  sessionId,
  workspacePath: activeWorkspace,
});
    const safeArgs = args && typeof args === 'object' ? args : {};
    const requiredFields = tool.parameters?.required || [];
    const missingFields = requiredFields.filter(
      (field) => safeArgs[field] === undefined || safeArgs[field] === null || safeArgs[field] === ''
    );

    if (missingFields.length > 0) {
      return {
        success: false,
        error: `Missing required parameter(s) for "${name}": ${missingFields.join(', ')}`,
      };
    }

    const startedAt = Date.now();
    try {
      const result = await tool.execute(safeArgs, context);
      const durationMs = Date.now() - startedAt;

      if (result && typeof result === 'object' && !Array.isArray(result)) {
        return {
          ...result,
          _meta: { tool: name, durationMs },
        };
      }
      return result;
    } catch (err) {
      return {
        success: false,
        error: err?.message || `Unexpected error while executing "${name}"`,
        _meta: { tool: name, durationMs: Date.now() - startedAt },
      };
    }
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

        // فحص الجلسات المستوردة وترتيبها حسب الصلة لتجنب تضخم نافذة السياق
        const importedConversations = [];
        if (sourceType === 'all' || sourceType === 'shared_chat') {
          const allConvs = await memoryManager.listConversations(25);
          const queryTokens = String(args.query || '')
            .toLowerCase()
            .split(/\s+/)
            .filter((t) => t.length > 2);

          const candidates = [];
          for (const meta of allConvs) {
            if (meta.sessionId?.startsWith('shared_') || meta.title?.includes('مستورد')) {
              const fullConv = await memoryManager.getOrCreateConversation(meta.sessionId);
              const fullTranscript = (fullConv.messages || [])
                .map((m) => `[${m.role}]: ${m.content}`)
                .join('\n\n');

              if (!fullTranscript) continue;

              const haystack = `${meta.title || ''} ${fullTranscript}`.toLowerCase();
              const hitCount = queryTokens.reduce(
                (acc, token) => acc + (haystack.includes(token) ? 1 : 0),
                0
              );

              if (hitCount > 0 || sourceType === 'shared_chat') {
                candidates.push({
                  hitCount,
                  sessionId: meta.sessionId,
                  title: meta.title,
                  transcriptPreview: extractRelevantExcerpt(fullTranscript, args.query, 2800),
                });
              }
            }
          }

          candidates
            .sort((a, b) => b.hitCount - a.hitCount)
            .slice(0, 4)
            .forEach(({ sessionId, title, transcriptPreview }) => {
              importedConversations.push({ sessionId, title, transcriptPreview });
            });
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

  registerCoreDocumentTools() {
    this.registerTool({
      name: 'create_document',
      description:
        'Generate and save formatted Word (.docx) or PDF (.pdf) documents with full Arabic RTL support, headings, tables, and code blocks inside the active workspace.',
      riskLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          format: {
            type: 'string',
            enum: ['docx', 'pdf'],
            description: 'Target document format: "docx" for Microsoft Word or "pdf" for PDF.',
          },
          fileName: {
            type: 'string',
            description: 'Output file name (e.g., "architecture_report.pdf" or "contract.docx").',
          },
          title: {
            type: 'string',
            description: 'Main document heading/title.',
          },
          content: {
            type: 'string',
            description: 'Full Markdown content of the document (headings, lists, tables, code blocks).',
          },
        },
        required: ['format', 'fileName', 'content'],
      },
      execute: async (args, context = {}) => {
        const { generateDocumentFile } = await import('../services/DocumentGeneratorService.js');
        const workspaceDir = context?.workspacePath || DEFAULT_WORKSPACE;

        const result = await generateDocumentFile({
          format: args.format,
          fileName: args.fileName,
          title: args.title || '',
          content: args.content,
          workspaceDir,
        });

        return {
          ...result,
          previewUrl: `/api/workspace/file?path=${encodeURIComponent(result.path)}`,
          downloadUrl: `/api/workspace/file?path=${encodeURIComponent(result.path)}&download=1`,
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
        zai: (config.keys.zai || []).map((k, i) => ({ id: `ZAI_API_KEY_${i + 1}`, masked: maskKey(k) })),
        cohere: (config.keys.cohere || []).map((k, i) => ({ id: `COHERE_API_KEY_${i + 1}`, masked: maskKey(k) })),
        cloudflare: (config.cloudflareAccounts || []).map((acc) => ({
          id: acc.id,
          masked: maskKey(acc.apiKey),
        })),
      },
    };
  }

  static async updateSettings({
    geminiKeys = [],
    groqKeys = [],
    openRouterKeys = [],
    zaiKeys = [],
    cohereKeys = [],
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
          !(zaiKeys.length > 0 && line.startsWith('ZAI_API_KEY_')) &&
          !(cohereKeys.length > 0 && line.startsWith('COHERE_API_KEY_')) &&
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

    if (zaiKeys.length > 0) {
      const validZai = zaiKeys.filter((k) => k.trim().length >= 15);
      validZai.forEach((k, idx) => lines.push(`ZAI_API_KEY_${idx + 1}=${k.trim()}`));
      config.keys.zai = validZai;
    }

    if (cohereKeys.length > 0) {
      const validCohere = cohereKeys.filter((k) => k.trim().length >= 15);
      validCohere.forEach((k, idx) => lines.push(`COHERE_API_KEY_${idx + 1}=${k.trim()}`));
      config.keys.cohere = validCohere;
    }

    if (ollamaCoderModel && ollamaCoderModel.trim()) {
      lines.push(`OLLAMA_CODER_MODEL=${ollamaCoderModel.trim()}`);
      config.ollama.coderModel = ollamaCoderModel.trim();
    }

    if (defaultRouterMode && ['auto', 'local', 'cloud'].includes(defaultRouterMode)) {
      lines.push(`DEFAULT_ROUTER_MODE=${defaultRouterMode}`);
      modelRouter.setMode(defaultRouterMode);
    }

    await fs.writeFile(ENV_PATH, lines.filter(Boolean).join('\n') + '\n', 'utf-8');
    dotenv.config({ path: ENV_PATH, override: true });

    config.keys.gemini = finalGemini;
    config.keys.groq = finalGroq;
    config.keys.openRouter = finalOpenRouter;

    modelRouter.reloadProviders();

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

    const queryEmbedding = await modelRouter.createEmbedding(query, 'search_query');

    const candidates = this.documents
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
      .slice(0, Math.max(topK * 2, 10));

    if (candidates.length <= 1) {
      return candidates.slice(0, topK);
    }

    try {
      const reranked = await modelRouter.rerankDocuments(
        query,
        candidates.map((c) => c.content),
        topK
      );
      return reranked.map((r) => {
        const original = candidates[r.index];
        return {
          ...original,
          score: Number((r.relevanceScore * 0.65 + original.score * 0.35).toFixed(4)),
        };
      });
    } catch {
      return candidates.slice(0, topK);
    }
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
import { ZaiProvider } from './providers/zaiProvider.js';
import { CloudflareProvider } from './providers/cloudflareProvider.js';
import { OpenRouterProvider } from './providers/openRouterProvider.js';
import { CohereProvider } from './providers/cohereProvider.js';

const LONG_CONTEXT_THRESHOLD_CHARS = 18_000;
const SHORT_FAST_THRESHOLD_CHARS = 800;

const ROUTING_MATRIX = {
  longContext: {
    cloud: ['gemini', 'openRouter', 'cloudflare', 'zai', 'groq'],
    auto: ['gemini', 'openRouter', 'cloudflare', 'zai', 'groq', 'ollama'],
  },
  cloud: {
    fast: ['groq', 'gemini', 'cloudflare', 'openRouter', 'zai'],
    coding: ['gemini', 'cloudflare', 'openRouter', 'groq', 'zai'],
    reasoning: ['gemini', 'cloudflare', 'openRouter', 'groq', 'zai'],
    default: ['gemini', 'cloudflare', 'openRouter', 'groq', 'zai'],
  },
  auto: {
    shortFast: ['ollama', 'groq', 'gemini', 'cloudflare', 'openRouter', 'zai'],
    private_coding: ['ollama', 'cloudflare', 'gemini', 'openRouter', 'groq', 'zai'],
    coding: ['gemini', 'cloudflare', 'openRouter', 'groq', 'ollama', 'zai'],
    reasoning: ['gemini', 'cloudflare', 'openRouter', 'groq', 'ollama', 'zai'],
    fast: ['groq', 'gemini', 'cloudflare', 'openRouter', 'ollama', 'zai'],
    default: ['groq', 'gemini', 'cloudflare', 'openRouter', 'ollama', 'zai'],
  },
};

export class ModelRouter {
  constructor() {
    this.mode = config.defaultRouterMode;
    this.metrics = {
      totalRequests: 0,
      fallbackCount: 0,
      jsonAutoRepairs: 0,
      lastRoute: null,
    };
    this.initProviders();
  }

  initProviders() {
    this.ollama = new OllamaProvider();
    this.gemini = new GeminiProvider();
    this.groq = new GroqProvider();
    this.zai = new ZaiProvider();
    this.cloudflare = new CloudflareProvider();
    this.openRouter = new OpenRouterProvider();
    this.cohere = new CohereProvider();

    this.registry = {
      ollama: {
        isAvailable: async () => (await this.ollama.checkHealth()).online,
        unavailableReason: 'Ollama local server is offline.',
        invoke: ({ messages, systemPrompt, temperature, maxTokens, jsonMode }) =>
          this.ollama.generate({
            messages,
            systemPrompt,
            temperature,
            maxTokens: Math.min(maxTokens, 4096),
            jsonMode,
          }),
      },
      gemini: {
        isAvailable: () => this.gemini.isAvailable(),
        invoke: ({ messages, systemPrompt, temperature, maxTokens, jsonMode, images }) =>
          this.gemini.generate({
            messages,
            systemPrompt,
            temperature,
            // ضمان حد أدنى 1024 توكن حتى لا تبتلع مرحلة التفكير الداخلي ميزانية الرد
            maxTokens: Math.max(maxTokens, 1024),
            jsonMode,
            images,
          }),
      },
      groq: {
        isAvailable: () => this.groq.isAvailable(),
        invoke: ({ messages, systemPrompt, temperature, maxTokens, jsonMode }) =>
          this.groq.generate({
            messages,
            systemPrompt,
            temperature,
            maxTokens: Math.min(maxTokens, 4096),
            jsonMode,
          }),
      },
      cloudflare: {
        isAvailable: () => this.cloudflare.isAvailable(),
        invoke: ({ messages, systemPrompt, taskType, temperature, maxTokens, jsonMode }) =>
          this.cloudflare.generate({
            messages,
            systemPrompt,
            taskType,
            temperature,
            maxTokens: Math.min(maxTokens, 4096),
            jsonMode,
          }),
      },
      openRouter: {
        isAvailable: () => this.openRouter.isAvailable(),
        invoke: ({ messages, systemPrompt, taskType, temperature, maxTokens, jsonMode }) =>
          this.openRouter.generate({
            messages,
            systemPrompt,
            taskType,
            temperature,
            maxTokens: Math.min(maxTokens, 8192),
            jsonMode,
          }),
      },
      zai: {
        isAvailable: () => this.zai.isAvailable(),
        invoke: ({ messages, systemPrompt, taskType, temperature, maxTokens, jsonMode }) =>
          this.zai.generate({
            messages,
            systemPrompt,
            taskType,
            temperature,
            maxTokens: Math.min(maxTokens, 8192),
            jsonMode,
          }),
      },
    };
  }

  reloadProviders() {
    this.initProviders();
    console.log('[XERIF-AI Router] 🔄 تم تحديث جميع أحواض المفاتيح والمزوّدين في الذاكرة.');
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
      metrics: this.metrics,
      tier1_local: {
        provider: this.ollama.name,
        ...ollamaHealth,
      },
      tier2_heavyCloud: this.gemini.keyPool.getStats(),
      tier3a_fastCloud: this.groq.keyPool.getStats(),
      tier3b_backupCloud: this.openRouter.keyPool.getStats(),
      tier3c_zaiCloud: this.zai.keyPool.getStats(),
      tier3d_cloudflareCloud: this.cloudflare.getStats(),
      tier4_semanticMemory: this.cohere.keyPool.getStats(),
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

    if (estimatedChars > LONG_CONTEXT_THRESHOLD_CHARS) {
      return activeMode === 'cloud'
        ? ROUTING_MATRIX.longContext.cloud
        : ROUTING_MATRIX.longContext.auto;
    }

    if (activeMode === 'cloud') {
      return ROUTING_MATRIX.cloud[taskType] || ROUTING_MATRIX.cloud.default;
    }

    if (taskType === 'fast' && estimatedChars < SHORT_FAST_THRESHOLD_CHARS) {
      return ROUTING_MATRIX.auto.shortFast;
    }

    return ROUTING_MATRIX.auto[taskType] || ROUTING_MATRIX.auto.default;
  }

  async invokeAndParse(adapter, params, isLastProvider) {
    const rawResult = await adapter.invoke(params);
    if (!rawResult) return null;

    const cleanText = SelfHealingParser.stripThinkingBlocks(rawResult.text);
    let parsedJson = null;

    if (params.jsonMode) {
      try {
        parsedJson = SelfHealingParser.parseJSON(cleanText, params.requiredJsonKeys);
      } catch (parseErr) {
        if (params.allowTextFallback && isLastProvider && cleanText.length > 0) {
          parsedJson = null;
        } else {
          throw parseErr;
        }
      }
    }

    return { rawResult, cleanText, parsedJson };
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
    const chain = [...this.resolveExecutionChain(taskType, activeMode, hasImages, estimatedChars)];

    this.metrics.totalRequests += 1;
    const errors = [];

    for (let i = 0; i < chain.length; i++) {
      const providerKey = chain[i];
      const adapter = this.registry[providerKey];
      if (!adapter) continue;

      const isLastProvider = i === chain.length - 1;
      const attemptStart = Date.now();

      try {
        const available = await adapter.isAvailable();
        if (!available) {
          if (adapter.unavailableReason) {
            throw new Error(adapter.unavailableReason);
          }
          continue;
        }

        const baseParams = {
          messages,
          systemPrompt,
          taskType,
          temperature,
          maxTokens,
          jsonMode,
          requiredJsonKeys,
          allowTextFallback,
          images,
        };

        let outcome;
        try {
          outcome = await this.invokeAndParse(adapter, baseParams, isLastProvider);
        } catch (firstErr) {
          // إذا كان الخطأ في تنسيق JSON فقط، نعيد المحاولة مرة واحدة بتصحيح صارم دون إضاعة الوقت في 5 مزوّدين
          if (firstErr.isFormatError && jsonMode) {
            this.metrics.jsonAutoRepairs += 1;
            const strictSystemPrompt = `${systemPrompt}\n\n[CRITICAL FORMAT RULE]: Output ONLY a single valid JSON object. Escape all newlines as \\n and double quotes as \\". Do NOT output markdown headings or raw code outside JSON.`;
            outcome = await this.invokeAndParse(
              adapter,
              { ...baseParams, systemPrompt: strictSystemPrompt, temperature: 0.1 },
              isLastProvider
            );
          } else {
            throw firstErr;
          }
        }

        if (!outcome) continue;

        const { rawResult, cleanText, parsedJson } = outcome;
        const latencyMs = Date.now() - attemptStart;
        const meta = {
          provider: rawResult.provider,
          model: rawResult.model,
          tier: rawResult.tier,
          keyUsed: rawResult.keyUsed || 'LOCAL_GPU_RTX2060',
          latencyMs,
        };

        this.metrics.lastRoute = meta;

        return {
          success: true,
          text: cleanText,
          json: parsedJson,
          codeBlocks: SelfHealingParser.extractCodeBlocks(cleanText),
          meta,
        };
      } catch (err) {
        this.metrics.fallbackCount += 1;
        errors.push(`${providerKey}: ${err.message}`);
        console.warn(`[XERIF-AI Router] 🔄 فشل المسار (${providerKey})، الانتقال للتالي... السبب: ${err.message}`);

        // منع الانهيار المتتالي عند أخطاء JSON المتكررة: القفز مباشرة للمحلي السريع
        if (err.isFormatError && activeMode === 'auto' && providerKey !== 'ollama') {
          chain.splice(i + 1, chain.length - (i + 1), 'ollama');
        }
      }
    }

    throw new Error(`XERIF-AI AGENT Router exhausted all available tiers. Details: ${errors.join(' | ')}`);
  }

  async createEmbedding(text, inputType = 'search_document') {
    if (this.cohere.isAvailable()) {
      try {
        return await this.cohere.embed(text, inputType);
      } catch (err) {
        console.warn(`[XERIF-AI Router] 🔄 تعذر التضمين عبر Cohere، التراجع إلى Ollama المحلي... (${err.message})`);
      }
    }
    return this.ollama.embed(text);
  }

  async rerankDocuments(query, documents, topN = 5) {
    return this.cohere.rerank(query, documents, topN);
  }
}

export const modelRouter = new ModelRouter();
```

---

## `backend\src\core\router\providers\cloudflareProvider.js`

```javascript
import axios from 'axios';
import { config } from '../../../config/env.js';

export class CloudflareProvider {
  constructor() {
    this.name = 'Cloudflare-Workers-AI';
    this.cooldownMs = 60_000;
    this.pointer = 0;
    this.accounts = (config.cloudflareAccounts || []).map((acc) => ({
      ...acc,
      cooldownUntil: 0,
      usageCount: 0,
      errorCount: 0,
    }));
  }

  isAvailable() {
    return this.accounts.length > 0;
  }

  getNextAccount() {
    if (!this.isAvailable()) return null;
    const now = Date.now();
    const total = this.accounts.length;

    for (let i = 0; i < total; i++) {
      const idx = (this.pointer + i) % total;
      const candidate = this.accounts[idx];
      if (candidate.cooldownUntil <= now) {
        this.pointer = (idx + 1) % total;
        candidate.usageCount += 1;
        return candidate;
      }
    }

    const earliest = [...this.accounts].sort((a, b) => a.cooldownUntil - b.cooldownUntil)[0];
    earliest.usageCount += 1;
    return earliest;
  }

  markRateLimited(accId) {
    const target = this.accounts.find((a) => a.id === accId);
    if (target) {
      target.errorCount += 1;
      target.cooldownUntil = Date.now() + this.cooldownMs;
      console.warn(`[XERIF-AI CloudflareProvider] ⚠️ تم عزل الحساب ${accId} مؤقتاً بسبب حد الاستهلاك.`);
    }
  }

  getStats() {
    const now = Date.now();
    return {
      provider: this.name,
      totalKeys: this.accounts.length,
      availableKeys: this.accounts.filter((a) => a.cooldownUntil <= now).length,
      details: this.accounts.map((a) => ({
        id: a.id,
        status: a.cooldownUntil <= now ? 'READY' : `COOLDOWN (${Math.ceil((a.cooldownUntil - now) / 1000)}s)`,
        usageCount: a.usageCount,
        errorCount: a.errorCount,
      })),
    };
  }

  getModelsForTask(taskType) {
    switch (taskType) {
      case 'coding':
        return [
          '@cf/qwen/qwen2.5-coder-32b-instruct',
          '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
        ];
      case 'reasoning':
      case 'fast':
      default:
        return [
          '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
          '@cf/mistralai/mistral-small-3.1-24b-instruct',
        ];
    }
  }

  async sendChatRequest({ account, payload }) {
    const url = `https://api.cloudflare.com/client/v4/accounts/${account.accountId}/ai/v1/chat/completions`;
    return axios.post(url, payload, {
      headers: {
        Authorization: `Bearer ${account.apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 18_000,
    });
  }

  async generate({
    messages,
    systemPrompt = '',
    taskType = 'fast',
    temperature = 0.35,
    maxTokens = 4096,
    jsonMode = false,
  }) {
    if (!this.isAvailable()) {
      throw new Error('No Cloudflare Workers AI accounts configured.');
    }

    const formattedMessages = [];
    if (systemPrompt) {
      formattedMessages.push({ role: 'system', content: systemPrompt });
    }
    formattedMessages.push(...messages);

    const models = this.getModelsForTask(taskType);
    let lastError = null;

    for (const modelName of models) {
      const account = this.getNextAccount();
      const basePayload = {
        model: modelName,
        messages: formattedMessages,
        temperature,
        max_tokens: Math.min(Math.max(maxTokens, 512), 4096),
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      };

      try {
        let res;
        try {
          res = await this.sendChatRequest({ account, payload: basePayload });
        } catch (firstErr) {
          if (jsonMode && firstErr?.response?.status === 400) {
            const { response_format, ...fallbackPayload } = basePayload;
            res = await this.sendChatRequest({ account, payload: fallbackPayload });
          } else {
            throw firstErr;
          }
        }

        const text = res.data?.choices?.[0]?.message?.content;
        if (!text) {
          throw new Error(`Empty response from Cloudflare (${modelName})`);
        }

        return {
          text,
          provider: this.name,
          model: modelName,
          keyUsed: account.id,
          tier: 'TIER_3D_CLOUDFLARE',
        };
      } catch (err) {
        lastError = err;
        const status = err?.response?.status;
        const apiMsg = err?.response?.data?.errors?.[0]?.message || err?.response?.data?.error?.message || err.message;
        const isPlanRestriction = apiMsg.includes('Workers Free plan');
        if (!isPlanRestriction && (status === 429 || status === 401 || status === 403)) {
          this.markRateLimited(account.id);
        }
        console.warn(`[XERIF-AI CloudflareProvider] ⚠️ تعذر استخدام ${modelName} (${account.id}): ${apiMsg}`);
      }
    }

    throw new Error(
      `All Cloudflare models failed. Last error: ${lastError?.response?.data?.errors?.[0]?.message || lastError?.message}`
    );
  }
}
```

---

## `backend\src\core\router\providers\cohereProvider.js`

```javascript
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

    this.primaryCascade = [
      'gemini-3.6-flash',
      'gemini-3-flash-preview',
      'gemini-3.1-flash-lite',
      'gemma-4-26b-a4b-it',
    ];

    this.fastCascade = [
      'gemini-flash-lite-latest',
      'gemini-3.5-flash-lite',
      'gemini-3.1-flash-lite',
    ];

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
      timeout: 16_000,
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

      // محاولتان كحد أقصى لكل نموذج لتجنب الانتظار المتكرر عند ذروة الضغط
      const keyAttempts = Math.min(totalKeys, 2);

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

        // تعطيل التفكير الطويل في وضع JSON أو المهام السريعة لمنع Empty response
        const thinkingBudget = jsonMode || taskType === 'fast' ? 0 : 256;

        const buildPayload = (enableThinking) => ({
          contents: [{ role: 'user', parts }],
          ...(!isGemma && systemPrompt
            ? { systemInstruction: { parts: [{ text: systemPrompt }] } }
            : {}),
          generationConfig: {
            temperature,
            maxOutputTokens: Math.max(maxTokens, 1024),
            ...(jsonMode && !isGemma ? { responseMimeType: 'application/json' } : {}),
            ...(enableThinking ? { thinkingConfig: { thinkingBudget } } : {}),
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

    // ترتيب النماذج حسب أعلى سقف OTPM وأسرع زمن استجابة على الباقة المجانية
    this.primaryCascade = [
      'llama-3.3-70b-versatile',
      'meta-llama/llama-4-scout-17b-16e-instruct',
      'llama-3.1-8b-instant',
      'qwen/qwen3.8-27b',
    ];
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

  computeSafeMaxTokens(modelName, estimatedInputTokens, requestedMaxTokens) {
    // نموذج qwen3.8-27b مقيد بـ 1000 OTPM على الباقة المجانية في Groq
    if (modelName.includes('qwen3.8')) {
      return Math.min(requestedMaxTokens, 900);
    }

    const freeTierTpmCap = 7_600;
    const remainingBudget = freeTierTpmCap - estimatedInputTokens;

    if (remainingBudget < 800) {
      return null;
    }

    return Math.min(requestedMaxTokens, remainingBudget, 4_096);
  }

  async generate({
    messages,
    systemPrompt = '',
    temperature = 0.35,
    maxTokens = 4096,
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

    const modelsToTry = preferredModels || this.primaryCascade;
    let lastError = null;

    for (const modelName of modelsToTry) {
      const safeMaxTokens = this.computeSafeMaxTokens(modelName, estimatedInputTokens, maxTokens);
      if (!safeMaxTokens) {
        continue;
      }

      const keyObj = this.keyPool.getNextKey();
      const groq = new Groq({
        apiKey: keyObj.value,
        timeout: 16_000,
        maxRetries: 0,
      });

      const requestPayload = {
        model: modelName,
        messages: formattedMessages,
        temperature,
        max_tokens: safeMaxTokens,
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
        const isModelCapOnly = errMsg.includes('output tokens per minute (OTPM)');

        // لا نعزل المفتاح بالكامل إذا كان الرفض بسبب حد OTPM الخاص بنموذج واحد فقط
        if (!isModelCapOnly && (status === 429 || status === 401 || status === 403 || errMsg.includes('429'))) {
          this.keyPool.markRateLimited(keyObj.id);
        }
        console.warn(`[XERIF-AI GroqProvider] ⚠️ تعذر استخدام ${modelName} (${keyObj.id}): ${errMsg}`);
      }
    }

    throw new Error(`All Groq models failed. Last error: ${lastError?.message || 'Token budget exceeded'}`);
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

## `backend\src\core\router\providers\openAICompatiblePoolProvider.js`

```javascript
import axios from 'axios';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

/**
 * محرك التجميع الموحد للمزودين المتوافقين مع معيار OpenAI:
 * يجمع Z.ai (GLM-4.7) + NVIDIA NIM + Cloudflare Workers AI في حلقة تدوير وتجاوز أعطال واحدة
 */


export class OpenAICompatiblePoolProvider {
  constructor() {
    this.name = 'Unified-Extra-Cloud-Pool';
    this.pools = this.buildActivePools();
  }

  buildActivePools() {
    const definitions = [
      {
        id: 'zai',
        name: 'Zhipu-ZAI-Cloud',
        baseUrl: 'https://api.z.ai/api/paas/v4/chat/completions',
        keyPool: new KeyPool('ZAI', config.keys.zai, 60_000),
        models: ['glm-4.7-flash', 'glm-4.5-flash'],
        maxTokensCap: 8192,
      },
      {
        id: 'nvidia',
        name: 'NVIDIA-NIM-Cloud',
        baseUrl: 'https://integrate.api.nvidia.com/v1/chat/completions',
        keyPool: new KeyPool('NVIDIA', config.keys.nvidia, 60_000),
        models: ['nvidia/llama-3.1-70b-instruct', 'qwen/qwen2.5-coder-32b-instruct'],
        maxTokensCap: 4096,
      },
      ...(config.cloudflareAccountId
        ? [
            {
              id: 'cloudflare',
              name: 'Cloudflare-Workers-AI',
              baseUrl: `https://api.cloudflare.com/client/v4/accounts/${config.cloudflareAccountId}/ai/v1/chat/completions`,
              keyPool: new KeyPool('CLOUDFLARE', config.keys.cloudflare, 60_000),
              models: ['@cf/openai/gpt-oss-120b', '@cf/meta/llama-3.3-70b-instruct-fp8-fast'],
              maxTokensCap: 4096,
            },
          ]
        : []),
    ];

    return definitions.filter((p) => p.keyPool.hasKeys());
  }

  isAvailable() {
    return this.pools.length > 0;
  }

  getStats() {
    const activeProviders = this.pools.map((p) => p.keyPool.getStats());
    const totalKeys = activeProviders.reduce((sum, s) => sum + s.totalKeys, 0);
    const availableKeys = activeProviders.reduce((sum, s) => sum + s.availableKeys, 0);
    return {
      provider: this.name,
      totalKeys,
      availableKeys,
      subProviders: activeProviders,
    };
  }

  async sendRequest({ baseUrl, keyValue, payload }) {
    return axios.post(baseUrl, payload, {
      headers: {
        Authorization: `Bearer ${keyValue}`,
        'Content-Type': 'application/json',
      },
      timeout: 45_000,
    });
  }

  async generate({
    messages,
    systemPrompt = '',
    temperature = 0.35,
    maxTokens = 6144,
    jsonMode = false,
  }) {
    if (!this.isAvailable()) {
      throw new Error('No extra cloud pool keys configured (ZAI / NVIDIA / Cloudflare).');
    }

    const formattedMessages = [];
    if (systemPrompt) {
      formattedMessages.push({ role: 'system', content: systemPrompt });
    }
    formattedMessages.push(...messages);

    let lastError = null;

    for (const subProvider of this.pools) {
      for (const modelName of subProvider.models) {
        const keyObj = subProvider.keyPool.getNextKey();
        const basePayload = {
          model: modelName,
          messages: formattedMessages,
          temperature,
          max_tokens: Math.min(maxTokens, subProvider.maxTokensCap),
          ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        };

        try {
          let res;
          try {
            res = await this.sendRequest({
              baseUrl: subProvider.baseUrl,
              keyValue: keyObj.value,
              payload: basePayload,
            });
          } catch (firstErr) {
            // تجاوز ذاتي إذا رفض النموذج response_format بـ 400
            if (jsonMode && firstErr?.response?.status === 400) {
              const { response_format, ...fallbackPayload } = basePayload;
              res = await this.sendRequest({
                baseUrl: subProvider.baseUrl,
                keyValue: keyObj.value,
                payload: fallbackPayload,
              });
            } else {
              throw firstErr;
            }
          }

          const text = res.data?.choices?.[0]?.message?.content;
          if (!text) {
            throw new Error(`Empty response from ${subProvider.name} (${modelName})`);
          }

          return {
            text,
            provider: subProvider.name,
            model: modelName,
            keyUsed: keyObj.id,
            tier: 'TIER_3C_UNIFIED_POOL',
          };
        } catch (err) {
          lastError = err;
          const status = err?.response?.status;
          const apiMsg = err?.response?.data?.error?.message || err.message;
          if (status === 429 || status === 401 || status === 403) {
            subProvider.keyPool.markRateLimited(keyObj.id);
          }
          console.warn(
            `[XERIF-AI ${subProvider.name}] ⚠️ تعذر استخدام ${modelName} (${keyObj.id}): ${apiMsg}`
          );
        }
      }
    }

    throw new Error(
      `All Unified Extra Cloud Pool models failed. Last error: ${lastError?.response?.data?.error?.message || lastError?.message}`
    );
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
 * مزوّد OpenRouter Free Tier
 * يضم نماذج عملاقة بسياقات 262K إلى 1M توكن (Nemotron-3-Ultra 550B و Gemma-4-31B)
 */
export class OpenRouterProvider {
  constructor() {
    this.name = 'OpenRouter-Free-Cloud';
    this.endpoint = 'https://openrouter.ai/api/v1/chat/completions';
    this.keyPool = new KeyPool('OPENROUTER', config.keys.openRouter, 60_000);
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

getModelsForTask(taskType) {
  if (taskType === 'coding' || taskType === 'reasoning') {
    return [
      'nvidia/nemotron-3-ultra-550b-a55b:free',
      'baidu/ernie-5.5-flash-preview:free',
      'google/gemma-4-31b-it:free',
      'nvidia/nemotron-3.5-lightning:free',
    ];
  }
  return [
    'baidu/ernie-5.5-flash-preview:free',
    'nvidia/nemotron-3.5-lightning:free',
    'google/gemma-4-31b-it:free',
    'google/gemma-4-26b-a4b-it:free',
  ];
}

  async sendChatRequest({ keyValue, payload }) {
    return axios.post(this.endpoint, payload, {
      headers: {
        Authorization: `Bearer ${keyValue}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:5050',
        'X-Title': 'XERIF-AI AGENT',
      },
      timeout: 50_000,
    });
  }

  async generate({
    messages,
    systemPrompt = '',
    taskType = 'fast',
    temperature = 0.4,
    maxTokens = 6144,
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

    const models = this.getModelsForTask(taskType);
    let lastError = null;

    for (const modelName of models) {
      const keyObj = this.keyPool.getNextKey();
      const basePayload = {
        model: modelName,
        messages: formattedMessages,
        temperature,
        max_tokens: Math.min(maxTokens, 8192),
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      };

      try {
        let res;
        try {
          res = await this.sendChatRequest({ keyValue: keyObj.value, payload: basePayload });
        } catch (firstErr) {
          if (jsonMode && firstErr?.response?.status === 400) {
            const { response_format, ...fallbackPayload } = basePayload;
            res = await this.sendChatRequest({ keyValue: keyObj.value, payload: fallbackPayload });
          } else {
            throw firstErr;
          }
        }

        const text = res.data?.choices?.[0]?.message?.content;
        if (!text) {
          throw new Error(`Empty response from OpenRouter (${modelName})`);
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
        const apiMsg = err?.response?.data?.error?.message || err.message;
        if (status === 429 || status === 401 || status === 403) {
          this.keyPool.markRateLimited(keyObj.id);
        }
        if (apiMsg.includes('User not found') || status === 401) {
  this.keyPool.markRateLimited(keyObj.id, 86_400_000, 'INVALID_KEY');
} else if (status === 429 || status === 403) {
  this.keyPool.markRateLimited(keyObj.id);
}
        console.warn(`[XERIF-AI OpenRouterProvider] ⚠️ تعذر استخدام ${modelName} (${keyObj.id}): ${apiMsg}`);
      }
    }

    throw new Error(
      `All OpenRouter free models failed. Last error: ${lastError?.response?.data?.error?.message || lastError?.message}`
    );
  }
}
```

---

## `backend\src\core\router\providers\zaiProvider.js`

```javascript
import axios from 'axios';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

/**
 * مزوّد Z.ai (Zhipu GLM-5.3 / GLM-4.5)
 * مخصص للسياقات الطويلة (200K)، استدعاء الأدوات، والمهام البرمجية والتحليلية
 */
export class ZaiProvider {
  constructor() {
    this.name = 'Zai-GLM-Cloud';
    this.endpoint = 'https://api.z.ai/api/paas/v4/chat/completions';
    this.keyPool = new KeyPool('ZAI', config.keys.zai, 3_600_000);
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

  getModelsForTask(taskType) {
    if (taskType === 'fast') {
      return ['glm-5.3-flashx', 'glm-5.3-flash', 'glm-4.5-air'];
    }
    // للبرمجة والتحليل العميق (coding / reasoning)
    return ['glm-5.3-flash', 'glm-5.3-flashx', 'glm-4.5-air', 'glm-5-turbo'];
  }

  async sendChatRequest({ keyValue, payload }) {
    return axios.post(this.endpoint, payload, {
      headers: {
        Authorization: `Bearer ${keyValue}`,
        'Content-Type': 'application/json',
      },
      timeout: 45_000,
    });
  }

  async generate({
    messages,
    systemPrompt = '',
    taskType = 'fast',
    temperature = 0.35,
    maxTokens = 6144,
    jsonMode = false,
  }) {
    if (!this.isAvailable()) {
      throw new Error('No Z.ai API keys configured.');
    }

    const formattedMessages = [];
    if (systemPrompt) {
      formattedMessages.push({ role: 'system', content: systemPrompt });
    }
    formattedMessages.push(...messages);

    const models = this.getModelsForTask(taskType);
    let lastError = null;

    for (const modelName of models) {
      const keyObj = this.keyPool.getNextKey();
      const basePayload = {
        model: modelName,
        messages: formattedMessages,
        temperature,
        max_tokens: Math.min(Math.max(maxTokens, 4096), 8192),
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      };

      try {
        let res;
        try {
          res = await this.sendChatRequest({ keyValue: keyObj.value, payload: basePayload });
        } catch (firstErr) {
          if (jsonMode && firstErr?.response?.status === 400) {
            const { response_format, ...fallbackPayload } = basePayload;
            res = await this.sendChatRequest({ keyValue: keyObj.value, payload: fallbackPayload });
          } else {
            throw firstErr;
          }
        }

        const text = res.data?.choices?.[0]?.message?.content;
        if (!text) {
          throw new Error(`Empty response from Z.ai (${modelName})`);
        }

        return {
          text,
          provider: this.name,
          model: modelName,
          keyUsed: keyObj.id,
          tier: 'TIER_3C_ZAI_GLM',
        };
      } catch (err) {
        lastError = err;
        const status = err?.response?.status;
        const apiMsg = err?.response?.data?.error?.message || err.message;
        if (status === 429 || status === 401 || status === 403) {
          this.keyPool.markRateLimited(keyObj.id);
        }
        if (apiMsg.includes('Insufficient balance')) {
       this.keyPool.markRateLimited(keyObj.id);
       break;
     }
     if (apiMsg.includes('Insufficient balance') || apiMsg.includes('resource package')) {
  this.keyPool.markRateLimited(keyObj.id, 86_400_000, 'NO_BALANCE');
  break;
}
        console.warn(`[XERIF-AI ZaiProvider] ⚠️ تعذر استخدام ${modelName} (${keyObj.id}): ${apiMsg}`);
      }
    }

    throw new Error(
      `All Z.ai models failed. Last error: ${lastError?.response?.data?.error?.message || lastError?.message}`
    );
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
import { ConversationExportService } from '../services/conversationExportService.js';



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

// استبدل مسار GET /conversations/:sessionId/export الحالي بهذا:

router.get('/conversations/:sessionId/export', async (req, res) => {
  try {
    const format = String(req.query.format || 'gemini_zip');
    const includeSteps = req.query.includeSteps !== 'false';
    const scope = String(req.query.scope || 'single');

    const exported = await ConversationExportService.exportSession(req.params.sessionId, {
      format,
      includeSteps,
      scope,
    });

    if (exported.isBinary) {
      res.setHeader('Content-Type', exported.mimeType);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename*=UTF-8''${encodeURIComponent(exported.filename)}`
      );
      return res.send(exported.buffer);
    }

    return res.json({ success: true, ...exported });
  } catch (error) {
    return res.status(400).json({ success: false, error: error.message });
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


router.post('/conversations/import-file', async (req, res) => {
  try {
    const filename = String(req.body?.filename || 'imported_chat.md');
    let rawContent = req.body?.content;

    // فك تغليف كائن PowerShell 5.1 ({ value: "...", PSPath: "..." })
    if (rawContent && typeof rawContent === 'object' && typeof rawContent.value === 'string') {
      rawContent = rawContent.value;
    }

    let parsedBundle = null;
    let textContent = '';

    if (rawContent && typeof rawContent === 'object') {
      parsedBundle = rawContent;
      textContent = JSON.stringify(rawContent);
    } else {
      textContent = String(rawContent ?? '');
    }

    if (!textContent.trim()) {
      return res.status(400).json({ success: false, error: 'محتوى الملف فارغ.' });
    }

    if (!parsedBundle && filename.endsWith('.json')) {
      try {
        parsedBundle = JSON.parse(textContent);
      } catch {
        // يُعامل كنص عادي إذا لم يكن JSON صالحاً
      }
    }

    const newSessionId = `imported_${Date.now()}`;
    await memoryManager.getOrCreateConversation(newSessionId);
    const title = parsedBundle?.title || `ملف مستورد: ${filename.replace(/\.[^.]+$/, '')}`;

    if (Array.isArray(parsedBundle?.messages) && parsedBundle.messages.length > 0) {
      for (const msg of parsedBundle.messages) {
        await memoryManager.appendMessage(newSessionId, {
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: msg.content,
        });
      }
    } else {
      await memoryManager.appendMessage(newSessionId, {
        role: 'user',
        content: `[سجل محادثة مستورد من الملف: ${filename}]\n\n${textContent.slice(0, 30000)}`,
      });
    }

    await memoryManager.updateConversation(newSessionId, { title });
    const updatedConv = await memoryManager.getOrCreateConversation(newSessionId);

    return res.json({ success: true, importedSessionId: newSessionId, conv: updatedConv });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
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

## `backend\src\routes\workspaceFiles.js`

```javascript
import express from 'express';
import path from 'path';
import fs from 'fs';

const router = express.Router();
const WORKSPACE_ROOT = path.resolve(process.env.WORKSPACE_DIR || 'E:\\XERIF-AI AGENT\\workspace');

router.get('/file', (req, res) => {
  const requestedPath = String(req.query.path || '');
  const download = req.query.download === '1';

  if (!requestedPath) {
    return res.status(400).json({ error: 'مسار الملف مطلوب.' });
  }

  const resolvedPath = path.resolve(requestedPath);

  // حماية أمنية: السماح فقط بالملفات الموجودة داخل مجلد المشروع أو مساحة العمل
  const allowedBase = path.resolve('E:\\XERIF-AI AGENT');
  if (!resolvedPath.startsWith(allowedBase) && !resolvedPath.startsWith(WORKSPACE_ROOT)) {
    return res.status(403).json({ error: 'غير مصرح بالوصول إلى هذا المسار.' });
  }

  if (!fs.existsSync(resolvedPath)) {
    return res.status(404).json({ error: 'الملف غير موجود.' });
  }

  if (download) {
    return res.download(resolvedPath);
  }
  return res.sendFile(resolvedPath);
});

export default router;
```

---

## `backend\src\services\DocumentGeneratorService.js`

```javascript
import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import os from 'os';
import { execFile } from 'child_process';
import { promisify } from 'util';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  ShadingType,
} from 'docx';

const execFileAsync = promisify(execFile);

const DEFAULT_WORKSPACE = process.env.WORKSPACE_DIR || 'E:\\XERIF-AI AGENT\\workspace';

function hasArabic(text = '') {
  return /[\u0600-\u06FF]/.test(text);
}

function sanitizeFileName(rawName, ext) {
  const base = (rawName || `document_${Date.now()}`)
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .replace(/\.(docx|pdf)$/i, '')
    .trim();
  return `${base || 'document'}.${ext}`;
}

/**
 * تحليل التنسيق المضمن (**عريض** و `كود`) إلى عناصر TextRun في Word
 */
function parseInlineRuns(text, isRtl) {
  const tokens = String(text || '').split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens
    .filter(Boolean)
    .map((token) => {
      if (token.startsWith('**') && token.endsWith('**')) {
        return new TextRun({
          text: token.slice(2, -2),
          bold: true,
          font: isRtl ? 'Arial' : 'Calibri',
          size: 24,
          rightToLeft: isRtl,
        });
      }
      if (token.startsWith('`') && token.endsWith('`')) {
        return new TextRun({
          text: ` ${token.slice(1, -1)} `,
          font: 'Consolas',
          size: 21,
          color: '0369A1',
          shading: { type: ShadingType.CLEAR, fill: 'F1F5F9' },
        });
      }
      return new TextRun({
        text: token,
        font: isRtl ? 'Arial' : 'Calibri',
        size: 24,
        rightToLeft: isRtl,
      });
    });
}

/**
 * بناء مستند Word (.docx) احترافي من نص Markdown
 */
async function buildDocxBuffer({ title, content }) {
  const isDocRtl = hasArabic(`${title} ${content}`);
  const lines = String(content || '').split(/\r?\n/);
  const children = [];

  if (title) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.TITLE,
        bidirectional: isDocRtl,
        alignment: isDocRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
        spacing: { after: 280 },
        children: [
          new TextRun({
            text: title,
            bold: true,
            size: 36,
            color: '0F172A',
            font: isDocRtl ? 'Arial' : 'Calibri',
            rightToLeft: isDocRtl,
          }),
        ],
      })
    );
  }

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // 1. كتل الكود ```...```
    if (trimmed.startsWith('```')) {
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // تجاوز ``` الإغلاق

      children.push(
        new Paragraph({
          bidirectional: false,
          alignment: AlignmentType.LEFT,
          shading: { type: ShadingType.CLEAR, fill: '0F172A' },
          spacing: { before: 140, after: 140 },
          children: codeLines.map(
            (cl, idx) =>
              new TextRun({
                text: cl,
                font: 'Consolas',
                size: 20,
                color: 'E2E8F0',
                break: idx > 0 ? 1 : 0,
              })
          ),
        })
      );
      continue;
    }

    // 2. العناوين (# إلى ###)
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2].replace(/^\*\*(.+)\*\*$/, '$1');
      const rtl = hasArabic(text);
      const headingLevels = {
        1: HeadingLevel.HEADING_1,
        2: HeadingLevel.HEADING_2,
        3: HeadingLevel.HEADING_3,
      };
      const sizes = { 1: 30, 2: 26, 3: 24 };

      children.push(
        new Paragraph({
          heading: headingLevels[level],
          bidirectional: rtl,
          alignment: rtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          spacing: { before: 220, after: 120 },
          children: [
            new TextRun({
              text,
              bold: true,
              size: sizes[level],
              color: level === 1 ? '0369A1' : '1E293B',
              font: rtl ? 'Arial' : 'Calibri',
              rightToLeft: rtl,
            }),
          ],
        })
      );
      i++;
      continue;
    }

    // 3. الجداول (Markdown Tables)
    if (trimmed.startsWith('|') && trimmed.endsWith('|') && i + 1 < lines.length && lines[i + 1].includes('-')) {
      const rawRows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const cells = lines[i]
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
        rawRows.push(cells);
        i++;
      }

      const dataRows = rawRows.filter((_, idx) => idx !== 1);
      if (dataRows.length > 0) {
        const tableRows = dataRows.map((rowCells, rIdx) => {
          const isHeader = rIdx === 0;
          return new TableRow({
            tableHeader: isHeader,
            children: rowCells.map((cellText) => {
              const cellRtl = hasArabic(cellText);
              return new TableCell({
                shading: isHeader
                  ? { type: ShadingType.CLEAR, fill: '0F172A' }
                  : rIdx % 2 === 0
                  ? { type: ShadingType.CLEAR, fill: 'F8FAFC' }
                  : undefined,
                children: [
                  new Paragraph({
                    bidirectional: cellRtl,
                    alignment: cellRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                    children: [
                      new TextRun({
                        text: cellText.replace(/\*\*/g, ''),
                        bold: isHeader,
                        color: isHeader ? 'FFFFFF' : '1E293B',
                        font: cellRtl ? 'Arial' : 'Calibri',
                        size: 22,
                        rightToLeft: cellRtl,
                      }),
                    ],
                  }),
                ],
              });
            }),
          });
        });

        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            visuallyRightToLeft: isDocRtl,
            borders: {
              top: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
              bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
              left: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
              right: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
              insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' },
              insideVertical: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' },
            },
            rows: tableRows,
          })
        );
      }
      continue;
    }

    // 4. القوائم النقطية والرقمية
    const bulletMatch = trimmed.match(/^([-*•]|\d+[.)])\s+(.+)$/);
    if (bulletMatch) {
      const marker = /^[-*•]$/.test(bulletMatch[1]) ? '• ' : `${bulletMatch[1]} `;
      const itemText = bulletMatch[2];
      const rtl = hasArabic(itemText);

      children.push(
        new Paragraph({
          bidirectional: rtl,
          alignment: rtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          indent: rtl ? { right: 360 } : { left: 360 },
          spacing: { after: 90 },
          children: [
            new TextRun({
              text: marker,
              bold: true,
              color: '0284C7',
              font: rtl ? 'Arial' : 'Calibri',
              size: 24,
              rightToLeft: rtl,
            }),
            ...parseInlineRuns(itemText, rtl),
          ],
        })
      );
      i++;
      continue;
    }

    // 5. فقرة نصية عادية
    const rtl = hasArabic(trimmed);
    children.push(
      new Paragraph({
        bidirectional: rtl,
        alignment: rtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
        spacing: { after: 140, line: 340 },
        children: parseInlineRuns(trimmed, rtl),
      })
    );
    i++;
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}

/**
 * البحث عن متصفح Chromium/Edge/Chrome محلي لطباعة PDF بجودة عالية
 */
function findLocalBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);

  return candidates.find((p) => fsSync.existsSync(p)) || null;
}

function markdownToStyledHtml({ title, content }) {
  const isRtl = hasArabic(`${title} ${content}`);
  const escaped = String(content || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // تحويل Markdown الأساسي إلى HTML منسق للطباعة
  let htmlBody = escaped
    .replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_, __, code) => `<pre dir="ltr"><code>${code}</code></pre>`)
    .replace(/^###\s+(.+)$/gm, '<h3>$1</h3>')
    .replace(/^##\s+(.+)$/gm, '<h2>$1</h2>')
    .replace(/^#\s+(.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code dir="ltr">$1</code>')
    .replace(/^[-*•]\s+(.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, (match) => `<ul>${match}</ul>`)
    .replace(/\n{2,}/g, '</p><p>');

  return `<!DOCTYPE html>
<html lang="${isRtl ? 'ar' : 'en'}" dir="${isRtl ? 'rtl' : 'ltr'}">
<head>
  <meta charset="UTF-8" />
  <style>
    @page { margin: 18mm 16mm; size: A4; }
    body {
      font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
      color: #0f172a;
      line-height: 1.75;
      font-size: 13.5pt;
    }
    .doc-header {
      border-bottom: 2px solid #0284c7;
      padding-bottom: 12px;
      margin-bottom: 22px;
    }
    .doc-title {
      font-size: 22pt;
      font-weight: 700;
      color: #0f172a;
      margin: 0;
    }
    .doc-meta {
      font-size: 9.5pt;
      color: #64748b;
      margin-top: 4px;
    }
    h1 { font-size: 17pt; color: #0369a1; margin-top: 22px; }
    h2 { font-size: 14.5pt; color: #0f172a; margin-top: 18px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    h3 { font-size: 13pt; color: #334155; margin-top: 14px; }
    p { margin: 10px 0; }
    ul { padding-inline-start: 22px; margin: 10px 0; }
    li { margin-bottom: 6px; }
    code {
      background: #f1f5f9;
      color: #0369a1;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: Consolas, monospace;
      font-size: 11pt;
    }
    pre {
      background: #0f172a;
      color: #f8fafc;
      padding: 14px;
      border-radius: 8px;
      overflow-x: auto;
      font-family: Consolas, monospace;
      font-size: 10.5pt;
      line-height: 1.5;
    }
    pre code { background: transparent; color: inherit; padding: 0; }
  </style>
</head>
<body>
  ${
    title
      ? `<div class="doc-header">
          <h1 class="doc-title">${title}</h1>
          <div class="doc-meta">Generated by XERIF-AI AGENT • ${new Date().toLocaleDateString('ar-DZ')}</div>
        </div>`
      : ''
  }
  <p>${htmlBody}</p>
</body>
</html>`;
}

async function buildPdfFile({ title, content, outputPath }) {
  const browserPath = findLocalBrowserExecutable();
  if (!browserPath) {
    throw new Error('لم يتم العثور على متصفح Edge أو Chrome محلي لتحويل المستند إلى PDF.');
  }

  const html = markdownToStyledHtml({ title, content });
  const tempHtmlPath = path.join(os.tmpdir(), `xerif_pdf_${Date.now()}.html`);

  try {
    await fs.writeFile(tempHtmlPath, html, 'utf8');
    const fileUrl = `file:///${tempHtmlPath.replace(/\\/g, '/')}`;

    await execFileAsync(browserPath, [
      '--headless',
      '--disable-gpu',
      '--no-sandbox',
      '--no-pdf-header-footer',
      `--print-to-pdf=${outputPath}`,
      fileUrl,
    ]);
  } finally {
    await fs.unlink(tempHtmlPath).catch(() => {});
  }
}

/**
 * الدالة الرئيسية لتوليد ملف DOCX أو PDF داخل مساحة العمل
 */
export async function generateDocumentFile({
  format = 'pdf',
  fileName,
  title = '',
  content = '',
  workspaceDir = DEFAULT_WORKSPACE,
}) {
  const normalizedFormat = String(format).toLowerCase() === 'docx' ? 'docx' : 'pdf';
  const safeName = sanitizeFileName(fileName || title, normalizedFormat);

  await fs.mkdir(workspaceDir, { recursive: true });
  const outputPath = path.join(workspaceDir, safeName);

  if (normalizedFormat === 'docx') {
    const buffer = await buildDocxBuffer({ title, content });
    await fs.writeFile(outputPath, buffer);
  } else {
    await buildPdfFile({ title, content, outputPath });
  }

  const stat = await fs.stat(outputPath);

  return {
    success: true,
    format: normalizedFormat,
    fileName: safeName,
    path: outputPath,
    sizeBytes: stat.size,
  };
}
```

---

## `backend\src\services\conversationExportService.js`

```javascript
import crypto from 'node:crypto';
import { chromium } from 'playwright-core';
import { memoryManager } from '../core/memory/MemoryManager.js';
import { promptBuilder } from '../core/agent/PromptBuilder.js';
import { findInstalledBrowserExecutable } from '../utils/browserLauncher.js';
import { createZipBuffer } from '../utils/zipBuilder.js';

function sanitizeFilename(name) {
  return String(name || 'xerif-session')
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 70);
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * تنقية النص من ضمائر المتكلم والمخاطب ليتوافق مع شرط أداة Import memory to Gemini
 */
function enforceThirdPersonMemoryText(text = '') {
  return String(text)
    .replace(/\b(I|me)\b/g, 'the user')
    .replace(/\b(my|mine)\b/gi, "the user's")
    .replace(/\b(you|yours)\b/gi, 'the AI assistant')
    .replace(/\byour\b/gi, "the AI assistant's");
}

function formatMessageContentToHtml(rawText = '') {
  const codeBlocks = [];
  const withPlaceholders = String(rawText).replace(
    /```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)```/g,
    (_, lang, code) => {
      const idx = codeBlocks.length;
      codeBlocks.push({
        lang: lang || 'code',
        code: escapeHtml(code.trim()),
      });
      return `__XERIF_CODE_BLOCK_${idx}__`;
    }
  );

  let html = escapeHtml(withPlaceholders)
    .replace(/`([^`\n]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/^### (.+)$/gm, '<h4>$1</h4>')
    .replace(/^## (.+)$/gm, '<h3>$1</h3>')
    .replace(/\n/g, '<br/>');

  codeBlocks.forEach((block, idx) => {
    const blockHtml = `
      <div class="code-wrapper" dir="ltr">
        <div class="code-header">${escapeHtml(block.lang)}</div>
        <pre><code>${block.code}</code></pre>
      </div>`;
    html = html.replace(`__XERIF_CODE_BLOCK_${idx}__`, blockHtml);
  });

  return html;
}

/**
 * تحويل جلسة XERIF-AI إلى شجرة mapping القياسية التي يقبلها مستورد Gemini (.zip)
 */
function convertConversationToStandardImportNode(conv) {
  const convUuid = conv.sessionId || crypto.randomUUID();
  const baseTimestamp = Math.floor(Date.now() / 1000) - (conv.messages?.length || 1) * 10;
  const rootId = 'client-created-root';
  const mapping = {
    [rootId]: {
      id: rootId,
      message: null,
      parent: null,
      children: [],
    },
  };

  let parentId = rootId;
  let lastNodeId = rootId;

  (conv.messages || []).forEach((msg, index) => {
    const nodeId = `msg-${convUuid}-${index + 1}`;
    const role = msg.role === 'assistant' ? 'assistant' : 'user';
    const ts = baseTimestamp + index * 5;

    mapping[parentId].children.push(nodeId);
    mapping[nodeId] = {
      id: nodeId,
      message: {
        id: nodeId,
        author: {
          role,
          name: null,
          metadata: {},
        },
        create_time: ts,
        update_time: ts,
        content: {
          content_type: 'text',
          parts: [String(msg.content || '')],
        },
        status: 'finished_successfully',
        end_turn: true,
        weight: 1.0,
        metadata: {
          source_agent: 'XERIF-AI AGENT',
        },
        recipient: 'all',
      },
      parent: parentId,
      children: [],
    };

    parentId = nodeId;
    lastNodeId = nodeId;
  });

  return {
    id: convUuid,
    conversation_id: convUuid,
    title: conv.title || `XERIF-AI Session (${convUuid})`,
    create_time: baseTimestamp,
    update_time: baseTimestamp + (conv.messages?.length || 1) * 5,
    mapping,
    moderation_results: [],
    current_node: lastNodeId,
    plugin_ids: null,
    conversation_template_id: null,
    gizmo_id: null,
    is_archived: false,
    safe_urls: [],
    default_model_slug: 'gpt-4o',
  };
}

export class ConversationExportService {
  /**
   * 1. صيغة Gemini Memory Import (بصيغة الغائب وبدون أي ضمائر I / you)
   */
  static buildGeminiMemoryDigest(conv, sessionState) {
    const artifacts = Object.keys(sessionState?.artifacts || {});
    const cleanSummary = sessionState?.narrativeSummary
      ? enforceThirdPersonMemoryText(sessionState.narrativeSummary.trim())
      : 'The user has been developing and testing software workflows inside XERIF-AI AGENT.';

    const lines = [
      'User Profile & Engineering Memory (Exported from XERIF-AI AGENT):',
      `- Primary Workspace: The user works within the local workspace path "${conv.activeWorkspace || 'E:\\XERIF-AI AGENT'}".`,
      '- Communication Preferences: The user prefers clear, direct technical explanations in Arabic paired with clean, production-ready code, file paths, and terminal commands in English.',
      '- Technical Environment: The user develops full-stack Node.js, Express, Next.js, React, and Python systems and runs local/cloud hybrid AI agent pipelines.',
      `- Active Session Focus ("${conv.title || conv.sessionId}"): ${cleanSummary}`,
    ];

    if (artifacts.length > 0) {
      lines.push(`- Tracked Project Files: The user recently created or modified ${artifacts.join(', ')}.`);
    }

    return lines.join('\n');
  }

  /**
   * 2. صيغة Claude Memory Import (مخصصة لزر Settings > Memory > Start import في Claude)
   */
  static buildClaudeMemoryImport(conv, sessionState) {
    const artifacts = Object.entries(sessionState?.artifacts || {});
    const summary = sessionState?.narrativeSummary?.trim() || 'Active engineering development session.';

    return `[Communication & Formatting Style]
- Explain concepts and architectural steps in clear, concise Arabic.
- Keep all source code, file paths, JSON keys, and CLI commands in English.
- Provide complete, executable solutions without placeholders.

[Technical Stack & Environment]
- Primary Architecture: Local Node.js multi-tier AI agent backend (port 5050) + Next.js/React frontend.
- Workspace Path: ${conv.activeWorkspace || 'E:\\XERIF-AI AGENT'}

[Active Project Context: ${conv.title || conv.sessionId}]
- Session Digest: ${summary}
${
  artifacts.length > 0
    ? `- Modified Artifacts:\n${artifacts.map(([p, info]) => `  * ${p}: ${info.digest}`).join('\n')}`
    : ''
}`.trim();
  }

  /**
   * 3. صيغة Claude Session Handoff XML (مخصصة لـ Claude Projects أو استكمال محادثة)
   */
  static buildClaudeXmlHandoff(conv, sessionState, { includeSteps = true } = {}) {
    const artifactsXml = Object.entries(sessionState?.artifacts || {})
      .map(
        ([filePath, info]) =>
          `    <artifact path="${escapeHtml(filePath)}" updatedAt="${escapeHtml(info.updatedAt || '')}">${escapeHtml(info.digest || '')}</artifact>`
      )
      .join('\n');

    const turnsXml = (conv.messages || [])
      .map((m, i) => {
        const stepsXml =
          includeSteps && Array.isArray(m.executionSteps) && m.executionSteps.length > 0
            ? `\n    <executed_tools>${m.executionSteps
                .map((s) => `${s.toolName}(${s.status})`)
                .join(', ')}</executed_tools>`
            : '';
        return `  <turn index="${i + 1}" role="${escapeHtml(m.role)}">${stepsXml}
    <content><![CDATA[
${String(m.content || '').replace(/\]\]>/g, ']]]]><![CDATA[>')}
    ]]></content>
  </turn>`;
      })
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<xerif_ai_handoff>
  <system_instruction>
    You are resuming an active engineering session exported from XERIF-AI AGENT.
    Respect all prior architectural decisions, file paths, and user language preferences (Arabic explanations, English code).
    Briefly confirm the current state in 3 lines and continue from the last turn.
  </system_instruction>
  <session_metadata>
    <title>${escapeHtml(conv.title || conv.sessionId)}</title>
    <session_id>${escapeHtml(conv.sessionId)}</session_id>
    <workspace>${escapeHtml(conv.activeWorkspace || '')}</workspace>
    <exported_at>${new Date().toISOString()}</exported_at>
  </session_metadata>
  <executive_summary><![CDATA[
${sessionState?.narrativeSummary || 'No summary generated yet.'}
  ]]></executive_summary>
  <modified_artifacts>
${artifactsXml || '    <!-- No tracked file artifacts -->'}
  </modified_artifacts>
  <conversation_history>
${turnsXml}
  </conversation_history>
</xerif_ai_handoff>`;
  }

  /**
   * 4. صيغة ChatGPT Context & Saved Memory Handoff (.md)
   */
  static buildChatGptHandoffMarkdown(conv, sessionState, { includeSteps = true } = {}) {
    const stateSummary = sessionState?.narrativeSummary?.trim()
      ? sessionState.narrativeSummary.trim()
      : 'لا يوجد ملخص مضغوط بعد؛ اعتمد على سجل المحادثة أدناه.';

    const artifactsList = Object.entries(sessionState?.artifacts || {});
    const artifactsSection =
      artifactsList.length > 0
        ? artifactsList.map(([filePath, info]) => `- \`${filePath}\` — (${info.digest})`).join('\n')
        : '- لم يتم تسجيل تعديلات ملفات في سجل الحالة.';

    const transcript = (conv.messages || [])
      .map((m, idx) => {
        const speaker = m.role === 'user' ? '👤 المستخدم (User)' : '🤖 الوكيل السابق (XERIF-AI AGENT)';
        let stepsNote = '';
        if (includeSteps && Array.isArray(m.executionSteps) && m.executionSteps.length > 0) {
          const toolsSummary = m.executionSteps
            .map((s) => `  - \`${s.toolName}\` (${s.status})`)
            .join('\n');
          stepsNote = `\n**الأدوات المنفذة:**\n${toolsSummary}\n`;
        }
        return `### [${idx + 1}] ${speaker}\n${stepsNote}\n${m.content}`;
      })
      .join('\n\n---\n\n');

    return `# XERIF-AI AGENT → ChatGPT Handoff & Memory Sync

> **[توجيه استلام السياق وتحديث الذاكرة — ChatGPT Instructions]**
> 1. **تحديث الذاكرة (Saved Memory):** احفظ التفضيلات التقنية الثابتة المذكورة في قسم \`Context & Stack\` في ذاكرتك الدائمة (تفضيل الشرح بالعربية، الأكواد بالإنجليزية، والعمل على بيئة Node.js / Next.js / Python).
> 2. **استكمال الجلسة:** اقرأ قسم \`Session State\` و \`Conversation Transcript\` واستكمل العمل الهندسي من آخر نقطة توقفنا عندها دون إعادة شرح الأساسيات.

---

## Context & Stack
- **عنوان الجلسة:** ${conv.title || conv.sessionId}
- **مسار مساحة العمل:** \`${conv.activeWorkspace}\`
- **الملخص التنفيذي:** ${stateSummary}

### الملفات المعدّلة:
${artifactsSection}

---

## Conversation Transcript
${transcript}
`;
  }

  /**
   * 5. توليد قالب PDF الاحترافي
   */
  static buildPrintableHtml(conv, sessionState, { includeSteps = true } = {}) {
    const messagesHtml = (conv.messages || [])
      .map((m) => {
        const isUser = m.role === 'user';
        const roleLabel = isUser ? '👤 المستخدم' : '🤖 XERIF-AI AGENT';
        const modelBadge =
          !isUser && m.meta?.model ? `<span class="model-tag" dir="ltr">${escapeHtml(m.meta.model)}</span>` : '';

        let stepsHtml = '';
        if (includeSteps && !isUser && Array.isArray(m.executionSteps) && m.executionSteps.length > 0) {
          const items = m.executionSteps
            .map(
              (s) =>
                `<li><strong dir="ltr">${escapeHtml(s.toolName)}</strong> — <span>${escapeHtml(s.status)}</span>${
                  s.toolInput?.targetPath ? ` (<code dir="ltr">${escapeHtml(s.toolInput.targetPath)}</code>)` : ''
                }</li>`
            )
            .join('');
          stepsHtml = `<div class="steps-box"><div class="steps-title">⚙️ خطوات التنفيذ المستقلة (${m.executionSteps.length}):</div><ul>${items}</ul></div>`;
        }

        return `
          <div class="msg-card ${isUser ? 'msg-user' : 'msg-assistant'}">
            <div class="msg-header">
              <span class="role-badge">${roleLabel}</span>
              ${modelBadge}
            </div>
            ${stepsHtml}
            <div class="msg-body">${formatMessageContentToHtml(m.content)}</div>
          </div>`;
      })
      .join('\n');

    const summarySection = sessionState?.narrativeSummary
      ? `<div class="summary-card">
          <h3>📌 الملخص التنفيذي للجلسة</h3>
          <p>${escapeHtml(sessionState.narrativeSummary).replace(/\n/g, '<br/>')}</p>
        </div>`
      : '';

    return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(conv.title || conv.sessionId)}</title>
  <style>
    @page { size: A4; margin: 16mm 14mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; color: #0f172a; background: #ffffff; line-height: 1.7; font-size: 13px; margin: 0; padding: 0; }
    .doc-header { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: #f8fafc; padding: 20px 24px; border-radius: 12px; margin-bottom: 18px; border-bottom: 4px solid #0284c7; }
    .doc-header h1 { margin: 0 0 8px 0; font-size: 20px; color: #38bdf8; }
    .meta-grid { display: flex; flex-wrap: wrap; gap: 14px; font-size: 11px; color: #cbd5e1; }
    .meta-item code { background: rgba(255,255,255,0.1); padding: 2px 6px; border-radius: 4px; color: #e2e8f0; }
    .summary-card { background: #f0f9ff; border: 1px solid #bae6fd; border-right: 4px solid #0284c7; border-radius: 10px; padding: 14px 18px; margin-bottom: 20px; }
    .summary-card h3 { margin: 0 0 6px 0; font-size: 14px; color: #0369a1; }
    .summary-card p { margin: 0; font-size: 12.5px; color: #1e293b; }
    .msg-card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; margin-bottom: 14px; page-break-inside: avoid; }
    .msg-user { background: #f8fafc; border-right: 4px solid #64748b; }
    .msg-assistant { background: #ffffff; border-right: 4px solid #2563eb; }
    .msg-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px solid #f1f5f9; }
    .role-badge { font-weight: 700; font-size: 12.5px; color: #1e293b; }
    .model-tag { font-family: Consolas, monospace; font-size: 10.5px; background: #eff6ff; color: #1d4ed8; padding: 2px 8px; border-radius: 999px; border: 1px solid #bfdbfe; }
    .steps-box { background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 6px; padding: 8px 12px; margin-bottom: 10px; font-size: 11px; color: #475569; }
    .steps-title { font-weight: 700; margin-bottom: 4px; }
    .steps-box ul { margin: 0; padding-right: 18px; }
    .inline-code { font-family: Consolas, monospace; background: #f1f5f9; color: #be123c; padding: 1px 5px; border-radius: 4px; font-size: 11.5px; }
    .code-wrapper { margin: 10px 0; border-radius: 8px; overflow: hidden; border: 1px solid #cbd5e1; background: #0f172a; color: #f8fafc; }
    .code-header { background: #1e293b; color: #38bdf8; font-family: Consolas, monospace; font-size: 10.5px; padding: 4px 12px; text-transform: uppercase; }
    pre { margin: 0; padding: 10px 12px; font-family: Consolas, 'Courier New', monospace; font-size: 11px; line-height: 1.5; white-space: pre-wrap; word-break: break-word; }
  </style>
</head>
<body>
  <div class="doc-header">
    <h1>${escapeHtml(conv.title || 'تقرير محادثة XERIF-AI AGENT')}</h1>
    <div class="meta-grid">
      <div class="meta-item">المعرّف: <code dir="ltr">${escapeHtml(conv.sessionId)}</code></div>
      <div class="meta-item">مسار العمل: <code dir="ltr">${escapeHtml(conv.activeWorkspace || '')}</code></div>
      <div class="meta-item">عدد الرسائل: <strong>${(conv.messages || []).length}</strong></div>
      <div class="meta-item">تاريخ التصدير: <strong>${new Date().toLocaleDateString('ar-DZ')}</strong></div>
    </div>
  </div>
  ${summarySection}
  ${messagesHtml}
</body>
</html>`;
  }

  /**
   * الدالة الموحدة للتصدير بجميع الصيغ
   */
  static async exportSession(sessionId, { format = 'gemini_zip', includeSteps = true, scope = 'single' } = {}) {
    const conv = await memoryManager.getOrCreateConversation(sessionId);
    const sessionState = promptBuilder.loadSessionState(sessionId);
    const baseName = sanitizeFilename(conv.title || sessionId);

    // 1. أرشيف Gemini الرسمي (.zip) لزر Import chats -> + Add
    if (format === 'gemini_zip') {
      let targetConversations = [conv];
      if (scope === 'all' && typeof memoryManager.listConversations === 'function') {
        const summaries = await memoryManager.listConversations();
        const loaded = await Promise.all(
          summaries.map((item) => memoryManager.getOrCreateConversation(item.sessionId))
        );
        if (loaded.length > 0) targetConversations = loaded;
      }

      const standardConversationsJson = targetConversations.map(convertConversationToStandardImportNode);
      const zipBuffer = createZipBuffer([
        {
          name: 'conversations.json',
          content: JSON.stringify(standardConversationsJson, null, 2),
        },
        {
          name: 'README_GEMINI_IMPORT.txt',
          content: 'Upload this .zip archive directly to Gemini Settings > Import memory to Gemini > Import chats (+ Add).',
        },
      ]);

      return {
        isBinary: true,
        filename: scope === 'all' ? 'XERIF_AI_All_Chats_Gemini_Import.zip' : `${baseName}_Gemini_Import.zip`,
        mimeType: 'application/zip',
        buffer: zipBuffer,
      };
    }

    // 2. ملخص الذاكرة لـ Gemini (Import memory -> + Add memory)
    if (format === 'gemini_memory') {
      return {
        isBinary: false,
        filename: `${baseName}_Gemini_Memory.txt`,
        mimeType: 'text/plain; charset=utf-8',
        content: this.buildGeminiMemoryDigest(conv, sessionState),
      };
    }

    // 3. ملخص الذاكرة لـ Claude (Settings > Memory > Start import)
    if (format === 'claude_memory') {
      return {
        isBinary: false,
        filename: `${baseName}_Claude_Memory.txt`,
        mimeType: 'text/plain; charset=utf-8',
        content: this.buildClaudeMemoryImport(conv, sessionState),
      };
    }

    // 4. حزمة XML مهيكلة لـ Claude Projects / Chat Handoff
    if (format === 'claude_xml') {
      return {
        isBinary: false,
        filename: `${baseName}_Claude_Handoff.xml`,
        mimeType: 'application/xml; charset=utf-8',
        content: this.buildClaudeXmlHandoff(conv, sessionState, { includeSteps }),
      };
    }

    // 5. حزمة ChatGPT Context & Memory (.md)
    if (format === 'chatgpt_handoff') {
      return {
        isBinary: false,
        filename: `${baseName}_ChatGPT_Handoff.md`,
        mimeType: 'text/markdown; charset=utf-8',
        content: this.buildChatGptHandoffMarkdown(conv, sessionState, { includeSteps }),
      };
    }

    // 6. ملف PDF منسق احترافي
    if (format === 'pdf') {
      const executablePath = findInstalledBrowserExecutable();
      if (!executablePath) {
        throw new Error('لم يتم العثور على متصفح Edge أو Chrome لتوليد ملف PDF.');
      }

      const html = this.buildPrintableHtml(conv, sessionState, { includeSteps });
      const browser = await chromium.launch({
        executablePath,
        headless: true,
        args: ['--no-sandbox'],
      });

      try {
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: 'domcontentloaded' });
        const pdfBuffer = await page.pdf({
          format: 'A4',
          printBackground: true,
          displayHeaderFooter: true,
          headerTemplate: '<div></div>',
          footerTemplate:
            '<div style="width:100%;font-size:9px;color:#64748b;text-align:center;font-family:sans-serif;">XERIF-AI AGENT — صفحة <span class="pageNumber"></span> من <span class="totalPages"></span></div>',
          margin: { top: '16mm', bottom: '16mm', left: '14mm', right: '14mm' },
        });

        return {
          isBinary: true,
          filename: `${baseName}.pdf`,
          mimeType: 'application/pdf',
          buffer: pdfBuffer,
        };
      } finally {
        await browser.close();
      }
    }

    // 7. الحزمة الكاملة القابلة لإعادة الاستيراد في XERIF-AI (.xerif.json)
    const portableBundle = {
      format: 'XERIF_AI_PORTABLE_SESSION_V1',
      exportedAt: new Date().toISOString(),
      sessionId: conv.sessionId,
      title: conv.title,
      activeWorkspace: conv.activeWorkspace,
      sessionState,
      messages: conv.messages || [],
    };
    return {
      isBinary: false,
      filename: `${baseName}.xerif.json`,
      mimeType: 'application/json; charset=utf-8',
      content: JSON.stringify(portableBundle, null, 2),
    };
  }
}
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

## `backend\src\services\sharedChatReaderTool.js`

```javascript
import { chromium } from 'playwright-core';
import { memoryManager } from '../core/memory/MemoryManager.js';
import { promptBuilder } from '../core/agent/PromptBuilder.js';
import { findInstalledBrowserExecutable } from '../utils/browserLauncher.js';

function sanitizeFilename(name) {
  return String(name || 'xerif-session')
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 70);
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * تحويل كتل الأكواد والنصوص داخل الرسالة إلى HTML منسق يدعم العربية والأكواد LTR
 */
function formatMessageContentToHtml(rawText = '') {
  const codeBlocks = [];
  const withPlaceholders = String(rawText).replace(
    /```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)```/g,
    (_, lang, code) => {
      const idx = codeBlocks.length;
      codeBlocks.push({
        lang: lang || 'code',
        code: escapeHtml(code.trim()),
      });
      return `__XERIF_CODE_BLOCK_${idx}__`;
    }
  );

  let html = escapeHtml(withPlaceholders)
    .replace(/`([^`\n]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/^### (.+)$/gm, '<h4>$1</h4>')
    .replace(/^## (.+)$/gm, '<h3>$1</h3>')
    .replace(/\n/g, '<br/>');

  codeBlocks.forEach((block, idx) => {
    const blockHtml = `
      <div class="code-wrapper" dir="ltr">
        <div class="code-header">${escapeHtml(block.lang)}</div>
        <pre><code>${block.code}</code></pre>
      </div>`;
    html = html.replace(`__XERIF_CODE_BLOCK_${idx}__`, blockHtml);
  });

  return html;
}

export class ConversationExportService {
  /**
   * بناء حزمة نقل السياق الذكية (AI Handoff Context Pack) لـ Gemini أو Claude
   */
  static buildAiHandoffMarkdown(conv, sessionState, { targetAgent = 'Gemini / Claude', includeSteps = true } = {}) {
    const stateSummary = sessionState?.narrativeSummary?.trim()
      ? sessionState.narrativeSummary.trim()
      : 'لا يوجد ملخص مضغوط بعد؛ اعتمد على سجل المحادثة أدناه.';

    const artifactsList = Object.entries(sessionState?.artifacts || {});
    const artifactsSection =
      artifactsList.length > 0
        ? artifactsList
            .map(([filePath, info]) => `- \`${filePath}\` — (${info.digest})`)
            .join('\n')
        : '- لم يتم تسجيل تعديلات ملفات في سجل الحالة.';

    const transcript = (conv.messages || [])
      .map((m, idx) => {
        const speaker = m.role === 'user' ? '👤 المستخدم (User)' : '🤖 الوكيل السابق (XERIF-AI AGENT)';
        let stepsNote = '';

        if (includeSteps && Array.isArray(m.executionSteps) && m.executionSteps.length > 0) {
          const toolsSummary = m.executionSteps
            .map((s) => `  - الأداة: \`${s.toolName}\` | الحالة: \`${s.status}\`${s.toolInput?.targetPath ? ` | المسار: \`${s.toolInput.targetPath}\`` : ''}`)
            .join('\n');
          stepsNote = `\n<executed_tools>\n${toolsSummary}\n</executed_tools>\n`;
        }

        return `### [${idx + 1}] ${speaker}\n${stepsNote}\n${m.content}`;
      })
      .join('\n\n---\n\n');

    return `# XERIF-AI AGENT — حزمة نقل السياق الهندسي (${targetAgent})

> **[تعليمات نظامية للوكيل المستلم — SYSTEM HANDOFF DIRECTIVE]**
> أنت الآن تستلم جلسة عمل هندسية وبرمجية مستمرة تم تصديرها من نظام **XERIF-AI AGENT**.
> 1. اقرأ قسم **<session_state>** و **<modified_artifacts>** لفهم ما تم إنجازه بدقة.
> 2. لا تُعد كتابة الملفات أو الأكواد التي تم اعتمادها بالفعل إلا إذا طُلب تعديلها.
> 3. التزم بلغة المستخدم (العربية للشرح، والإنجليزية للأكواد والمسارات).
> 4. فور قراءة هذا الملف، لخّص في 3 أسطر أين توقفنا واسألني عن الخطوة التالية (أو نفّذ آخر طلب معلق في المحادثة مباشرة).

---

## <session_state>
- **عنوان الجلسة:** ${conv.title || conv.sessionId}
- **معرّف الجلسة:** \`${conv.sessionId}\`
- **مسار مساحة العمل:** \`${conv.activeWorkspace}\`
- **تاريخ التصدير:** ${new Date().toISOString()}

### الملخص التنفيذي لما تم إنجازه:
${stateSummary}

### <modified_artifacts> (الملفات المُنشأة أو المعدّلة):
${artifactsSection}
</session_state>

---

## <conversation_transcript>
${transcript}
</conversation_transcript>
`;
  }

  /**
   * بناء صيغة XML مهيكلة خصيصاً لـ Claude (Claude Projects & Artifacts)
   */
  static buildClaudeXmlHandoff(conv, sessionState) {
    const artifactsXml = Object.entries(sessionState?.artifacts || {})
      .map(
        ([filePath, info]) =>
          `    <artifact path="${escapeHtml(filePath)}" updatedAt="${escapeHtml(info.updatedAt || '')}">${escapeHtml(info.digest || '')}</artifact>`
      )
      .join('\n');

    const turnsXml = (conv.messages || [])
      .map(
        (m, i) => `  <turn index="${i + 1}" role="${escapeHtml(m.role)}">
    <content><![CDATA[
${String(m.content || '').replace(/\]\]>/g, ']]]]><![CDATA[>')}
    ]]></content>
  </turn>`
      )
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<xerif_ai_handoff>
  <system_instruction>
    You are resuming an active engineering session exported from XERIF-AI AGENT.
    Respect all prior architectural decisions, file paths, and user language preferences (Arabic explanations, English code).
    Acknowledge the current state briefly and continue from the final turn.
  </system_instruction>
  <session_metadata>
    <title>${escapeHtml(conv.title || conv.sessionId)}</title>
    <session_id>${escapeHtml(conv.sessionId)}</session_id>
    <workspace>${escapeHtml(conv.activeWorkspace || '')}</workspace>
    <exported_at>${new Date().toISOString()}</exported_at>
  </session_metadata>
  <executive_summary><![CDATA[
${sessionState?.narrativeSummary || 'No summary generated yet.'}
  ]]></executive_summary>
  <modified_artifacts>
${artifactsXml || '    <!-- No tracked file artifacts -->'}
  </modified_artifacts>
  <conversation_history>
${turnsXml}
  </conversation_history>
</xerif_ai_handoff>`;
  }

  /**
   * بناء قالب HTML عالي الجودة للطباعة إلى PDF
   */
  static buildPrintableHtml(conv, sessionState, { includeSteps = true } = {}) {
    const messagesHtml = (conv.messages || [])
      .map((m) => {
        const isUser = m.role === 'user';
        const roleLabel = isUser ? '👤 المستخدم' : '🤖 XERIF-AI AGENT';
        const modelBadge =
          !isUser && m.meta?.model ? `<span class="model-tag" dir="ltr">${escapeHtml(m.meta.model)}</span>` : '';

        let stepsHtml = '';
        if (includeSteps && !isUser && Array.isArray(m.executionSteps) && m.executionSteps.length > 0) {
          const items = m.executionSteps
            .map(
              (s) =>
                `<li><strong dir="ltr">${escapeHtml(s.toolName)}</strong> — <span>${escapeHtml(s.status)}</span>${
                  s.toolInput?.targetPath ? ` (<code dir="ltr">${escapeHtml(s.toolInput.targetPath)}</code>)` : ''
                }</li>`
            )
            .join('');
          stepsHtml = `<div class="steps-box"><div class="steps-title">⚙️ خطوات التنفيذ المستقلة (${m.executionSteps.length}):</div><ul>${items}</ul></div>`;
        }

        return `
          <div class="msg-card ${isUser ? 'msg-user' : 'msg-assistant'}">
            <div class="msg-header">
              <span class="role-badge">${roleLabel}</span>
              ${modelBadge}
            </div>
            ${stepsHtml}
            <div class="msg-body">${formatMessageContentToHtml(m.content)}</div>
          </div>`;
      })
      .join('\n');

    const summarySection = sessionState?.narrativeSummary
      ? `<div class="summary-card">
          <h3>📌 الملخص التنفيذي للجلسة</h3>
          <p>${escapeHtml(sessionState.narrativeSummary).replace(/\n/g, '<br/>')}</p>
        </div>`
      : '';

    return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(conv.title || conv.sessionId)}</title>
  <style>
    @page {
      size: A4;
      margin: 16mm 14mm;
    }
    * { box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      line-height: 1.7;
      font-size: 13px;
      margin: 0;
      padding: 0;
    }
    .doc-header {
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
      color: #f8fafc;
      padding: 20px 24px;
      border-radius: 12px;
      margin-bottom: 18px;
      border-bottom: 4px solid #0284c7;
    }
    .doc-header h1 {
      margin: 0 0 8px 0;
      font-size: 20px;
      color: #38bdf8;
    }
    .meta-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      font-size: 11px;
      color: #cbd5e1;
    }
    .meta-item code {
      background: rgba(255,255,255,0.1);
      padding: 2px 6px;
      border-radius: 4px;
      color: #e2e8f0;
    }
    .summary-card {
      background: #f0f9ff;
      border: 1px solid #bae6fd;
      border-right: 4px solid #0284c7;
      border-radius: 10px;
      padding: 14px 18px;
      margin-bottom: 20px;
    }
    .summary-card h3 {
      margin: 0 0 6px 0;
      font-size: 14px;
      color: #0369a1;
    }
    .summary-card p { margin: 0; font-size: 12.5px; color: #1e293b; }
    .msg-card {
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 14px 16px;
      margin-bottom: 14px;
      page-break-inside: avoid;
    }
    .msg-user {
      background: #f8fafc;
      border-right: 4px solid #64748b;
    }
    .msg-assistant {
      background: #ffffff;
      border-right: 4px solid #2563eb;
    }
    .msg-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
      padding-bottom: 6px;
      border-bottom: 1px solid #f1f5f9;
    }
    .role-badge {
      font-weight: 700;
      font-size: 12.5px;
      color: #1e293b;
    }
    .model-tag {
      font-family: Consolas, monospace;
      font-size: 10.5px;
      background: #eff6ff;
      color: #1d4ed8;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid #bfdbfe;
    }
    .steps-box {
      background: #f8fafc;
      border: 1px dashed #cbd5e1;
      border-radius: 6px;
      padding: 8px 12px;
      margin-bottom: 10px;
      font-size: 11px;
      color: #475569;
    }
    .steps-title { font-weight: 700; margin-bottom: 4px; }
    .steps-box ul { margin: 0; padding-right: 18px; }
    .inline-code {
      font-family: Consolas, monospace;
      background: #f1f5f9;
      color: #be123c;
      padding: 1px 5px;
      border-radius: 4px;
      font-size: 11.5px;
    }
    .code-wrapper {
      margin: 10px 0;
      border-radius: 8px;
      overflow: hidden;
      border: 1px solid #cbd5e1;
      background: #0f172a;
      color: #f8fafc;
    }
    .code-header {
      background: #1e293b;
      color: #38bdf8;
      font-family: Consolas, monospace;
      font-size: 10.5px;
      padding: 4px 12px;
      text-transform: uppercase;
    }
    pre {
      margin: 0;
      padding: 10px 12px;
      font-family: Consolas, 'Courier New', monospace;
      font-size: 11px;
      line-height: 1.5;
      white-space: pre-wrap;
      word-break: break-word;
    }
  </style>
</head>
<body>
  <div class="doc-header">
    <h1>${escapeHtml(conv.title || 'تقرير محادثة XERIF-AI AGENT')}</h1>
    <div class="meta-grid">
      <div class="meta-item">المعرّف: <code dir="ltr">${escapeHtml(conv.sessionId)}</code></div>
      <div class="meta-item">مسار العمل: <code dir="ltr">${escapeHtml(conv.activeWorkspace || '')}</code></div>
      <div class="meta-item">عدد الرسائل: <strong>${(conv.messages || []).length}</strong></div>
      <div class="meta-item">تاريخ التصدير: <strong>${new Date().toLocaleDateString('ar-DZ')}</strong></div>
    </div>
  </div>
  ${summarySection}
  ${messagesHtml}
</body>
</html>`;
  }

  /**
   * الدالة الموحدة للتصدير بجميع الصيغ
   */
  static async exportSession(sessionId, { format = 'handoff_md', includeSteps = true } = {}) {
    const conv = await memoryManager.getOrCreateConversation(sessionId);
    const sessionState = promptBuilder.loadSessionState(sessionId);
    const baseName = sanitizeFilename(conv.title || sessionId);

    if (format === 'pdf') {
      const executablePath = findInstalledBrowserExecutable();
      if (!executablePath) {
        throw new Error('لم يتم العثور على متصفح Edge أو Chrome لتوليد ملف PDF.');
      }

      const html = this.buildPrintableHtml(conv, sessionState, { includeSteps });
      const browser = await chromium.launch({
        executablePath,
        headless: true,
        args: ['--no-sandbox'],
      });

      try {
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: 'domcontentloaded' });
        const pdfBuffer = await page.pdf({
          format: 'A4',
          printBackground: true,
          displayHeaderFooter: true,
          headerTemplate: '<div></div>',
          footerTemplate:
            '<div style="width:100%;font-size:9px;color:#64748b;text-align:center;font-family:sans-serif;">XERIF-AI AGENT — صفحة <span class="pageNumber"></span> من <span class="totalPages"></span></div>',
          margin: { top: '16mm', bottom: '16mm', left: '14mm', right: '14mm' },
        });

        return {
          isBinary: true,
          filename: `${baseName}.pdf`,
          mimeType: 'application/pdf',
          buffer: pdfBuffer,
        };
      } finally {
        await browser.close();
      }
    }

    if (format === 'claude_xml') {
      return {
        isBinary: false,
        filename: `${baseName}_claude_handoff.xml`,
        mimeType: 'application/xml; charset=utf-8',
        content: this.buildClaudeXmlHandoff(conv, sessionState),
      };
    }

    if (format === 'json') {
      const portableBundle = {
        format: 'XERIF_AI_PORTABLE_SESSION_V1',
        exportedAt: new Date().toISOString(),
        sessionId: conv.sessionId,
        title: conv.title,
        activeWorkspace: conv.activeWorkspace,
        sessionState,
        messages: conv.messages || [],
      };
      return {
        isBinary: false,
        filename: `${baseName}.xerif.json`,
        mimeType: 'application/json; charset=utf-8',
        content: JSON.stringify(portableBundle, null, 2),
      };
    }

    // الافتراضي: حزمة نقل السياق الذكية (handoff_md / md)
    return {
      isBinary: false,
      filename: `${baseName}_AI_Handoff.md`,
      mimeType: 'text/markdown; charset=utf-8',
      content: this.buildAiHandoffMarkdown(conv, sessionState, { includeSteps }),
    };
  }
}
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
        description:
          'Full file content for write_file (omit inside JSON when providing raw content in <XERIF_FILE_CONTENT>...</XERIF_FILE_CONTENT> block after JSON)',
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
          throw new Error(
            'Missing file content for write_file. Output your JSON toolCall without "content" and immediately append <XERIF_FILE_CONTENT>your raw code</XERIF_FILE_CONTENT> after the JSON block.'
          );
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
        const ignoreDirs = new Set([
          'node_modules',
          '.git',
          '.next',
          'dist',
          'build',
          'vector_store',
          '__pycache__',
        ]);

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

## `backend\src\utils\browserLauncher.js`

```javascript
import fs from 'node:fs';

export function findInstalledBrowserExecutable() {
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
```

---

## `backend\src\utils\keyPool.js`

```javascript
export class KeyPool {
  constructor(prefix, keys = [], defaultCooldownMs = 60_000) {
    this.prefix = prefix;
    this.defaultCooldownMs = defaultCooldownMs;
    this.pointer = 0;
    this.keys = (Array.isArray(keys) ? keys : [])
      .filter((k) => typeof k === 'string' && k.trim().length > 0)
      .map((value, idx) => ({
        id: `${prefix}_KEY_${idx + 1}`,
        value: value.trim(),
        cooldownUntil: 0,
        quarantineReason: null,
        usageCount: 0,
        errorCount: 0,
      }));
  }

  /**
   * يعيد true فقط إذا كان هناك مفتاح واحد على الأقل جاهز للعمل حالياً
   * مما يجعل ModelRouter يتجاوز المزوّد في 0ms إذا كانت كل مفاتيحه معزولة
   */
  hasKeys() {
    if (this.keys.length === 0) return false;
    const now = Date.now();
    return this.keys.some((k) => k.cooldownUntil <= now);
  }

  getNextKey() {
    if (this.keys.length === 0) return null;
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

  markRateLimited(keyId, customCooldownMs = null, reason = 'RATE_LIMIT') {
    const target = this.keys.find((k) => k.id === keyId);
    if (target) {
      const duration = customCooldownMs || this.defaultCooldownMs;
      target.errorCount += 1;
      target.cooldownUntil = Date.now() + duration;
      target.quarantineReason = reason;
      const label = duration >= 3_600_000 ? `${Math.round(duration / 3_600_000)}h` : `${Math.round(duration / 1000)}s`;
      console.warn(`[XERIF-AI KeyPool:${this.prefix}] ⚠️ تم عزل ${keyId} لمدة ${label} (${reason}).`);
    }
  }

  getStats() {
    const now = Date.now();
    return {
      provider: this.prefix,
      totalKeys: this.keys.length,
      availableKeys: this.keys.filter((k) => k.cooldownUntil <= now).length,
      details: this.keys.map((k) => ({
        id: k.id,
        status:
          k.cooldownUntil <= now
            ? 'READY'
            : `${k.quarantineReason || 'COOLDOWN'} (${Math.ceil((k.cooldownUntil - now) / 1000)}s)`,
        usageCount: k.usageCount,
        errorCount: k.errorCount,
      })),
    };
  }
}
```

---

## `backend\src\utils\selfHealingParser.js`

```javascript
/**
 * XERIF-AI Self-Healing Parser (Silicon Valley Production Edition)
 * يعالج: كتل التفكير، JSON المقطوع، مسارات ويندوز غير المهربة، وترويسات النصوص المضللة
 */
export class SelfHealingParser {
  /**
   * إزالة وسوم التفكير الداخلي (<think>...</think>) من نماذج الاستدلال
   */
  static stripThinkingBlocks(rawText) {
    if (!rawText || typeof rawText !== 'string') return '';
    let cleaned = rawText
      .replace(/<think>[\s\S]*?<\/think>/gi, '')
      .replace(/<thinking>[\s\S]*?<\/thinking>/gi, '')
      .trim();

    // في حال انقطع النموذج داخل وسم <think> مفتوح قبل الإغلاق، نقتطع ما قبله إذا وُجد كائن JSON
    if (/^<think>/i.test(cleaned)) {
      const jsonStart = cleaned.indexOf('{');
      if (jsonStart !== -1) {
        cleaned = cleaned.slice(jsonStart);
      }
    }

    return cleaned.trim();
  }

  /**
   * تحديد نقطة البداية الحقيقية لـ JSON وتجاهل الترويسات غير الصالحة مثل [ Requests ]
   */
  static findJsonStartIndex(text) {
    const objectStart = text.indexOf('{');
    let searchFrom = 0;

    while (searchFrom < text.length) {
      const arrayStart = text.indexOf('[', searchFrom);
      if (arrayStart === -1) break;

      // إذا كان الكائن '{' يسبق المصفوفة '[' فالأولوية للكائن
      if (objectStart !== -1 && objectStart < arrayStart) {
        return objectStart;
      }

      // التحقق من أن '[' بداية مصفوفة JSON حقيقية وليست ترويسة نصية مثل [ Requests ]
      const afterBracket = text.slice(arrayStart + 1).trimStart();
      if (/^[\{\[\"\d\-tfn\]]/.test(afterBracket)) {
        return arrayStart;
      }

      searchFrom = arrayStart + 1;
    }

    return objectStart;
  }

  /**
   * آلة حالة لإصلاح JSON المقطوع، مسارات ويندوز، والأسطر الجديدة غير المهربة داخل السلاسل
   */
  static repairJsonStateMachine(rawCandidate) {
    // إصلاح شذوذ التنسيق الشائع في النماذج مثل "key",":", ""
    const preNormalized = rawCandidate.replace(/"\s*,\s*":"\s*,\s*/g, '": ');

    let result = '';
    const stack = [];
    let inString = false;
    let escaped = false;

    for (let i = 0; i < preNormalized.length; i++) {
      const ch = preNormalized[i];

      if (inString) {
        if (escaped) {
          const isValidUnicode = ch === 'u' && /^[0-9a-fA-F]{4}$/.test(preNormalized.slice(i + 1, i + 5));
          if ('"\\/bfnrt'.includes(ch) || isValidUnicode) {
            result += ch;
          } else {
            // تصحيح مسارات ويندوز مثل E:\XERIF أو \workspace تلقائياً
            result += '\\' + ch;
          }
          escaped = false;
          continue;
        }

        if (ch === '\\') {
          result += ch;
          escaped = true;
          continue;
        }

        if (ch === '"') {
          inString = false;
          result += ch;
          continue;
        }

        // تهريب محارف التحكم والأسطر الجديدة الخام داخل النصوص
        if (ch === '\n') {
          result += '\\n';
          continue;
        }
        if (ch === '\r') {
          result += '\\r';
          continue;
        }
        if (ch === '\t') {
          result += '\\t';
          continue;
        }
        if (ch.charCodeAt(0) < 0x20) {
          result += ' ';
          continue;
        }

        result += ch;
      } else {
        if (ch === '"') {
          inString = true;
          result += ch;
        } else if (ch === '{' || ch === '[') {
          stack.push(ch);
          result += ch;
        } else if (ch === '}' || ch === ']') {
          const expectedOpen = ch === '}' ? '{' : '[';
          if (stack.length > 0 && stack[stack.length - 1] === expectedOpen) {
            // إزالة الفاصلة الزائدة قبل الإغلاق إن وُجدت
            result = result.replace(/,\s*$/, '');
            stack.pop();
            result += ch;

            // التوقف فور اكتمال الكائن الجذري لتجاهل أي نص إضافي بعد JSON
            if (stack.length === 0) {
              return result;
            }
          }
        } else {
          result += ch;
        }
      }
    }

    // --- مرحلة الإنقاذ إذا انقطع رد النموذج في المنتصف (Truncated Response) ---
    if (escaped) {
      result = result.slice(0, -1);
    }

    if (inString) {
      result += '"';
    }

    // إزالة أي مفتاح ناقص أو فاصلة معلقة في نهاية النص المقطوع
    result = result
      .replace(/,\s*"[^"]*"\s*:\s*$/, '')
      .replace(/,\s*"[^"]*"\s*$/, '')
      .replace(/,\s*$/, '');

    // إغلاق جميع الأقواس المفتوحة بالترتيب العكسي
    while (stack.length > 0) {
      const open = stack.pop();
      result += open === '{' ? '}' : ']';
    }

    return result;
  }

  /**
   * تحليل وإصلاح JSON مع التحقق من المفاتيح الإلزامية
   */
  static parseJSON(rawText, requiredKeys = []) {
    const cleaned = this.stripThinkingBlocks(rawText);
    if (!cleaned) {
      const err = new Error('Empty response received from model.');
      err.isFormatError = true;
      throw err;
    }

    let withoutFences = cleaned;
    const fencedMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)(?:```|$)/i);
    if (fencedMatch && fencedMatch[1] && (fencedMatch[1].trim().startsWith('{') || fencedMatch[1].trim().startsWith('['))) {
      withoutFences = fencedMatch[1].trim();
    }

    const startIdx = this.findJsonStartIndex(withoutFences);
    if (startIdx === -1) {
      const err = new Error(`No valid JSON structure found in response: "${withoutFences.slice(0, 45)}..."`);
      err.isFormatError = true;
      throw err;
    }

    const candidate = withoutFences.slice(startIdx);
    const healedJsonString = this.repairJsonStateMachine(candidate);

    let parsed;
    try {
      parsed = JSON.parse(healedJsonString);
    } catch (jsonErr) {
      const err = new Error(`Unrecoverable JSON syntax: ${jsonErr.message}`);
      err.isFormatError = true;
      throw err;
    }

    // فك التغليف التلقائي إذا أعاد النموذج مصفوفة تحتوي على كائن قرار واحد
    if (Array.isArray(parsed) && parsed.length === 1 && typeof parsed[0] === 'object' && parsed[0] !== null) {
      parsed = parsed[0];
    }

    if (requiredKeys.length > 0 && typeof parsed === 'object' && parsed !== null) {
      const missing = requiredKeys.filter((key) => !(key in parsed) || parsed[key] === undefined);
      if (missing.length > 0) {
        const err = new Error(`JSON missing required keys: ${missing.join(', ')}`);
        err.isFormatError = true;
        throw err;
      }
    }

    return parsed;
  }

  /**
   * استخراج نص مقروء نظيف ومنع تسرب JSON خام إلى واجهة المستخدم عند تعثر التحليل
   */
  static extractReadableFallback(rawText) {
    const cleaned = this.stripThinkingBlocks(rawText);
    const finalMatch = cleaned.match(/"finalResponse"\s*:\s*"((?:[^"\\]|\\.)*)(?:"|$)/);
    if (finalMatch && finalMatch[1]?.trim()) {
      return finalMatch[1]
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, '')
        .replace(/\\t/g, '\t')
        .replace(/\\"/g, '"')
        .replace(/\\\\/g, '\\')
        .trim();
    }
    if (cleaned.trim().startsWith('{') || cleaned.trim().startsWith('[')) {
      return '⚠️ تعذر تحليل استجابة النموذج المهيكلة لهذه الخطوة. يرجى إعادة المحاولة أو التبديل إلى الوضع السحابي.';
    }
    return cleaned;
  }

  /**
   * استخراج كتل الأكواد البرمجية لعرضها في استوديو الأكواد
   */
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

## `backend\src\utils\zipBuilder.js`

```javascript
import zlib from 'node:zlib';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * إنشاء Buffer لملف ZIP قياسي متوافق مع مواصفات PKWARE و UTF-8
 * @param {Array<{ name: string, content: string | Buffer }>} files
 */
export function createZipBuffer(files) {
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf8');
    const rawBuf = Buffer.isBuffer(file.content)
      ? file.content
      : Buffer.from(String(file.content), 'utf8');
    const compressedBuf = zlib.deflateRawSync(rawBuf);
    const checksum = crc32(rawBuf);

    // Local File Header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // Signature
    localHeader.writeUInt16LE(20, 4); // Version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 flag
    localHeader.writeUInt16LE(8, 8); // Deflate compression
    localHeader.writeUInt16LE(0, 10); // Mod time
    localHeader.writeUInt16LE(0, 12); // Mod date
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(compressedBuf.length, 18);
    localHeader.writeUInt32LE(rawBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // Extra field length

    localChunks.push(localHeader, nameBuf, compressedBuf);

    // Central Directory File Header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // Signature
    centralHeader.writeUInt16LE(20, 4); // Version made by
    centralHeader.writeUInt16LE(20, 6); // Version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10); // Deflate
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(compressedBuf.length, 20);
    centralHeader.writeUInt32LE(rawBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // Extra len
    centralHeader.writeUInt16LE(0, 32); // Comment len
    centralHeader.writeUInt16LE(0, 34); // Disk start
    centralHeader.writeUInt16LE(0, 36); // Internal attrs
    centralHeader.writeUInt32LE(0, 38); // External attrs
    centralHeader.writeUInt32LE(offset, 42); // Relative offset of local header

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressedBuf.length;
  }

  const centralDirBuf = Buffer.concat(centralChunks);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // EOCD signature
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, centralDirBuf, eocd]);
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

## `frontend\xerivai2.md`

```markdown
# Project Structure

```text
frontend/
    ├── .gitkeep
    ├── next.config.mjs
    ├── package.json
    ├── postcss.config.mjs
    ├── tailwind.config.js
    ├── xerivai2.md
├── src/
    ├── app/
        ├── globals.css
        ├── layout.js
        ├── page.js
    ├── components/
        ├── ArtifactsPanel.jsx
        ├── ExecutionTimeline.jsx
        ├── ExportModal.jsx
        ├── SettingsModal.jsx
        ├── Sidebar.jsx
        ├── SystemDrawer.jsx
        ├── VoiceModal.jsx
    ├── lib/
        ├── api.js
```


---

# Source Code

## `package.json`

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

## `tailwind.config.js`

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

## `xerivai2.md`

```markdown

```

---

## `src\app\globals.css`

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

## `src\app\layout.js`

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

## `src\app\page.js`

```javascript
'use client';

import React, { useState, useEffect, useRef } from 'react';
import ExportModal from "../components/ExportModal";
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
      const fileContent = step.toolInput?.content || step.toolOutput?.content;
      if (
        step.toolName === 'fs_manager' &&
        (step.toolInput?.operation === 'write_file' || step.toolInput?.operation === 'patch_file') &&
        fileContent
      ) {
        const filePath = step.toolOutput?.path || step.toolInput?.targetPath || 'artifact.txt';
        const fileName = filePath.split(/[\\/]/).pop();
        const ext = (fileName.split('.').pop() || 'plaintext').toLowerCase();
        artifacts.push({
          title: fileName,
          filePath,
          language: ext,
          code: fileContent,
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
  const [exportModalOpen, setExportModalOpen] = useState(false);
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

      <ExportModal isOpen={exportModalOpen} onClose={() => setExportModalOpen(false)} sessionId={sessionId} />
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

## `src\components\ArtifactsPanel.jsx`

```javascript
'use client';

import React, { useState } from 'react';
import { Code2, Eye, Copy, Check, Download, X, Save, FolderCheck } from 'lucide-react';
import { writeArtifactToDisk } from '../lib/api';

const EXT_MAP = {
  javascript: 'js',
  js: 'js',
  jsx: 'jsx',
  typescript: 'ts',
  tsx: 'tsx',
  python: 'py',
  py: 'py',
  html: 'html',
  css: 'css',
  json: 'json',
  bash: 'sh',
  powershell: 'ps1',
  markdown: 'md',
  md: 'md',
};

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
  const [isResizing, setIsResizing] = useState(false);
  const [savePath, setSavePath] = useState('');
  const [showSaveBar, setShowSaveBar] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');

  if ((!artifacts || artifacts.length === 0) && modifiedFiles.length === 0) return null;

  const active = artifacts[Math.min(selectedIdx, Math.max(0, artifacts.length - 1))] || {
    language: 'plaintext',
    code: '',
  };
  const isHtml = active.language === 'html' || active.code.trim().startsWith('<!DOCTYPE html');
  const resolvedExt = EXT_MAP[active.language?.toLowerCase()] || 'txt';

  const startResize = (e) => {
    e.preventDefault();
    setIsResizing(true);
    const startX = e.clientX;
    const startW = panelWidth;
    const onMove = (moveEvent) => {
      const delta = moveEvent.clientX - startX;
      setPanelWidth(Math.min(820, Math.max(360, startW + delta)));
    };
    const onUp = () => {
      setIsResizing(false);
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
    const filename = active.title || `xerif_artifact_${selectedIdx + 1}.${resolvedExt}`;
    const blob = new Blob([active.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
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
                  {art.title || `Snippet #${idx + 1}`} ({art.language || 'code'})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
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
            type="button"
            onClick={() => setViewMode('code')}
            className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 ${
              viewMode === 'code' ? 'bg-obsidian-800 text-cyan-300 font-semibold' : 'text-slate-400'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" /> الكود المصدري
          </button>
          {isHtml && (
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 ${
                viewMode === 'preview' ? 'bg-obsidian-800 text-emerald-300 font-semibold' : 'text-slate-400'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> معاينة حية
            </button>
          )}
          <button
            type="button"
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
            type="button"
            onClick={handleCopy}
            className="px-2.5 py-1 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-xs text-slate-300 flex items-center gap-1"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'تم النسخ' : 'نسخ الكود'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="px-2.5 py-1 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-xs text-slate-300 flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تحميل الملف</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const defaultName = active.title || `generated_${selectedIdx + 1}.${resolvedExt}`;
              setSavePath(`${workspacePath}\\${defaultName}`);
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
            className={`w-full h-full bg-white border-0 ${isResizing ? 'pointer-events-none' : ''}`}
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

## `src\components\ExecutionTimeline.jsx`

```javascript
'use client';

import React, { useState, memo } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  Loader2,
  ShieldAlert,
  BrainCircuit,
  Copy,
  Check,
} from 'lucide-react';

const SENSITIVE_KEY_PATTERN = /api[-_]?key|password|passwd|token|secret|authorization|credential/i;

function maskSensitiveData(data) {
  if (!data || typeof data !== 'object') return data;
  try {
    return JSON.parse(
      JSON.stringify(data, (key, value) => {
        if (key && SENSITIVE_KEY_PATTERN.test(key) && typeof value === 'string') {
          return value.length > 8 ? `${value.slice(0, 4)}...${value.slice(-4)}` : '********';
        }
        return value;
      })
    );
  } catch {
    return data;
  }
}

const ExecutionTimeline = memo(function ExecutionTimeline({
  steps = [],
  liveEvents = [],
  pendingApproval = null,
  onApproveAction,
  isRunning = false,
}) {
  const [expanded, setExpanded] = useState(true);
  const [copiedStepIdx, setCopiedStepIdx] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);

  if (steps.length === 0 && liveEvents.length === 0 && !pendingApproval && !isRunning) {
    return null;
  }

  const visibleLiveEvents = liveEvents.slice(-10);

  const handleCopyPayload = async (payload, idx) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(maskSensitiveData(payload), null, 2));
      setCopiedStepIdx(idx);
      setTimeout(() => setCopiedStepIdx(null), 1800);
    } catch {
      // تجاهل أخطاء الحافظة في البيئات المقيدة
    }
  };

  const handleApprovalClick = async (approvalId, approved) => {
    if (!onApproveAction || submittingId === approvalId) return;
    setSubmittingId(approvalId);
    try {
      await onApproveAction(approvalId, approved);
    } finally {
      setSubmittingId(null);
    }
  };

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
          {/* عرض آخر 10 أحداث حية أثناء التنفيذ */}
          {isRunning && visibleLiveEvents.length > 0 && (
            <div className="space-y-1.5 border-r-2 border-cyan-500/50 pr-3">
              {visibleLiveEvents.map((ev, i) => (
                <div
                  key={ev.id || `${ev.type}-${ev.timestamp || i}`}
                  className="text-slate-300 flex items-start gap-2"
                >
                  <span className="text-cyan-400 font-mono shrink-0">[{ev.type}]</span>
                  <span className="break-words">
                    {ev.message || ev.thought || (ev.toolName ? `تشغيل الأداة: ${ev.toolName}` : '')}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* عرض الخطوات المكتملة */}
          {steps.map((step, idx) => {
            const safeInput = step.toolInput ? maskSensitiveData(step.toolInput) : null;

            return (
              <div
                key={step.id || `${step.toolName}-${step.durationMs || 0}-${idx}`}
                className="p-2.5 rounded-lg bg-obsidian-900 border border-obsidian-800 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-slate-200">
                    {step.status === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : step.status === 'error' ? (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                    <span className="font-mono text-cyan-300">{step.toolName}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {safeInput && (
                      <button
                        type="button"
                        onClick={() => handleCopyPayload(safeInput, idx)}
                        className="px-1.5 py-0.5 rounded bg-obsidian-950 hover:bg-obsidian-800 text-[10px] text-slate-400 hover:text-slate-200 flex items-center gap-1 transition"
                        title="نسخ معاملات الأداة"
                      >
                        {copiedStepIdx === idx ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedStepIdx === idx ? 'نُسخ' : 'نسخ'}</span>
                      </button>
                    )}
                    {step.durationMs > 0 && (
                      <span className="text-[11px] text-slate-500 font-mono" dir="ltr">
                        {step.durationMs}ms
                      </span>
                    )}
                  </div>
                </div>

                {step.thought && (
                  <p className="text-slate-400 leading-relaxed break-words">{step.thought}</p>
                )}

                {safeInput && (
                  <pre
                    dir="ltr"
                    className="p-2 rounded bg-obsidian-950 text-[11px] text-slate-300 overflow-x-auto max-h-56 font-mono"
                  >
                    {JSON.stringify(safeInput, null, 2)}
                  </pre>
                )}
              </div>
            );
          })}

          {/* بطاقة طلب الموافقة البشرية للأدوات الخطرة (Human-in-the-Loop) */}
          {pendingApproval && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-300 font-bold">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>تأكيد أمني مطلوب قبل تنفيذ: {pendingApproval.toolName}</span>
              </div>
              <pre
                dir="ltr"
                className="p-2 rounded bg-obsidian-950 text-[11px] text-amber-200 overflow-x-auto max-h-56 font-mono"
              >
                {JSON.stringify(
                  maskSensitiveData(pendingApproval.arguments || pendingApproval.toolArgs),
                  null,
                  2
                )}
              </pre>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={submittingId === pendingApproval.approvalId}
                  onClick={() => handleApprovalClick(pendingApproval.approvalId, true)}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5 transition"
                >
                  {submittingId === pendingApproval.approvalId && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>موافقة وتنفيذ الآن</span>
                </button>
                <button
                  type="button"
                  disabled={submittingId === pendingApproval.approvalId}
                  onClick={() => handleApprovalClick(pendingApproval.approvalId, false)}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-600 disabled:opacity-50 text-white font-semibold transition"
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
});

export default ExecutionTimeline;
```

---

## `src\components\ExportModal.jsx`

```javascript
﻿'use client';

import React, { useState } from 'react';
import {
  X, Archive, BrainCircuit, Code2, MessageSquareShare,
  FileText, FileJson, Download, Copy, Check, Loader2,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050';

const EXPORT_OPTIONS = [
  {
    id: 'pdf',
    platform: 'طباعة وأرشفة',
    title: 'تقرير PDF احترافي منظم (RTL)',
    desc: 'ملف PDF عربي منسق مع صناديق الأكواد الملوّنة وبيانات الجلسة وترقيم الصفحات.',
    howToUse: 'اضغط "تحميل الملف" بالأسفل ليتم توليد ملف PDF وتنزيله مباشرة.',
    icon: FileText,
    accent: 'text-rose-400 border-rose-500/40 bg-rose-500/10',
    supportsCopy: false,
    supportsScope: false,
  },
  {
    id: 'gemini_zip',
    platform: 'Google Gemini',
    title: 'أرشيف المحادثات الرسمي لـ Gemini (.zip)',
    desc: 'متوافق مباشرة مع زر (+ Add) في قسم Import chats في Gemini لاستيراد المحادثة كاملة.',
    howToUse: 'افتح Gemini > Settings > Import memory to Gemini > اضغط + Add وارفع ملف الـ .zip.',
    icon: Archive,
    accent: 'text-blue-400 border-blue-500/40 bg-blue-500/10',
    supportsCopy: false,
    supportsScope: true,
  },
  {
    id: 'gemini_memory',
    platform: 'Google Gemini',
    title: 'ملخص الذاكرة الدائمة لـ Gemini (Memory)',
    desc: 'مكتوب بصيغة الغائب (The user...) وخالٍ تماماً من ضمائر I / you كما يشترط Gemini.',
    howToUse: 'انسخ النص والصقه في خانة "Paste your info here" ثم اضغط + Add memory.',
    icon: BrainCircuit,
    accent: 'text-cyan-400 border-cyan-500/40 bg-cyan-500/10',
    supportsCopy: true,
    supportsScope: false,
  },
  {
    id: 'claude_memory',
    platform: 'Anthropic Claude',
    title: 'استيراد الذاكرة إلى Claude (Memory Import)',
    desc: 'مهيكل بأقسام واضحة ليتعرف عليها Claude ويحوّلها تلقائياً إلى عناصر ذاكرة دائمة.',
    howToUse: 'افتح Claude > Settings > Memory > Start import > الصق النص واضغط Add to memory.',
    icon: BrainCircuit,
    accent: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
    supportsCopy: true,
    supportsScope: false,
  },
  {
    id: 'claude_xml',
    platform: 'Anthropic Claude',
    title: 'حزمة استكمال الجلسة لـ Claude (.xml)',
    desc: 'تغليف XML احترافي للسياق والملفات المعدّلة وسجل المحادثة لمشاريع Claude.',
    howToUse: 'انسخه في بداية محادثة جديدة في Claude أو ارفعه كملف داخل Claude Project.',
    icon: Code2,
    accent: 'text-orange-400 border-orange-500/40 bg-orange-500/10',
    supportsCopy: true,
    supportsScope: false,
  },
  {
    id: 'chatgpt_handoff',
    platform: 'OpenAI ChatGPT',
    title: 'حزمة نقل السياق والذاكرة لـ ChatGPT (.md)',
    desc: 'تتضمن توجيهاً لحفظ التفضيلات في Saved Memory واستكمال الجلسة البرمجية فوراً.',
    howToUse: 'انسخ المحتوى أو ارفع الملف في محادثة ChatGPT جديدة أو داخل مجلد Project.',
    icon: MessageSquareShare,
    accent: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
    supportsCopy: true,
    supportsScope: false,
  },
  {
    id: 'json',
    platform: 'XERIF-AI AGENT',
    title: 'حزمة تبادل كاملة (.xerif.json)',
    desc: 'تحفظ كامل الرسائل وبصمات الملفات لإعادة استيرادها لاحقاً داخل XERIF-AI AGENT.',
    howToUse: 'تُستخدم للنسخ الاحتياطي وإعادة الاستيراد في النظام.',
    icon: FileJson,
    accent: 'text-purple-400 border-purple-500/40 bg-purple-500/10',
    supportsCopy: false,
    supportsScope: false,
  },
];

export default function ExportModal({ isOpen, onClose, sessionId, sessionTitle }) {
  const [selectedFormat, setSelectedFormat] = useState('pdf');
  const [includeSteps, setIncludeSteps] = useState(true);
  const [scope, setScope] = useState('single');
  const [loadingAction, setLoadingAction] = useState(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const activeOption = EXPORT_OPTIONS.find((o) => o.id === selectedFormat);

  const handleAction = async (mode) => {
    setLoadingAction(mode);
    setError('');
    try {
      const params = new URLSearchParams({
        format: selectedFormat,
        includeSteps: String(includeSteps),
        scope,
      });
      const res = await fetch(
        `${API_BASE}/api/agent/conversations/${encodeURIComponent(sessionId)}/export?${params}`
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'فشل تصدير المحادثة');
      }

      if (selectedFormat === 'pdf' || selectedFormat === 'gemini_zip') {
        const blob = await res.blob();
        const disposition = res.headers.get('Content-Disposition') || '';
        const match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
        const fallbackExt = selectedFormat === 'pdf' ? 'pdf' : 'zip';
        const filename = match ? decodeURIComponent(match[1]) : `${sessionId}.${fallbackExt}`;

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
        onClose();
        return;
      }

      const data = await res.json();
      if (mode === 'copy' && data.content) {
        await navigator.clipboard.writeText(data.content);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
        return;
      }

      const blob = new Blob([data.content], { type: data.mimeType || 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = data.filename;
      a.click();
      URL.revokeObjectURL(url);
      if (!activeOption?.supportsCopy) onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
          <div>
            <h3 className="text-sm font-bold text-white">تصدير ونقل السياق والذاكرة</h3>
            <p className="text-xs text-slate-400 truncate max-w-lg mt-0.5">{sessionTitle || sessionId}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto space-y-2 pr-1">
          {EXPORT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isSelected = selectedFormat === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedFormat(opt.id)}
                className={`w-full p-3 rounded-xl border text-right transition flex items-start gap-3 ${
                  isSelected
                    ? 'bg-slate-800 border-blue-500 shadow-md'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className={`p-2 rounded-lg border shrink-0 mt-0.5 ${opt.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-100">{opt.title}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                      {opt.platform}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-relaxed">{opt.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        {activeOption && (
          <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-[11px] text-blue-200 shrink-0">
            <strong>طريقة الاستخدام:</strong> {activeOption.howToUse}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 px-3.5 py-2.5 rounded-xl border border-slate-800 shrink-0">
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeSteps}
              onChange={(e) => setIncludeSteps(e.target.checked)}
              className="accent-blue-500"
            />
            <span>تضمين خطوات تنفيذ الأدوات</span>
          </label>

          {activeOption?.supportsScope && (
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span>نطاق الأرشيف:</span>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
              >
                <option value="single">الجلسة الحالية فقط</option>
                <option value="all">جميع جلسات XERIF-AI دفعة واحدة</option>
              </select>
            </div>
          )}
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-300 shrink-0">
            ⚠️ {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800 shrink-0">
          {activeOption?.supportsCopy && (
            <button
              type="button"
              disabled={Boolean(loadingAction)}
              onClick={() => handleAction('copy')}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-cyan-300 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              {loadingAction === 'copy' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : copied ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              <span>{copied ? 'تم النسخ للحافظة!' : 'نسخ النص للحافظة'}</span>
            </button>
          )}

          <button
            type="button"
            disabled={Boolean(loadingAction)}
            onClick={() => handleAction('download')}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition shadow-md shadow-blue-600/20"
          >
            {loadingAction === 'download' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>تحميل الملف</span>
          </button>
        </div>
      </div>
    </div>
  );
}
```

---

## `src\components\SettingsModal.jsx`

```javascript
'use client';

import React, { useState, useEffect } from 'react';
import { X, KeyRound, Save, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { fetchAgentSettings, saveAgentSettings } from '../lib/api';

export default function SettingsModal({ isOpen, onClose, onSaved }) {
  const [current, setCurrent] = useState(null);
  const [geminiInput, setGeminiInput] = useState('');
  const [groqInput, setGroqInput] = useState('');
  const [openRouterInput, setOpenRouterInput] = useState('');
  const [cloudflareInput, setCloudflareInput] = useState('');
  const [cohereInput, setCohereInput] = useState('');
  const [zaiInput, setZaiInput] = useState('');
  const [ollamaModel, setOllamaModel] = useState('qwen2.5-coder:7b');
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSavedBanner(false);
    setErrorBanner('');
    fetchAgentSettings()
      .then((res) => {
        if (res.success && res.settings) {
          setCurrent(res.settings);
          setOllamaModel(res.settings.ollamaCoderModel || 'qwen2.5-coder:7b');
        }
      })
      .catch((err) => setErrorBanner(`تعذر تحميل الإعدادات: ${err.message}`));
  }, [isOpen]);

  if (!isOpen) return null;

  const parseKeyLines = (raw) =>
    raw
      .split(/[\r\n,]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 10);

  const renderKeyBadges = (list) => {
    if (!Array.isArray(list) || list.length === 0) return null;
    return (
      <div dir="ltr" className="flex flex-wrap gap-1.5">
        {list.map((k, idx) => (
          <span
            key={k.id || idx}
            className="px-2 py-0.5 rounded bg-obsidian-950 border border-obsidian-800 font-mono text-[11px] text-slate-400"
          >
            {k.masked}
          </span>
        ))}
      </div>
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    setErrorBanner('');
    try {
      const payload = {
        ollamaCoderModel: ollamaModel.trim() || 'qwen2.5-coder:7b',
        ...(geminiInput.trim() ? { geminiKeys: parseKeyLines(geminiInput) } : {}),
        ...(groqInput.trim() ? { groqKeys: parseKeyLines(groqInput) } : {}),
        ...(openRouterInput.trim() ? { openRouterKeys: parseKeyLines(openRouterInput) } : {}),
        ...(cloudflareInput.trim() ? { cloudflareAccounts: parseKeyLines(cloudflareInput) } : {}),
        ...(cohereInput.trim() ? { cohereKeys: parseKeyLines(cohereInput) } : {}),
        ...(zaiInput.trim() ? { zaiKeys: parseKeyLines(zaiInput) } : {}),
      };
      const res = await saveAgentSettings(payload);
      if (res.success) {
        setCurrent(res.settings);
        setGeminiInput('');
        setGroqInput('');
        setOpenRouterInput('');
        setCloudflareInput('');
        setCohereInput('');
        setZaiInput('');
        setSavedBanner(true);
        if (onSaved) onSaved();
      } else {
        setErrorBanner(res.error || 'فشل حفظ الإعدادات.');
      }
    } catch (err) {
      setErrorBanner(`خطأ في الاتصال: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const cloudflareList = current?.keys?.cloudflare || current?.keys?.cloudflareAccounts || [];
  const cohereList = current?.keys?.cohere || [];
  const zaiList = current?.keys?.zai || [];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-obsidian-900 border border-obsidian-700 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-obsidian-800 pb-3">
          <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
            <KeyRound className="w-4 h-4" />
            <span>خزنة الإعدادات ومفاتيح API (Hot-Reload)</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-xs max-h-[75vh] overflow-y-auto pl-1">
          {/* Google Gemini */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Google Gemini API (الحالية: {current?.keys?.gemini?.length || 0})
            </label>
            {renderKeyBadges(current?.keys?.gemini)}
            <textarea
              rows={2}
              dir={geminiInput ? 'ltr' : 'rtl'}
              value={geminiInput}
              onChange={(e) => setGeminiInput(e.target.value)}
              placeholder="ألصق مفاتيح Gemini الجديدة هنا (مفتاح في كل سطر أو مفصولة بفاصلة)..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* Groq */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Groq Fast Cloud API (الحالية: {current?.keys?.groq?.length || 0})
            </label>
            {renderKeyBadges(current?.keys?.groq)}
            <textarea
              rows={2}
              dir={groqInput ? 'ltr' : 'rtl'}
              value={groqInput}
              onChange={(e) => setGroqInput(e.target.value)}
              placeholder="ألصق مفاتيح Groq الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* Cloudflare Workers AI */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              حسابات Cloudflare Workers AI (الحالية: {cloudflareList.length})
            </label>
            {renderKeyBadges(cloudflareList)}
            <textarea
              rows={2}
              dir={cloudflareInput ? 'ltr' : 'rtl'}
              value={cloudflareInput}
              onChange={(e) => setCloudflareInput(e.target.value)}
              placeholder="ألصق الحسابات بصيغة ACCOUNT_ID:API_TOKEN (حساب في كل سطر)..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* Cohere Semantic & Rerank */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Cohere Embed & Rerank v3.5 (الحالية: {cohereList.length})
            </label>
            {renderKeyBadges(cohereList)}
            <textarea
              rows={2}
              dir={cohereInput ? 'ltr' : 'rtl'}
              value={cohereInput}
              onChange={(e) => setCohereInput(e.target.value)}
              placeholder="ألصق مفاتيح Cohere الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* OpenRouter */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح OpenRouter Free Backup API (الحالية: {current?.keys?.openRouter?.length || 0})
            </label>
            {renderKeyBadges(current?.keys?.openRouter)}
            <textarea
              rows={2}
              dir={openRouterInput ? 'ltr' : 'rtl'}
              value={openRouterInput}
              onChange={(e) => setOpenRouterInput(e.target.value)}
              placeholder="ألصق مفاتيح OpenRouter الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* Z.ai GLM */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Z.ai GLM API (الحالية: {zaiList.length})
            </label>
            {renderKeyBadges(zaiList)}
            <textarea
              rows={2}
              dir={zaiInput ? 'ltr' : 'rtl'}
              value={zaiInput}
              onChange={(e) => setZaiInput(e.target.value)}
              placeholder="ألصق مفاتيح Z.ai الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* Ollama Model */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">النموذج المحلي في Ollama (RTX 2060)</label>
            <input
              type="text"
              dir="ltr"
              value={ollamaModel}
              onChange={(e) => setOllamaModel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {errorBanner && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorBanner}</span>
            </div>
          )}

          {savedBanner && (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>تم حفظ الإعدادات في .env وتحديث جميع المفاتيح في الذاكرة فوراً!</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 transition"
            >
              إغلاق
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold flex items-center gap-2 transition"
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

## `src\components\Sidebar.jsx`

```javascript
'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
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
  Loader2,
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
  const [isSubmittingRename, setIsSubmittingRename] = useState(false);

  const menuContainerRef = useRef(null);

  useEffect(() => {
    if (!menuOpenId) return;

    const handleOutside = (e) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target)) {
        setMenuOpenId(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setMenuOpenId(null);
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpenId]);

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const q = searchQuery.toLowerCase();
    return conversations.filter(
      (c) =>
        (c.title || '').toLowerCase().includes(q) ||
        (c.sessionId || '').toLowerCase().includes(q) ||
        (c.snippet || '').toLowerCase().includes(q)
    );
  }, [conversations, searchQuery]);

  const { pinnedList, recentList } = useMemo(() => {
    const pinned = [];
    const recent = [];
    for (const c of filtered) {
      if (c.isPinned) pinned.push(c);
      else recent.push(c);
    }
    return { pinnedList: pinned, recentList: recent };
  }, [filtered]);

  if (!isOpen) return null;

  const ollamaOnline = health?.router?.tier1_local?.online ?? false;
  const geminiKeys = health?.router?.tier2_heavyCloud?.totalKeys || 0;
  const groqKeys = health?.router?.tier3a_fastCloud?.totalKeys || 0;
  const openRouterKeys = health?.router?.tier3b_backupCloud?.totalKeys || 0;
  const zaiKeys = health?.router?.tier3c_zaiCloud?.totalKeys || 0;
  const cloudflareAccs = health?.router?.tier3d_cloudflareCloud?.totalKeys || 0;
  const cohereKeys = health?.router?.tier4_semanticMemory?.totalKeys || 0;
  const vectorChunks = health?.vectorStore?.totalChunks || 0;

  const startRename = (conv) => {
    setMenuOpenId(null);
    setEditingId(conv.sessionId);
    setEditTitleValue(conv.title || '');
  };

  const commitRename = async (sessionId) => {
    if (!editTitleValue.trim() || isSubmittingRename) {
      if (!editTitleValue.trim()) setEditingId(null);
      return;
    }
    setIsSubmittingRename(true);
    try {
      await onRenameSession(sessionId, editTitleValue.trim());
      setEditingId(null);
    } finally {
      setIsSubmittingRename(false);
    }
  };

  const renderSessionItem = (conv) => {
    const isActive = conv.sessionId === activeSessionId;
    const isEditing = editingId === conv.sessionId;
    const isMenuOpen = menuOpenId === conv.sessionId;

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
              disabled={isSubmittingRename}
              value={editTitleValue}
              onChange={(e) => setEditTitleValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename(conv.sessionId);
                if (e.key === 'Escape') setEditingId(null);
              }}
              className="flex-1 bg-obsidian-950 border border-blue-500 rounded px-2 py-1 text-slate-100 focus:outline-none disabled:opacity-50"
            />
            <button
              type="button"
              disabled={isSubmittingRename}
              onClick={() => commitRename(conv.sessionId)}
              className="p-1 text-emerald-400 hover:bg-obsidian-800 rounded disabled:opacity-40"
              title="حفظ"
            >
              {isSubmittingRename ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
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

            <div className="relative" ref={isMenuOpen ? menuContainerRef : null}>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setMenuOpenId(isMenuOpen ? null : conv.sessionId);
                }}
                className="p-1 rounded-lg opacity-60 group-hover:opacity-100 hover:bg-obsidian-800 text-slate-300 transition"
                title="خيارات السجل"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>

              {isMenuOpen && (
                <div className="absolute left-0 top-7 z-40 w-44 rounded-xl bg-obsidian-900 border border-obsidian-700 shadow-2xl py-1 text-xs space-y-0.5">
                  <button
                    type="button"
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
                    type="button"
                    onClick={() => startRename(conv)}
                    className="w-full px-3 py-1.5 text-right hover:bg-obsidian-800 flex items-center gap-2 text-slate-200"
                  >
                    <Pencil className="w-3.5 h-3.5 text-blue-400" />
                    <span>إعادة تسمية</span>
                  </button>

                  <button
                    type="button"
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
                    type="button"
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
                    type="button"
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
    <aside className="w-72 max-w-[300px] bg-obsidian-900 border-l border-obsidian-700/70 flex flex-col h-screen shrink-0">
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
          type="button"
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
          type="button"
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
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute left-2.5 top-2 text-slate-400 hover:text-white"
              title="مسح البحث"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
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
          type="button"
          onClick={() => onOpenSystemDrawer('indexer')}
          className="flex flex-col items-center justify-center p-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
        >
          <FolderSearch className="w-4 h-4 text-cyan-400" />
          <span>الفهرسة</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenSystemDrawer('memory')}
          className="flex flex-col items-center justify-center p-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
        >
          <Database className="w-4 h-4 text-emerald-400" />
          <span>الذاكرة</span>
        </button>
        <button
          type="button"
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

      {/* بطاقة حالة الطبقات الهجينة + زر الإعدادات ومفاتيح API */}
      <div className="p-3 m-3 rounded-xl bg-obsidian-950 border border-obsidian-700/70 space-y-2 text-xs">
        <div className="font-semibold text-slate-300 flex items-center justify-between">
          <span>حالة البنية الهجينة</span>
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
            <Cloud className="w-3.5 h-3.5 text-blue-400" /> Cloud Pool
          </span>
          <span className="text-slate-200 font-mono text-[11px]" dir="ltr">
            {geminiKeys}G·{groqKeys}Q·{cloudflareAccs}CF·{openRouterKeys}R·{cohereKeys}CH
            {zaiKeys > 0 ? `·${zaiKeys}Z` : ''}
          </span>
        </div>

        <button
          type="button"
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

## `src\components\SystemDrawer.jsx`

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

## `src\components\VoiceModal.jsx`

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

## `src\lib\api.js`

```javascript
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050';


export async function exportConversationFile(
  sessionId,
  format = 'gemini_zip',
  includeSteps = true,
  scope = 'single'
) {
  const params = new URLSearchParams({
    format,
    includeSteps: String(includeSteps),
    scope,
  });
  const res = await fetch(
    `${API_BASE}/api/agent/conversations/${encodeURIComponent(sessionId)}/export?${params}`
  );

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'فشل تصدير المحادثة');
  }

  if (format === 'pdf' || format === 'gemini_zip') {
    const blob = await res.blob();
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    const fallbackExt = format === 'pdf' ? 'pdf' : 'zip';
    const filename = match ? decodeURIComponent(match[1]) : `${sessionId}.${fallbackExt}`;
    return { success: true, isBinary: true, blob, filename };
  }

  return res.json();
}

export async function importConversationFromFile(filename, content) {
  const res = await fetch(`${API_BASE}/api/agent/conversations/import-file`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, content }),
  });
  return res.json();
}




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
  font-family: var(--font-sans-ar), system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif;
  font-feature-settings: "kern" 1, "liga" 1;
}

code, pre, .font-mono {
  font-family: var(--font-mono), ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important;
}

/* شريط تمرير فائق النعومة */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: rgba(51, 65, 85, 0.55);
  border-radius: 9999px;
}
::-webkit-scrollbar-thumb:hover {
  background: rgba(56, 189, 248, 0.6);
}

@keyframes fadeSlideUp {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-message-in {
  animation: fadeSlideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
```

---

## `frontend\src\app\layout.js`

```javascript
import { IBM_Plex_Sans_Arabic, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const arabicSans = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-sans-ar',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata = {
  title: 'XERIF-AI AGENT | مركز القيادة الذكي',
  description: 'Autonomous Multi-Tier Hybrid AI Workstation powered by RTX 2060 & Cloud Intelligence',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className={`dark ${arabicSans.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-obsidian-950 font-sans text-slate-100 antialiased selection:bg-cyan-500/30 selection:text-cyan-100">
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
  Bot,
  Zap,
  Layers,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import ExecutionTimeline from '../components/ExecutionTimeline';
import ArtifactsPanel from '../components/ArtifactsPanel';
import VoiceModal from '../components/VoiceModal';
import SystemDrawer from '../components/SystemDrawer';
import SettingsModal from '../components/SettingsModal';
import ExportModal from '../components/ExportModal';
import MarkdownRenderer from '../components/MarkdownRenderer';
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

  if (Array.isArray(msg.executionSteps)) {
    for (const step of msg.executionSteps) {
      if (step.toolName === 'create_document' && step.toolOutput?.path) {
        artifacts.push({
          title: step.toolOutput.fileName || 'document',
          filePath: step.toolOutput.path,
          language: step.toolOutput.format || 'pdf',
          sizeBytes: step.toolOutput.sizeBytes || 0,
          code: step.toolInput?.content || '',
          isBinaryDocument: true,
        });
        continue;
      }

      const fileContent = step.toolInput?.content || step.toolOutput?.content;
      if (
        step.toolName === 'fs_manager' &&
        (step.toolInput?.operation === 'write_file' || step.toolInput?.operation === 'patch_file') &&
        fileContent
      ) {
        const filePath = step.toolOutput?.path || step.toolInput?.targetPath || 'artifact.txt';
        const fileName = filePath.split(/[\\/]/).pop();
        const ext = (fileName.split('.').pop() || 'plaintext').toLowerCase();
        artifacts.push({
          title: fileName,
          filePath,
          language: ext,
          code: fileContent,
        });
      }
    }
  }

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
    title: 'بناء وحدة برمجية متكاملة',
    desc: 'أنشئ ملفاً تنفيذياً واختبره ذاتياً في الطرفية المعزولة.',
    prompt: 'أنشئ سكريبت Node.js متكامل للتحقق من سلامة جميع ملفات JSON في المشروع واختبر تشغيله في الطرفية.',
  },
  {
    title: 'استرجاع الذاكرة الدلالية',
    desc: 'ابحث في المحادثات المستوردة والملفات المفهرسة ولخّص القرارات.',
    prompt: 'ابحث في ذاكرتك الدلالية عن المحادثات المستوردة والقرارات المعمارية السابقة ولخّصها في نقاط واضحة.',
  },
  {
    title: 'أتمتة مهمة استباقية',
    desc: 'أنشئ مهمة مجدولة تعمل تلقائياً في الخلفية بنظام Cron.',
    prompt: 'أنشئ مهمة مجدولة يومية عند الساعة التاسعة صباحاً تقوم بفحص حالة النظام وتحديث فهرس الكود.',
  },
];

const SLASH_COMMANDS = [
  { cmd: '/pdf ', label: 'إنشاء ملف PDF', desc: 'توليد تقرير أو مستند PDF منسق' },
  { cmd: '/docx ', label: 'إنشاء ملف Word', desc: 'توليد مستند DOCX قابل للتعديل' },
  { cmd: '/review ', label: 'تدقيق أمني ومعماري', desc: 'تحليل جراحي للكود واستخراج الثغرات' },
  { cmd: '/build ', label: 'بناء وتنفيذ مستقل', desc: 'إنشاء ملفات وتشغيلها في مساحة العمل' },
  { cmd: '/memory ', label: 'بحث في الذاكرة الدلالية', desc: 'استرجاع القرارات والمحادثات المستوردة' },
  { cmd: '/cron ', label: 'جدولة مهمة استباقية', desc: 'إضافة مهمة تلقائية في الخلفية' },
];

export default function XerifCommandCenter() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [exportModalOpen, setExportModalOpen] = useState(false);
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
  const [feedbackGiven, setFeedbackGiven] = useState({});

  const [voiceOpen, setVoiceOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [sharedUrlInput, setSharedUrlInput] = useState('');
  const [importingUrl, setImportingUrl] = useState(false);
  const [importError, setImportError] = useState('');

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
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

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [input]);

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
    setFeedbackGiven({});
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

  const normalizeSlashCommand = (rawText) => {
    if (rawText.startsWith('/pdf ')) {
      return `أنشئ مستند PDF احترافي ومنسق باللغة المناسبة باستخدام أداة create_document حول الموضوع التالي:\n\n${rawText.slice(5)}`;
    }
    if (rawText.startsWith('/docx ')) {
      return `أنشئ مستند Word بصيغة DOCX احترافي ومنسق باستخدام أداة create_document حول الموضوع التالي:\n\n${rawText.slice(6)}`;
    }
    if (rawText.startsWith('/review ')) {
      return `قم بمراجعة هذا الكود واستخراج الثغرات الأمنية والمنطقية مع تقديم الحل البديل:\n\n${rawText.slice(8)}`;
    }
    if (rawText.startsWith('/memory ')) {
      return `ابحث في ذاكرتك الدلالية والمحادثات المستوردة عن: ${rawText.slice(8)}`;
    }
    if (rawText.startsWith('/cron ')) {
      return `أنشئ مهمة مجدولة استباقية (Cron): ${rawText.slice(6)}`;
    }
    if (rawText.startsWith('/build ')) {
      return rawText.slice(7);
    }
    return rawText;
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
              setSidebarOpen(false);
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

    const cleanedPrompt = normalizeSlashCommand(input.trim());
    const userText = [filesPrefix, cleanedPrompt || 'حلل المرفقات بدقة.'].filter(Boolean).join('\n\n');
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
        setSidebarOpen(false);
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

  const handleOpenSnippetInStudio = (snippetObj) => {
    setArtifacts((prev) => {
      const exists = prev.some((a) => a.code === snippetObj.code);
      return exists ? prev : [...prev, snippetObj];
    });
    setShowArtifacts(true);
    setSidebarOpen(false);
  };

  const showSlashMenu = input.startsWith('/') && !input.includes(' ') && input.length <= 12;

  return (
    <div className="flex h-screen overflow-hidden bg-obsidian-950 text-slate-100">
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
      <main className="flex-1 flex flex-col min-w-0 relative">
        {/* الشريط العلوي المتوازن */}
        <header className="h-15 py-2.5 px-5 border-b border-obsidian-800/80 bg-obsidian-950/85 backdrop-blur-md flex items-center justify-between gap-3 z-10">
          <div className="flex items-center gap-3 min-w-0">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-xl bg-obsidian-900 hover:bg-obsidian-850 border border-obsidian-700/70 text-slate-300 transition shrink-0"
                title="فتح القائمة الجانبية"
              >
                <PanelRightOpen className="w-4 h-4" />
              </button>
            )}

            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate max-w-[230px]">{sessionTitle}</div>
              <button
                onClick={handleChangeWorkspace}
                dir="ltr"
                className="text-[11px] font-mono text-slate-400 hover:text-cyan-300 flex items-center gap-1 truncate max-w-[230px] transition"
                title="تغيير مسار مجلد العمل"
              >
                <FolderGit2 className="w-3 h-3 shrink-0 text-cyan-500/80" />
                <span className="truncate">{workspacePath}</span>
              </button>
            </div>
          </div>

          {/* أزرار التوجيه الثلاثة */}
          <div className="flex items-center gap-1 bg-obsidian-900/90 p-1 rounded-xl border border-obsidian-800 shrink-0">
            <button
              onClick={() => handleModeChange('auto')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                routerMode === 'auto'
                  ? 'bg-gradient-to-l from-blue-600 to-cyan-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> هجين ذكي (Auto)
            </button>
            <button
              onClick={() => handleModeChange('local')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                routerMode === 'local'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" /> محلي RTX 2060
            </button>
            <button
              onClick={() => handleModeChange('cloud')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                routerMode === 'cloud'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" /> سحابي فائق
            </button>
          </div>

          {/* أزرار الأمان والتصدير واستوديو الأكواد */}
          <div className="flex items-center gap-2 shrink-0">
            <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer bg-obsidian-900/80 hover:bg-obsidian-850 px-3 py-1.5 rounded-xl border border-obsidian-800 transition">
              <input
                type="checkbox"
                checked={autoApprove}
                onChange={(e) => setAutoApprove(e.target.checked)}
                className="accent-emerald-500 rounded"
              />
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="hidden xl:inline">تنفيذ تلقائي</span>
            </label>

            <button
              onClick={() => setExportModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-obsidian-900/80 hover:bg-obsidian-850 border border-obsidian-800 text-xs text-slate-300 flex items-center gap-1.5 transition"
              title="تصدير ومزامنة الجلسة (Gemini / Claude / PDF)"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden md:inline">تصدير الجلسة</span>
            </button>

            <button
              onClick={() => {
                const nextState = !showArtifacts;
                setShowArtifacts(nextState);
                if (nextState) setSidebarOpen(false);
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                showArtifacts
                  ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/50'
                  : 'bg-cyan-600/15 text-cyan-300 border-cyan-500/30 hover:bg-cyan-600/25'
              }`}
            >
              <Code2 className="w-4 h-4" />
              <span>استوديو الأكواد ({artifacts.length})</span>
            </button>
          </div>
        </header>

        {/* ساحة المحادثة بتصميم تحريري نظيف (Claude / Gemini Style) */}
        <div className="flex-1 overflow-y-auto px-4 md:px-8 py-8">
          <div className="max-w-3xl mx-auto space-y-8">
            {messages.length === 0 && !isRunning && (
              <div className="py-10 space-y-8 animate-message-in">
                <div className="text-center space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-600 via-cyan-500 to-teal-400 p-[1px] shadow-2xl shadow-cyan-500/15">
                    <div className="w-full h-full rounded-2xl bg-obsidian-950 flex items-center justify-center">
                      <Sparkles className="w-8 h-8 text-cyan-400" />
                    </div>
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight text-white">
                    مرحباً بك في <span className="text-transparent bg-clip-text bg-gradient-to-l from-cyan-400 to-blue-400">XERIF-AI AGENT</span>
                  </h2>
                  <p className="text-sm text-slate-400 max-w-lg mx-auto leading-relaxed">
                    وكيلك الهندسي المستقل بمعالجة هجينة وذاكرة دلالية. اختر مساراً سريعاً أو اكتب <code className="text-cyan-300 font-mono">/</code> للأوامر المختصرة:
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {STARTER_CARDS.map((card, i) => (
                    <button
                      key={i}
                      onClick={() => setInput(card.prompt)}
                      className="group p-4 rounded-2xl bg-obsidian-900/60 hover:bg-obsidian-900 border border-obsidian-800 hover:border-cyan-500/40 text-start transition-all duration-200 space-y-1.5"
                    >
                      <div className="text-sm font-bold text-slate-100 group-hover:text-cyan-300 transition-colors flex items-center justify-between">
                        <span>{card.title}</span>
                        <Zap className="w-3.5 h-3.5 text-slate-600 group-hover:text-cyan-400 transition-colors" />
                      </div>
                      <div className="text-xs text-slate-400 leading-relaxed">{card.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              const msgBlocks = !isUser ? extractArtifactsFromMessage(msg) : [];

              if (isUser) {
                return (
                  <div key={index} className="group flex flex-col items-start animate-message-in">
                    <div className="max-w-[85%] md:max-w-[78%] rounded-2xl rounded-tr-sm bg-obsidian-850/95 border border-obsidian-700/70 px-4 py-3.5 shadow-md">
                      {Array.isArray(msg.images) && msg.images.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-2.5">
                          {msg.images.map((src, i) => (
                            <img
                              key={i}
                              src={src}
                              alt="attachment"
                              className="w-24 h-24 object-cover rounded-xl border border-obsidian-700"
                            />
                          ))}
                        </div>
                      )}

                      {editingMsgIdx === index ? (
                        <div className="space-y-2.5 min-w-[280px] sm:min-w-[420px]">
                          <textarea
                            rows={3}
                            dir="auto"
                            value={editingMsgText}
                            onChange={(e) => setEditingMsgText(e.target.value)}
                            className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-cyan-500 text-sm text-slate-100 focus:outline-none leading-relaxed"
                          />
                          <div className="flex items-center justify-end gap-2 text-xs">
                            <button
                              onClick={() => setEditingMsgIdx(null)}
                              className="px-3 py-1.5 rounded-lg bg-obsidian-800 hover:bg-obsidian-700 text-slate-300 transition"
                            >
                              إلغاء
                            </button>
                            <button
                              onClick={() => handleEditResend(index)}
                              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold transition"
                            >
                              حفظ وإعادة إرسال
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div dir="auto" className="text-[15px] leading-[1.75] text-slate-100 whitespace-pre-wrap break-words">
                          {msg.content}
                        </div>
                      )}
                    </div>

                    {editingMsgIdx !== index && (
                      <div className="mt-1.5 px-1 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity text-[11px] text-slate-400">
                        <button
                          onClick={() => handleCopyText(msg.content, index)}
                          className="px-2 py-1 rounded-md hover:bg-obsidian-850 hover:text-slate-200 flex items-center gap-1 transition"
                          title="نسخ الرسالة"
                        >
                          {copiedMsgIdx === index ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>نسخ</span>
                        </button>
                        <button
                          onClick={() => {
                            setEditingMsgIdx(index);
                            setEditingMsgText(msg.content);
                          }}
                          className="px-2 py-1 rounded-md hover:bg-obsidian-850 hover:text-cyan-300 flex items-center gap-1 transition"
                          title="تعديل وإعادة إرسال"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>تعديل</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div key={index} className="group flex items-start gap-3.5 animate-message-in">
                  <div className="mt-1 shrink-0 w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600/20 to-cyan-500/20 border border-cyan-500/35 flex items-center justify-center shadow-sm">
                    <Bot className="w-4 h-4 text-cyan-400" />
                  </div>

                  <div className="flex-1 min-w-0 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold tracking-wide text-slate-200">XERIF-AI</span>
                        {msg.meta?.model && (
                          <span
                            dir="ltr"
                            className="text-[10.5px] font-mono px-2 py-0.5 rounded-full bg-obsidian-900 text-slate-400 border border-obsidian-800 flex items-center gap-1"
                          >
                            <Layers className="w-2.5 h-2.5 text-cyan-500" />
                            {msg.meta.model}
                          </span>
                        )}
                        {msg.meta?.durationMs > 0 && (
                          <span dir="ltr" className="text-[10.5px] font-mono text-slate-500">
                            {(msg.meta.durationMs / 1000).toFixed(1)}s
                          </span>
                        )}
                      </div>

                      {msgBlocks.length > 0 && (
                        <button
                          onClick={() => {
                            setArtifacts(msgBlocks);
                            setShowArtifacts(true);
                            setSidebarOpen(false);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[11px] font-medium flex items-center gap-1.5 transition"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          <span>فتح في استوديو الأكواد ({msgBlocks.length})</span>
                        </button>
                      )}
                    </div>

                    {msg.executionSteps && msg.executionSteps.length > 0 && (
                      <ExecutionTimeline steps={msg.executionSteps} />
                    )}

                    <MarkdownRenderer
                      content={msg.content}
                      onOpenInStudio={handleOpenSnippetInStudio}
                    />

                    <div className="pt-2 flex flex-wrap items-center gap-1 text-slate-400">
                      <button
                        onClick={() => handleCopyText(msg.content, index)}
                        className="p-1.5 rounded-lg hover:bg-obsidian-850 hover:text-white flex items-center gap-1 text-[11px] transition"
                        title="نسخ الرد كاملاً"
                      >
                        {copiedMsgIdx === index ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">تم النسخ</span>
                          </>
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        onClick={() => handleSpeakToggle(msg.content, index)}
                        className={`p-1.5 rounded-lg hover:bg-obsidian-850 transition ${
                          speakingIdx === index ? 'text-rose-400 bg-rose-500/10' : 'hover:text-cyan-300'
                        }`}
                        title={speakingIdx === index ? 'إيقاف القراءة الصوتية' : 'قراءة صوتية'}
                      >
                        {speakingIdx === index ? (
                          <VolumeX className="w-3.5 h-3.5" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        onClick={() => handleRegenerateResponse(index)}
                        className="p-1.5 rounded-lg hover:bg-obsidian-850 hover:text-blue-300 transition"
                        title="إعادة توليد الإجابة"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>

                      <div className="h-3.5 w-[1px] bg-obsidian-800 mx-1" />

                      <button
                        onClick={() => {
                          setFeedbackGiven((prev) => ({ ...prev, [index]: 'up' }));
                          saveMemoryFact({
                            key: `positive_feedback_${Date.now()}`,
                            content: `أسلوب إجابة مفضل لدى المستخدم: ${msg.content.slice(0, 220)}`,
                            category: 'preference',
                            importance: 7,
                          });
                        }}
                        className={`p-1.5 rounded-lg hover:bg-obsidian-850 transition ${
                          feedbackGiven[index] === 'up' ? 'text-emerald-400 bg-emerald-500/10' : 'hover:text-emerald-400'
                        }`}
                        title="إجابة مفيدة (حفظ التفضيل في الذاكرة)"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => {
                          setFeedbackGiven((prev) => ({ ...prev, [index]: 'down' }));
                          handleRegenerateResponse(index, 'الرد السابق غير دقيق أو ناقص، راجع التفاصيل وقدّم إجابة أدق.');
                        }}
                        className={`p-1.5 rounded-lg hover:bg-obsidian-850 transition ${
                          feedbackGiven[index] === 'down' ? 'text-amber-400 bg-amber-500/10' : 'hover:text-amber-400'
                        }`}
                        title="غير دقيق (إعادة التوليد مع تحسين)"
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleDownloadSingleMarkdown(msg.content, index)}
                        className="p-1.5 rounded-lg hover:bg-obsidian-850 hover:text-slate-200 transition"
                        title="تحميل الرد كملف Markdown"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {(isRunning || pendingApproval) && (
              <div className="flex items-start gap-3.5 animate-message-in">
                <div className="mt-1 shrink-0 w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center">
                  <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
                </div>
                <div className="flex-1 min-w-0">
                  <ExecutionTimeline
                    liveEvents={liveEvents}
                    pendingApproval={pendingApproval}
                    onApproveAction={handleApprovalDecision}
                    isRunning={isRunning}
                  />
                </div>
              </div>
            )}

            <div ref={chatEndRef} className="h-4" />
          </div>
        </div>

        {/* شريط الإدخال العائم بمستوى Gemini و Claude */}
        <div className="px-4 pb-4 pt-2 bg-gradient-to-t from-obsidian-950 via-obsidian-950 to-transparent">
          <form onSubmit={handleSend} className="max-w-3xl mx-auto relative">
            {showSlashMenu && (
              <div className="absolute bottom-full mb-2 right-0 left-0 bg-obsidian-900 border border-obsidian-700 rounded-2xl shadow-2xl p-1.5 z-20">
                <div className="px-3 py-1 text-[11px] font-semibold text-slate-400">أوامر سريعة</div>
                {SLASH_COMMANDS.filter((c) => c.cmd.startsWith(input)).map((item) => (
                  <button
                    key={item.cmd}
                    type="button"
                    onClick={() => {
                      setInput(item.cmd);
                      textareaRef.current?.focus();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-obsidian-850 flex items-center justify-between text-start transition"
                  >
                    <div>
                      <span dir="ltr" className="font-mono text-xs font-bold text-cyan-400">
                        {item.cmd.trim()}
                      </span>
                      <span className="mx-2 text-xs font-semibold text-slate-200">{item.label}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">{item.desc}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="bg-obsidian-900/95 border border-obsidian-700/90 focus-within:border-cyan-500/70 focus-within:shadow-lg focus-within:shadow-cyan-500/5 rounded-2xl p-2.5 transition-all">
              {(attachedImages.length > 0 || attachedTextFiles.length > 0) && (
                <div className="flex flex-wrap items-center gap-2 pb-2.5 mb-2 border-b border-obsidian-800">
                  {attachedImages.map((img, i) => (
                    <div key={`img-${i}`} className="relative group">
                      <img
                        src={img.previewUrl}
                        alt={img.name}
                        className="w-14 h-14 object-cover rounded-xl border border-cyan-500/50"
                      />
                      <button
                        type="button"
                        onClick={() => setAttachedImages((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white text-xs flex items-center justify-center shadow"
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
                      <span dir="ltr" className="font-mono">
                        {file.name}
                      </span>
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

              <textarea
                ref={textareaRef}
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
                placeholder="اكتب أمرك الهندسي هنا أو ابدأ بـ / للأوامر السريعة..."
                className="w-full bg-transparent border-0 focus:outline-none text-[15px] leading-relaxed text-slate-100 placeholder-slate-500 px-2 py-1 resize-none max-h-[200px]"
              />

              <div className="flex items-center justify-between pt-1.5 mt-1 border-t border-obsidian-800/60">
                <div className="flex items-center gap-1">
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
                    className="p-2 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-cyan-400 transition"
                    title="إرفاق صورة أو ملف برمجي"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleEnhancePrompt}
                    disabled={!input.trim() || isEnhancing}
                    className="p-2 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-amber-400 disabled:opacity-40 transition"
                    title="تحسين وصياغة البرومبت بالذكاء الاصطناعي"
                  >
                    {isEnhancing ? (
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                    ) : (
                      <Wand2 className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleLiveDictation}
                    className={`p-2 rounded-xl transition ${
                      isDictating
                        ? 'bg-rose-600/20 text-rose-400 animate-pulse'
                        : 'hover:bg-obsidian-850 text-slate-400 hover:text-emerald-400'
                    }`}
                    title="إملاء صوتي مباشر"
                  >
                    <Mic className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setVoiceOpen(true)}
                    className="p-2 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-purple-400 transition"
                    title="جلسة حوار صوتية كاملة (Whisper + EdgeTTS)"
                  >
                    <AudioLines className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline text-[11px] text-slate-500">
                    Shift + Enter لسطر جديد
                  </span>

                  {isRunning ? (
                    <button
                      type="button"
                      onClick={handleStopGeneration}
                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 transition shadow-md shadow-rose-600/20"
                      title="إيقاف التوليد"
                    >
                      <Square className="w-3.5 h-3.5" />
                      <span>إيقاف</span>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!input.trim() && attachedImages.length === 0 && attachedTextFiles.length === 0}
                      className="p-2 rounded-xl bg-gradient-to-l from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-35 text-white transition shadow-md shadow-cyan-600/20"
                      title="إرسال"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </form>
        </div>
      </main>

      {/* 3. لوحة استوديو الأكواد والمستندات */}
      {showArtifacts && (
        <ArtifactsPanel
          isOpen={showArtifacts}
          artifacts={artifacts}
          modifiedFiles={modifiedFiles}
          workspacePath={workspacePath}
          onClose={() => setShowArtifacts(false)}
        />
      )}

      {/* 4. النوافذ المنبثقة والأدراج الجانبية */}
      <ExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        sessionId={sessionId}
        sessionTitle={sessionTitle}
      />

      <VoiceModal
        isOpen={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        sessionId={sessionId}
        onComplete={refreshHealthAndSessions}
      />

      <SystemDrawer
        activeTab={drawerTab}
        onClose={() => setDrawerTab(null)}
        health={health}
        onRefresh={refreshHealthAndSessions}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={refreshHealthAndSessions}
      />

      {/* نافذة استيراد رابط محادثة مشتركة */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-obsidian-900 border border-obsidian-700 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
                <Link2 className="w-4 h-4" />
                <span>استيراد محادثة مشتركة (Gemini / ChatGPT)</span>
              </div>
              <button
                onClick={() => setImportModalOpen(false)}
                className="p-1 rounded-lg hover:bg-obsidian-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-3">
              <input
                type="url"
                dir="ltr"
                required
                value={sharedUrlInput}
                onChange={(e) => setSharedUrlInput(e.target.value)}
                placeholder="https://gemini.google.com/share/..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-cyan-500 text-sm text-slate-100 focus:outline-none font-mono"
              />
              {importError && <p className="text-xs text-rose-400">{importError}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-obsidian-850 text-xs text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={importingUrl}
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white flex items-center gap-1.5"
                >
                  {importingUrl && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>استيراد وفهرسة</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
//Stop-Process -Name "ollama", "ollama app" -Force -ErrorAction SilentlyContinue
//Start-Process ollama -ArgumentList "serve" -WindowStyle Hidden  
```

---

## `frontend\src\components\ArtifactsPanel.jsx`

```javascript
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Eye,
  Code2,
  Copy,
  Check,
  Download,
  RefreshCw,
  ExternalLink,
  Maximize2,
  Minimize2,
  Monitor,
  Tablet,
  Smartphone,
  FileCode2,
  FileText,
  FolderOpen,
  AlertTriangle,
  Pencil,
} from 'lucide-react';
import { API_BASE } from '../lib/api';

const BACKEND_URL = API_BASE || 'http://localhost:5000';
const WEB_PREVIEW_LANGS = new Set(['html', 'htm', 'svg', 'jsx', 'tsx', 'react']);

function isPdfArtifact(artifact) {
  if (!artifact) return false;
  const lang = (artifact.language || '').toLowerCase();
  const title = (artifact.title || '').toLowerCase();
  const filePath = (artifact.filePath || '').toLowerCase();
  return lang === 'pdf' || title.endsWith('.pdf') || filePath.endsWith('.pdf');
}

function isDocxArtifact(artifact) {
  if (!artifact) return false;
  const lang = (artifact.language || '').toLowerCase();
  const title = (artifact.title || '').toLowerCase();
  const filePath = (artifact.filePath || '').toLowerCase();
  return (
    lang === 'docx' ||
    lang === 'doc' ||
    title.endsWith('.docx') ||
    title.endsWith('.doc') ||
    filePath.endsWith('.docx') ||
    filePath.endsWith('.doc')
  );
}

function detectWebPreviewable(artifact) {
  if (!artifact || isPdfArtifact(artifact) || isDocxArtifact(artifact)) return false;
  const lang = (artifact.language || '').toLowerCase();
  const title = (artifact.title || '').toLowerCase();
  const code = (artifact.code || '').trim();

  if (WEB_PREVIEW_LANGS.has(lang)) return true;
  if (title.endsWith('.html') || title.endsWith('.htm') || title.endsWith('.svg')) return true;
  if (code.startsWith('<!DOCTYPE html') || code.startsWith('<html') || code.startsWith('<svg')) return true;
  return false;
}

function canOpenVisualTab(artifact) {
  return detectWebPreviewable(artifact) || isPdfArtifact(artifact) || isDocxArtifact(artifact);
}

function formatFileSize(bytes) {
  if (!bytes || typeof bytes !== 'number') return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * بناء وثيقة HTML معزولة مع حقن CSS/JS المرافق وجسر التقاط أخطاء التشغيل
 */
function buildSandboxDocument(activeArtifact, allArtifacts = []) {
  if (!activeArtifact) return '';

  const lang = (activeArtifact.language || '').toLowerCase();
  const title = (activeArtifact.title || '').toLowerCase();
  const rawCode = activeArtifact.code || '';

  const errorBridgeScript = `
    <script>
      window.onerror = function(msg, url, line) {
        window.parent.postMessage({
          source: 'xerif-sandbox',
          type: 'runtime-error',
          message: String(msg) + (line ? ' (Line ' + line + ')' : '')
        }, '*');
        return false;
      };
      window.addEventListener('unhandledrejection', function(e) {
        window.parent.postMessage({
          source: 'xerif-sandbox',
          type: 'runtime-error',
          message: 'Unhandled Promise Rejection: ' + (e.reason?.message || e.reason || 'Unknown')
        }, '*');
      });
    </script>
  `;

  if (lang === 'svg' || title.endsWith('.svg') || rawCode.trim().startsWith('<svg')) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: #090d16;
      background-image: radial-gradient(#1e293b 1px, transparent 1px);
      background-size: 16px 16px;
      padding: 24px;
    }
    svg { max-width: 100%; max-height: 90vh; height: auto; }
  </style>
  ${errorBridgeScript}
</head>
<body>${rawCode}</body>
</html>`;
  }

  if (lang === 'jsx' || lang === 'tsx' || lang === 'react') {
    const cleanedReactCode = rawCode
      .replace(/^import\s+.*?from\s+['"].*?['"];?\s*$/gm, '')
      .replace(/export\s+default\s+function\s+([A-Za-z0-9_]+)/g, 'function $1')
      .replace(/export\s+default\s+/g, 'const App = ');

    const componentNameMatch = cleanedReactCode.match(/function\s+([A-Z][A-Za-z0-9_]*)\s*\(/);
    const rootComponent = componentNameMatch ? componentNameMatch[1] : 'App';

    return `<!DOCTYPE html>
<html lang="ar">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <style>
    body { margin: 0; background: #0b0f19; color: #f1f5f9; font-family: system-ui, sans-serif; }
  </style>
  ${errorBridgeScript}
</head>
<body>
  <div id="root"></div>
  <script type="text/babel">
    const { useState, useEffect, useMemo, useRef, useCallback } = React;
    ${cleanedReactCode}
    const rootEl = ReactDOM.createRoot(document.getElementById('root'));
    rootEl.render(<${rootComponent} />);
  </script>
</body>
</html>`;
  }

  const siblingCss = allArtifacts
    .filter((a) => a !== activeArtifact && (a.language === 'css' || (a.title || '').endsWith('.css')))
    .map((a) => a.code)
    .join('\n\n');

  const siblingJs = allArtifacts
    .filter(
      (a) =>
        a !== activeArtifact &&
        (['js', 'javascript'].includes((a.language || '').toLowerCase()) || (a.title || '').endsWith('.js'))
    )
    .map((a) => a.code)
    .join('\n\n');

  let htmlDoc = rawCode;
  const hasHtmlWrapper = /<html[\s>]/i.test(htmlDoc) || /<!DOCTYPE/i.test(htmlDoc);

  if (!hasHtmlWrapper) {
    htmlDoc = `<!DOCTYPE html>
<html lang="ar" dir="auto">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    body { margin: 0; padding: 16px; background: #0b0f19; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; }
  </style>
</head>
<body>
${rawCode}
</body>
</html>`;
  }

  const headInjection = `${errorBridgeScript}${siblingCss ? `\n<style id="xerif-bundled-css">\n${siblingCss}\n</style>` : ''}`;
  if (/<\/head>/i.test(htmlDoc)) {
    htmlDoc = htmlDoc.replace(/<\/head>/i, `${headInjection}\n</head>`);
  } else {
    htmlDoc = `${headInjection}\n${htmlDoc}`;
  }

  if (siblingJs) {
    const jsInjection = `<script id="xerif-bundled-js">\n${siblingJs}\n</script>`;
    if (/<\/body>/i.test(htmlDoc)) {
      htmlDoc = htmlDoc.replace(/<\/body>/i, `${jsInjection}\n</body>`);
    } else {
      htmlDoc = `${htmlDoc}\n${jsInjection}`;
    }
  }

  return htmlDoc;
}

export default function ArtifactsPanel({
  isOpen,
  artifacts = [],
  modifiedFiles = [],
  workspacePath = '',
  onClose,
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeTab, setActiveTab] = useState('preview'); // 'preview' | 'code' | 'files'
  const [viewport, setViewport] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile'
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditingCode, setIsEditingCode] = useState(false);
  const [editedCodes, setEditedCodes] = useState({});
  const [reloadKey, setReloadKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copiedPath, setCopiedPath] = useState('');
  const [runtimeError, setRuntimeError] = useState(null);

  const resolvedArtifacts = useMemo(() => {
    return artifacts.map((art, idx) => ({
      ...art,
      code: editedCodes[idx] !== undefined ? editedCodes[idx] : art.code,
    }));
  }, [artifacts, editedCodes]);

  useEffect(() => {
    setEditedCodes({});
    setIsEditingCode(false);
    setRuntimeError(null);

    if (artifacts.length > 0) {
      const firstVisualIdx = artifacts.findIndex((a) => canOpenVisualTab(a));
      const targetIdx = firstVisualIdx !== -1 ? firstVisualIdx : 0;
      setSelectedIndex(targetIdx);
      setActiveTab(canOpenVisualTab(artifacts[targetIdx]) ? 'preview' : 'code');
    } else if (modifiedFiles.length > 0) {
      setActiveTab('files');
    }
  }, [artifacts, modifiedFiles.length]);

  useEffect(() => {
    const handleSandboxMessage = (event) => {
      if (event.data?.source === 'xerif-sandbox' && event.data?.type === 'runtime-error') {
        setRuntimeError(event.data.message);
      }
    };
    window.addEventListener('message', handleSandboxMessage);
    return () => window.removeEventListener('message', handleSandboxMessage);
  }, []);

  if (!isOpen) return null;

  const currentArtifact = resolvedArtifacts[selectedIndex] || null;
  const isPdf = isPdfArtifact(currentArtifact);
  const isDocx = isDocxArtifact(currentArtifact);
  const isWebPreview = detectWebPreviewable(currentArtifact);
  const hasVisualTab = canOpenVisualTab(currentArtifact);

  const workspaceFileUrl = currentArtifact?.filePath
    ? `${BACKEND_URL}/api/workspace/file?path=${encodeURIComponent(currentArtifact.filePath)}`
    : '';
  const workspaceDownloadUrl = currentArtifact?.filePath
    ? `${BACKEND_URL}/api/workspace/file?path=${encodeURIComponent(currentArtifact.filePath)}&download=1`
    : '';

  const sandboxHtml = useMemo(() => {
    if (!currentArtifact || !isWebPreview) return '';
    return buildSandboxDocument(currentArtifact, resolvedArtifacts);
  }, [currentArtifact, isWebPreview, resolvedArtifacts]);

  const handleCopyCode = async () => {
    if (!currentArtifact?.code) return;
    await navigator.clipboard.writeText(currentArtifact.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadArtifact = () => {
    if (!currentArtifact) return;

    // التحميل المباشر للملفات الثنائية (PDF أو DOCX) من الخادم
    if ((isPdf || isDocx) && workspaceDownloadUrl) {
      const a = document.createElement('a');
      a.href = workspaceDownloadUrl;
      a.download = currentArtifact.title || `document.${isPdf ? 'pdf' : 'docx'}`;
      a.click();
      return;
    }

    const content = isWebPreview && activeTab === 'preview' ? sandboxHtml : currentArtifact.code;
    const mime = isWebPreview && activeTab === 'preview' ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentArtifact.title || `artifact_${selectedIndex + 1}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenExternalTab = () => {
    if (isPdf && workspaceFileUrl) {
      window.open(workspaceFileUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (!sandboxHtml) return;
    const blob = new Blob([sandboxHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleReloadPreview = () => {
    setRuntimeError(null);
    setReloadKey((k) => k + 1);
  };

  const viewportWidths = {
    desktop: 'w-full',
    tablet: 'w-[768px] max-w-full shadow-2xl border-x border-obsidian-700',
    mobile: 'w-[390px] max-w-full shadow-2xl border-x border-obsidian-700',
  };

  const codeLines = useMemo(() => (currentArtifact?.code || '').split('\n'), [currentArtifact]);

  return (
    <aside
      className={`h-full border-s border-obsidian-800 bg-obsidian-950 flex flex-col shrink-0 transition-all duration-300 z-20 ${
        isExpanded ? 'w-[74vw] max-w-5xl' : 'w-[460px] xl:w-[560px] max-w-full'
      }`}
    >
      {/* 1. الشريط العلوي لاستوديو الأكواد والمستندات */}
      <div className="h-14 px-4 border-b border-obsidian-800 bg-obsidian-900/90 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
            {isPdf || isDocx ? (
              <FileText className="w-4 h-4 text-emerald-400" />
            ) : (
              <Code2 className="w-4 h-4 text-cyan-400" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">
              {isPdf || isDocx ? 'استوديو المستندات والمعاينة' : 'استوديو الأكواد والمعاينة الحية'}
            </div>
            {currentArtifact?.filePath && (
              <div dir="ltr" className="text-[10px] font-mono text-slate-400 truncate">
                {currentArtifact.filePath}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400 hover:text-white transition"
            title={isExpanded ? 'تصغير اللوحة' : 'توسيع اللوحة'}
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 transition"
            title="إغلاق الاستوديو"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. شريط اختيار الملفات/المخرجات في الجلسة */}
      {resolvedArtifacts.length > 0 && (
        <div className="px-3 py-2 border-b border-obsidian-800/80 bg-obsidian-900/50 flex items-center gap-1.5 overflow-x-auto">
          {resolvedArtifacts.map((art, idx) => {
            const isSelected = idx === selectedIndex && activeTab !== 'files';
            const visualBadge = canOpenVisualTab(art);
            const docBadge = isPdfArtifact(art) || isDocxArtifact(art);

            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSelectedIndex(idx);
                  setRuntimeError(null);
                  setActiveTab(visualBadge ? 'preview' : 'code');
                }}
                dir="ltr"
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono flex items-center gap-1.5 shrink-0 border transition ${
                  isSelected
                    ? 'bg-cyan-500/15 text-cyan-200 border-cyan-500/40 font-semibold'
                    : 'bg-obsidian-900/80 text-slate-400 border-obsidian-800 hover:text-slate-200'
                }`}
              >
                {docBadge ? (
                  <FileText className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <FileCode2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                )}
                <span className="truncate max-w-[160px]">{art.title || `artifact_${idx + 1}`}</span>
                {visualBadge && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" title="قابل للمعاينة" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* 3. شريط التبويب والأدوات */}
      <div className="px-3 py-2 border-b border-obsidian-800 bg-obsidian-950 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-obsidian-900 p-1 rounded-xl border border-obsidian-800">
          <button
            type="button"
            disabled={!hasVisualTab}
            onClick={() => setActiveTab('preview')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'preview' && hasVisualTab
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white disabled:opacity-35 disabled:pointer-events-none'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{isDocx ? 'المستند' : 'معاينة حية'}</span>
          </button>

          <button
            type="button"
            disabled={!currentArtifact || !currentArtifact.code}
            onClick={() => setActiveTab('code')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'code'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white disabled:opacity-35'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>{isPdf || isDocx ? 'المحتوى النصي' : 'الكود'}</span>
          </button>

          {modifiedFiles.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('files')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'files'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>الملفات ({modifiedFiles.length})</span>
            </button>
          )}
        </div>

        {/* أدوات السياق */}
        {activeTab === 'preview' && hasVisualTab && (
          <div className="flex items-center gap-1">
            {isWebPreview && (
              <div className="hidden sm:flex items-center bg-obsidian-900 p-0.5 rounded-lg border border-obsidian-800">
                <button
                  type="button"
                  onClick={() => setViewport('desktop')}
                  className={`p-1.5 rounded-md transition ${
                    viewport === 'desktop' ? 'bg-obsidian-800 text-cyan-300' : 'text-slate-400 hover:text-white'
                  }`}
                  title="سطح المكتب (100%)"
                >
                  <Monitor className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('tablet')}
                  className={`p-1.5 rounded-md transition ${
                    viewport === 'tablet' ? 'bg-obsidian-800 text-cyan-300' : 'text-slate-400 hover:text-white'
                  }`}
                  title="جهاز لوحي (768px)"
                >
                  <Tablet className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('mobile')}
                  className={`p-1.5 rounded-md transition ${
                    viewport === 'mobile' ? 'bg-obsidian-800 text-cyan-300' : 'text-slate-400 hover:text-white'
                  }`}
                  title="هاتف ذكي (390px)"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {(isWebPreview || isPdf) && (
              <>
                <button
                  type="button"
                  onClick={handleReloadPreview}
                  className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-800 text-slate-300 transition"
                  title="تحديث المعاينة"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={handleOpenExternalTab}
                  className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-800 text-cyan-300 transition"
                  title="فتح في تبويب متصفح مستقل"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {(isPdf || isDocx) && (
              <button
                type="button"
                onClick={handleDownloadArtifact}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                title="تحميل الملف"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تحميل {isPdf ? 'PDF' : 'DOCX'}</span>
              </button>
            )}
          </div>
        )}

        {activeTab === 'code' && currentArtifact && (
          <div className="flex items-center gap-1.5">
            {!isPdf && !isDocx && (
              <button
                type="button"
                onClick={() => setIsEditingCode(!isEditingCode)}
                className={`px-2 py-1 rounded-lg border text-[11px] flex items-center gap-1 transition ${
                  isEditingCode
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                    : 'bg-obsidian-900 border-obsidian-800 text-slate-300 hover:text-white'
                }`}
                title="تعديل الكود مباشرة وتحديث المعاينة"
              >
                <Pencil className="w-3 h-3" />
                <span>{isEditingCode ? 'إنهاء التعديل' : 'تعديل حي'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyCode}
              className="px-2 py-1 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-800 text-slate-300 text-[11px] flex items-center gap-1 transition"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'نُسخ' : 'نسخ'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadArtifact}
              className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-800 text-cyan-300 transition"
              title="تحميل الملف"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 4. منطقة العرض الرئيسية */}
      <div className="flex-1 overflow-hidden flex flex-col bg-[#080b12]">
        {!currentArtifact && activeTab !== 'files' ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 space-y-2">
            <Code2 className="w-10 h-10 text-slate-600" />
            <div className="text-sm font-semibold text-slate-300">لا توجد مخرجات محددة حالياً</div>
            <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
              اطلب من الوكيل بناء تطبيق ويب أو إنشاء تقرير PDF أو مستند Word وسيظهر هنا فوراً.
            </p>
          </div>
        ) : activeTab === 'preview' && isPdf ? (
          /* معاينة PDF حية مباشرة */
          <div className="flex-1 flex flex-col overflow-hidden bg-[#1e2430]">
            <iframe
              key={`${selectedIndex}-${reloadKey}`}
              title={currentArtifact.title || 'PDF Preview'}
              src={`${workspaceFileUrl}#toolbar=1&navpanes=0`}
              className="w-full h-full border-0"
            />
          </div>
        ) : activeTab === 'preview' && isDocx ? (
          /* بطاقة مستند Word (.docx) مع زر التحميل الفوري */
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-full max-w-md p-6 rounded-2xl bg-obsidian-900/90 border border-obsidian-800 shadow-2xl space-y-5">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center">
                <FileText className="w-8 h-8 text-blue-400" />
              </div>

              <div className="space-y-1.5">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-300 font-mono text-[11px] font-semibold">
                  Microsoft Word (.docx)
                </span>
                <h3 dir="ltr" className="text-base font-bold text-white font-mono break-all">
                  {currentArtifact.title}
                </h3>
                {currentArtifact.sizeBytes > 0 && (
                  <p dir="ltr" className="text-xs font-mono text-slate-400">
                    {formatFileSize(currentArtifact.sizeBytes)}
                  </p>
                )}
              </div>

              {currentArtifact.filePath && (
                <div
                  dir="ltr"
                  className="p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-800 font-mono text-[11px] text-slate-400 break-all"
                >
                  {currentArtifact.filePath}
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadArtifact}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-l from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 transition"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل ملف Word (.docx)</span>
                </button>

                {currentArtifact.code && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('code')}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700 text-slate-200 text-xs font-semibold transition"
                  >
                    عرض المحتوى النصي
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : activeTab === 'preview' && isWebPreview ? (
          /* معاينة الويب التفاعلية المعزولة */
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-auto flex justify-center bg-[#060911]">
              <iframe
                key={`${selectedIndex}-${reloadKey}`}
                title={currentArtifact.title || 'Live Sandbox Preview'}
                srcDoc={sandboxHtml}
                sandbox="allow-scripts allow-forms allow-modals allow-popups"
                className={`h-full bg-white transition-all duration-200 ${viewportWidths[viewport]}`}
              />
            </div>

            {runtimeError && (
              <div
                dir="ltr"
                className="px-3.5 py-2 bg-rose-950/90 border-t border-rose-500/40 text-rose-200 text-xs font-mono flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 truncate">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="truncate">{runtimeError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRuntimeError(null)}
                  className="text-rose-300 hover:text-white shrink-0"
                >
                  ×
                </button>
              </div>
            )}
          </div>
        ) : activeTab === 'files' ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>مسار العمل النشط:</span>
              <code dir="ltr" className="font-mono text-[11px] text-cyan-300">
                {workspacePath}
              </code>
            </div>

            <div className="space-y-2">
              {modifiedFiles.map((filePath, idx) => {
                const matchingIdx = resolvedArtifacts.findIndex((a) => a.filePath === filePath);
                return (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-obsidian-900 border border-obsidian-800 flex items-center justify-between gap-2"
                  >
                    <div dir="ltr" className="font-mono text-xs text-slate-200 truncate">
                      {filePath}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {matchingIdx !== -1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedIndex(matchingIdx);
                            setActiveTab(canOpenVisualTab(resolvedArtifacts[matchingIdx]) ? 'preview' : 'code');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-[11px] font-semibold transition"
                        >
                          فتح
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(filePath);
                          setCopiedPath(filePath);
                          setTimeout(() => setCopiedPath(''), 1500);
                        }}
                        className="p-1.5 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-slate-400 hover:text-white transition"
                        title="نسخ المسار"
                      >
                        {copiedPath === filePath ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* عرض الكود المصدري أو المحتوى النصي */
          <div dir="ltr" className="flex-1 overflow-auto font-mono text-[13px] leading-[1.65]">
            {isEditingCode ? (
              <textarea
                value={currentArtifact.code}
                onChange={(e) =>
                  setEditedCodes((prev) => ({
                    ...prev,
                    [selectedIndex]: e.target.value,
                  }))
                }
                spellCheck={false}
                className="w-full h-full p-4 bg-[#080b12] text-slate-100 focus:outline-none resize-none font-mono text-[13px] leading-[1.65]"
              />
            ) : (
              <table className="w-full border-collapse">
                <tbody>
                  {codeLines.map((line, i) => (
                    <tr key={i} className="hover:bg-obsidian-900/60">
                      <td className="select-none px-3 py-0.5 text-end text-[11px] text-slate-600 w-12 align-top">
                        {i + 1}
                      </td>
                      <td className="px-3 py-0.5 text-slate-200 whitespace-pre">{line || ' '}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
```

---

## `frontend\src\components\ExecutionTimeline.jsx`

```javascript
'use client';

import React, { useState, memo } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  Loader2,
  ShieldAlert,
  BrainCircuit,
  Copy,
  Check,
} from 'lucide-react';

const SENSITIVE_KEY_PATTERN = /api[-_]?key|password|passwd|token|secret|authorization|credential/i;

function maskSensitiveData(data) {
  if (!data || typeof data !== 'object') return data;
  try {
    return JSON.parse(
      JSON.stringify(data, (key, value) => {
        if (key && SENSITIVE_KEY_PATTERN.test(key) && typeof value === 'string') {
          return value.length > 8 ? `${value.slice(0, 4)}...${value.slice(-4)}` : '********';
        }
        return value;
      })
    );
  } catch {
    return data;
  }
}

const ExecutionTimeline = memo(function ExecutionTimeline({
  steps = [],
  liveEvents = [],
  pendingApproval = null,
  onApproveAction,
  isRunning = false,
}) {
  const [expanded, setExpanded] = useState(true);
  const [copiedStepIdx, setCopiedStepIdx] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);

  if (steps.length === 0 && liveEvents.length === 0 && !pendingApproval && !isRunning) {
    return null;
  }

  const visibleLiveEvents = liveEvents.slice(-10);

  const handleCopyPayload = async (payload, idx) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(maskSensitiveData(payload), null, 2));
      setCopiedStepIdx(idx);
      setTimeout(() => setCopiedStepIdx(null), 1800);
    } catch {
      // تجاهل أخطاء الحافظة في البيئات المقيدة
    }
  };

  const handleApprovalClick = async (approvalId, approved) => {
    if (!onApproveAction || submittingId === approvalId) return;
    setSubmittingId(approvalId);
    try {
      await onApproveAction(approvalId, approved);
    } finally {
      setSubmittingId(null);
    }
  };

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
          {/* عرض آخر 10 أحداث حية أثناء التنفيذ */}
          {isRunning && visibleLiveEvents.length > 0 && (
            <div className="space-y-1.5 border-r-2 border-cyan-500/50 pr-3">
              {visibleLiveEvents.map((ev, i) => (
                <div
                  key={ev.id || `${ev.type}-${ev.timestamp || i}`}
                  className="text-slate-300 flex items-start gap-2"
                >
                  <span className="text-cyan-400 font-mono shrink-0">[{ev.type}]</span>
                  <span className="break-words">
                    {ev.message || ev.thought || (ev.toolName ? `تشغيل الأداة: ${ev.toolName}` : '')}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* عرض الخطوات المكتملة */}
          {steps.map((step, idx) => {
            const safeInput = step.toolInput ? maskSensitiveData(step.toolInput) : null;

            return (
              <div
                key={step.id || `${step.toolName}-${step.durationMs || 0}-${idx}`}
                className="p-2.5 rounded-lg bg-obsidian-900 border border-obsidian-800 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-slate-200">
                    {step.status === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : step.status === 'error' ? (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                    <span className="font-mono text-cyan-300">{step.toolName}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {safeInput && (
                      <button
                        type="button"
                        onClick={() => handleCopyPayload(safeInput, idx)}
                        className="px-1.5 py-0.5 rounded bg-obsidian-950 hover:bg-obsidian-800 text-[10px] text-slate-400 hover:text-slate-200 flex items-center gap-1 transition"
                        title="نسخ معاملات الأداة"
                      >
                        {copiedStepIdx === idx ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedStepIdx === idx ? 'نُسخ' : 'نسخ'}</span>
                      </button>
                    )}
                    {step.durationMs > 0 && (
                      <span className="text-[11px] text-slate-500 font-mono" dir="ltr">
                        {step.durationMs}ms
                      </span>
                    )}
                  </div>
                </div>

                {step.thought && (
                  <p className="text-slate-400 leading-relaxed break-words">{step.thought}</p>
                )}

                {safeInput && (
                  <pre
                    dir="ltr"
                    className="p-2 rounded bg-obsidian-950 text-[11px] text-slate-300 overflow-x-auto max-h-56 font-mono"
                  >
                    {JSON.stringify(safeInput, null, 2)}
                  </pre>
                )}
              </div>
            );
          })}

          {/* بطاقة طلب الموافقة البشرية للأدوات الخطرة (Human-in-the-Loop) */}
          {pendingApproval && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-300 font-bold">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>تأكيد أمني مطلوب قبل تنفيذ: {pendingApproval.toolName}</span>
              </div>
              <pre
                dir="ltr"
                className="p-2 rounded bg-obsidian-950 text-[11px] text-amber-200 overflow-x-auto max-h-56 font-mono"
              >
                {JSON.stringify(
                  maskSensitiveData(pendingApproval.arguments || pendingApproval.toolArgs),
                  null,
                  2
                )}
              </pre>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={submittingId === pendingApproval.approvalId}
                  onClick={() => handleApprovalClick(pendingApproval.approvalId, true)}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5 transition"
                >
                  {submittingId === pendingApproval.approvalId && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>موافقة وتنفيذ الآن</span>
                </button>
                <button
                  type="button"
                  disabled={submittingId === pendingApproval.approvalId}
                  onClick={() => handleApprovalClick(pendingApproval.approvalId, false)}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-600 disabled:opacity-50 text-white font-semibold transition"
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
});

export default ExecutionTimeline;
```

---

## `frontend\src\components\ExportModal.jsx`

```javascript
﻿'use client';

import React, { useState } from 'react';
import {
  X, Archive, BrainCircuit, Code2, MessageSquareShare,
  FileText, FileJson, Download, Copy, Check, Loader2,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050';

const EXPORT_OPTIONS = [
  {
    id: 'pdf',
    platform: 'طباعة وأرشفة',
    title: 'تقرير PDF احترافي منظم (RTL)',
    desc: 'ملف PDF عربي منسق مع صناديق الأكواد الملوّنة وبيانات الجلسة وترقيم الصفحات.',
    howToUse: 'اضغط "تحميل الملف" بالأسفل ليتم توليد ملف PDF وتنزيله مباشرة.',
    icon: FileText,
    accent: 'text-rose-400 border-rose-500/40 bg-rose-500/10',
    supportsCopy: false,
    supportsScope: false,
  },
  {
    id: 'gemini_zip',
    platform: 'Google Gemini',
    title: 'أرشيف المحادثات الرسمي لـ Gemini (.zip)',
    desc: 'متوافق مباشرة مع زر (+ Add) في قسم Import chats في Gemini لاستيراد المحادثة كاملة.',
    howToUse: 'افتح Gemini > Settings > Import memory to Gemini > اضغط + Add وارفع ملف الـ .zip.',
    icon: Archive,
    accent: 'text-blue-400 border-blue-500/40 bg-blue-500/10',
    supportsCopy: false,
    supportsScope: true,
  },
  {
    id: 'gemini_memory',
    platform: 'Google Gemini',
    title: 'ملخص الذاكرة الدائمة لـ Gemini (Memory)',
    desc: 'مكتوب بصيغة الغائب (The user...) وخالٍ تماماً من ضمائر I / you كما يشترط Gemini.',
    howToUse: 'انسخ النص والصقه في خانة "Paste your info here" ثم اضغط + Add memory.',
    icon: BrainCircuit,
    accent: 'text-cyan-400 border-cyan-500/40 bg-cyan-500/10',
    supportsCopy: true,
    supportsScope: false,
  },
  {
    id: 'claude_memory',
    platform: 'Anthropic Claude',
    title: 'استيراد الذاكرة إلى Claude (Memory Import)',
    desc: 'مهيكل بأقسام واضحة ليتعرف عليها Claude ويحوّلها تلقائياً إلى عناصر ذاكرة دائمة.',
    howToUse: 'افتح Claude > Settings > Memory > Start import > الصق النص واضغط Add to memory.',
    icon: BrainCircuit,
    accent: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
    supportsCopy: true,
    supportsScope: false,
  },
  {
    id: 'claude_xml',
    platform: 'Anthropic Claude',
    title: 'حزمة استكمال الجلسة لـ Claude (.xml)',
    desc: 'تغليف XML احترافي للسياق والملفات المعدّلة وسجل المحادثة لمشاريع Claude.',
    howToUse: 'انسخه في بداية محادثة جديدة في Claude أو ارفعه كملف داخل Claude Project.',
    icon: Code2,
    accent: 'text-orange-400 border-orange-500/40 bg-orange-500/10',
    supportsCopy: true,
    supportsScope: false,
  },
  {
    id: 'chatgpt_handoff',
    platform: 'OpenAI ChatGPT',
    title: 'حزمة نقل السياق والذاكرة لـ ChatGPT (.md)',
    desc: 'تتضمن توجيهاً لحفظ التفضيلات في Saved Memory واستكمال الجلسة البرمجية فوراً.',
    howToUse: 'انسخ المحتوى أو ارفع الملف في محادثة ChatGPT جديدة أو داخل مجلد Project.',
    icon: MessageSquareShare,
    accent: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
    supportsCopy: true,
    supportsScope: false,
  },
  {
    id: 'json',
    platform: 'XERIF-AI AGENT',
    title: 'حزمة تبادل كاملة (.xerif.json)',
    desc: 'تحفظ كامل الرسائل وبصمات الملفات لإعادة استيرادها لاحقاً داخل XERIF-AI AGENT.',
    howToUse: 'تُستخدم للنسخ الاحتياطي وإعادة الاستيراد في النظام.',
    icon: FileJson,
    accent: 'text-purple-400 border-purple-500/40 bg-purple-500/10',
    supportsCopy: false,
    supportsScope: false,
  },
];

export default function ExportModal({ isOpen, onClose, sessionId, sessionTitle }) {
  const [selectedFormat, setSelectedFormat] = useState('pdf');
  const [includeSteps, setIncludeSteps] = useState(true);
  const [scope, setScope] = useState('single');
  const [loadingAction, setLoadingAction] = useState(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const activeOption = EXPORT_OPTIONS.find((o) => o.id === selectedFormat);

  const handleAction = async (mode) => {
    setLoadingAction(mode);
    setError('');
    try {
      const params = new URLSearchParams({
        format: selectedFormat,
        includeSteps: String(includeSteps),
        scope,
      });
      const res = await fetch(
        `${API_BASE}/api/agent/conversations/${encodeURIComponent(sessionId)}/export?${params}`
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'فشل تصدير المحادثة');
      }

      if (selectedFormat === 'pdf' || selectedFormat === 'gemini_zip') {
        const blob = await res.blob();
        const disposition = res.headers.get('Content-Disposition') || '';
        const match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
        const fallbackExt = selectedFormat === 'pdf' ? 'pdf' : 'zip';
        const filename = match ? decodeURIComponent(match[1]) : `${sessionId}.${fallbackExt}`;

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
        onClose();
        return;
      }

      const data = await res.json();
      if (mode === 'copy' && data.content) {
        await navigator.clipboard.writeText(data.content);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
        return;
      }

      const blob = new Blob([data.content], { type: data.mimeType || 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = data.filename;
      a.click();
      URL.revokeObjectURL(url);
      if (!activeOption?.supportsCopy) onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
          <div>
            <h3 className="text-sm font-bold text-white">تصدير ونقل السياق والذاكرة</h3>
            <p className="text-xs text-slate-400 truncate max-w-lg mt-0.5">{sessionTitle || sessionId}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto space-y-2 pr-1">
          {EXPORT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isSelected = selectedFormat === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedFormat(opt.id)}
                className={`w-full p-3 rounded-xl border text-right transition flex items-start gap-3 ${
                  isSelected
                    ? 'bg-slate-800 border-blue-500 shadow-md'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className={`p-2 rounded-lg border shrink-0 mt-0.5 ${opt.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-100">{opt.title}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                      {opt.platform}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-relaxed">{opt.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        {activeOption && (
          <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-[11px] text-blue-200 shrink-0">
            <strong>طريقة الاستخدام:</strong> {activeOption.howToUse}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 px-3.5 py-2.5 rounded-xl border border-slate-800 shrink-0">
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeSteps}
              onChange={(e) => setIncludeSteps(e.target.checked)}
              className="accent-blue-500"
            />
            <span>تضمين خطوات تنفيذ الأدوات</span>
          </label>

          {activeOption?.supportsScope && (
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span>نطاق الأرشيف:</span>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
              >
                <option value="single">الجلسة الحالية فقط</option>
                <option value="all">جميع جلسات XERIF-AI دفعة واحدة</option>
              </select>
            </div>
          )}
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-300 shrink-0">
            ⚠️ {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800 shrink-0">
          {activeOption?.supportsCopy && (
            <button
              type="button"
              disabled={Boolean(loadingAction)}
              onClick={() => handleAction('copy')}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-cyan-300 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              {loadingAction === 'copy' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : copied ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              <span>{copied ? 'تم النسخ للحافظة!' : 'نسخ النص للحافظة'}</span>
            </button>
          )}

          <button
            type="button"
            disabled={Boolean(loadingAction)}
            onClick={() => handleAction('download')}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition shadow-md shadow-blue-600/20"
          >
            {loadingAction === 'download' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>تحميل الملف</span>
          </button>
        </div>
      </div>
    </div>
  );
}
```

---

## `frontend\src\components\MarkdownRenderer.jsx`

```javascript
'use client';

import React, { useState, useMemo } from 'react';
import { Copy, Check, Code2, Terminal } from 'lucide-react';

function CodeBlock({ language, code, onOpenInStudio }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const lineCount = useMemo(() => code.split('\n').length, [code]);

  return (
    <div
      dir="ltr"
      className="my-4 rounded-xl overflow-hidden border border-obsidian-700/90 bg-[#090d16] shadow-lg shadow-black/30"
    >
      {/* شريط رأس كتلة الكود */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-obsidian-900/95 border-b border-obsidian-800 text-xs">
        <div className="flex items-center gap-2 text-slate-400">
          <Terminal className="w-3.5 h-3.5 text-cyan-400" />
          <span className="font-mono font-semibold text-cyan-300 uppercase tracking-wider text-[11px]">
            {language || 'code'}
          </span>
          <span className="text-[10px] text-slate-500">({lineCount} lines)</span>
        </div>

        <div className="flex items-center gap-1.5">
          {onOpenInStudio && (
            <button
              type="button"
              onClick={() =>
                onOpenInStudio({
                  title: `snippet.${language || 'txt'}`,
                  language: language || 'plaintext',
                  code,
                })
              }
              className="px-2 py-1 rounded-md bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/25 text-[11px] font-medium flex items-center gap-1 transition"
            >
              <Code2 className="w-3 h-3" />
              <span>استوديو الأكواد</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="px-2 py-1 rounded-md bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 border border-obsidian-700/70 text-[11px] flex items-center gap-1 transition"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-300">تم النسخ</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>نسخ</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* محتوى الكود */}
      <pre className="p-4 overflow-x-auto text-[13px] leading-[1.65] text-slate-200 font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
}

/**
 * تحليل التنسيق الداخلي للسطر (Bold, Italic, Inline Code, Links)
 */
function renderInlineFormatting(text, keyPrefix = '') {
  if (!text) return null;

  // تقسيم حسب الكود المضمن `...` أولاً لحمايته من أي تنسيق داخلي
  const codeSegments = text.split(/(`[^`\n]+`)/g);

  return codeSegments.map((seg, i) => {
    if (seg.startsWith('`') && seg.endsWith('`') && seg.length > 2) {
      return (
        <code
          key={`${keyPrefix}-code-${i}`}
          dir="ltr"
          className="mx-1 px-1.5 py-0.5 rounded-md bg-obsidian-800/95 border border-obsidian-700/80 text-cyan-300 font-mono text-[0.86em]"
        >
          {seg.slice(1, -1)}
        </code>
      );
    }

    // تقسيم النص العريض **...** والروابط [label](url)
    const tokenRegex = /(\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\([^)]+\))/g;
    const parts = seg.split(tokenRegex);

    return parts.map((part, j) => {
      if (!part) return null;

      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={`${keyPrefix}-b-${i}-${j}`} className="font-bold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }

      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={`${keyPrefix}-i-${i}-${j}`} className="italic text-slate-200">
            {part.slice(1, -1)}
          </em>
        );
      }

      const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        return (
          <a
            key={`${keyPrefix}-a-${i}-${j}`}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-cyan-400 hover:text-cyan-300 underline decoration-cyan-500/40 underline-offset-4 transition"
          >
            {linkMatch[1]}
          </a>
        );
      }

      return <React.Fragment key={`${keyPrefix}-t-${i}-${j}`}>{part}</React.Fragment>;
    });
  });
}

function renderMarkdownTable(tableLines, key) {
  const rows = tableLines
    .map((line) =>
      line
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((cell) => cell.trim())
    )
    .filter((cells) => cells.length > 0);

  if (rows.length < 2) return null;

  const headers = rows[0];
  const isSeparator = rows[1].every((cell) => /^:?-{2,}:?$/.test(cell));
  const bodyRows = isSeparator ? rows.slice(2) : rows.slice(1);

  return (
    <div key={key} className="my-4 overflow-x-auto rounded-xl border border-obsidian-700/80 bg-obsidian-900/60">
      <table className="w-full text-sm text-start border-collapse">
        <thead>
          <tr className="bg-obsidian-850 border-b border-obsidian-700">
            {headers.map((h, idx) => (
              <th key={idx} className="px-4 py-2.5 font-bold text-cyan-300 text-start whitespace-nowrap">
                {renderInlineFormatting(h, `th-${key}-${idx}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-obsidian-800/80">
          {bodyRows.map((row, rIdx) => (
            <tr key={rIdx} className="hover:bg-obsidian-850/40 transition-colors">
              {headers.map((_, cIdx) => (
                <td key={cIdx} className="px-4 py-2.5 text-slate-200 leading-relaxed">
                  {renderInlineFormatting(row[cIdx] || '', `td-${key}-${rIdx}-${cIdx}`)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function renderTextSegment(text, segmentKey, onOpenInStudio) {
  const lines = text.split(/\r?\n/);
  const elements = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // 1. فاصل أفقي
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      elements.push(<hr key={`${segmentKey}-hr-${i}`} className="my-5 border-obsidian-800" />);
      i++;
      continue;
    }

    // 2. العناوين (# إلى ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      // إزالة النجمتين الزائدتين إن أحاطت بالعنوان بالكامل مثل ### **العنوان**
      const cleanHeading = headingMatch[2].replace(/^\*\*(.+)\*\*$/, '$1');

      const styles = {
        1: 'text-xl font-bold text-white mt-6 mb-3 pb-2 border-b border-obsidian-800',
        2: 'text-lg font-bold text-cyan-300 mt-5 mb-2.5 flex items-center gap-2',
        3: 'text-base font-bold text-slate-100 mt-4 mb-2',
        4: 'text-sm font-bold text-cyan-200 mt-3 mb-1.5',
      };

      const Tag = `h${level}`;
      elements.push(
        <Tag key={`${segmentKey}-h-${i}`} dir="auto" className={styles[level]}>
          {renderInlineFormatting(cleanHeading, `h-${segmentKey}-${i}`)}
        </Tag>
      );
      i++;
      continue;
    }

    // 3. الجداول (Markdown Tables)
    if (trimmed.startsWith('|') && trimmed.endsWith('|') && i + 1 < lines.length) {
      const nextTrimmed = lines[i + 1].trim();
      if (nextTrimmed.startsWith('|') && nextTrimmed.includes('-')) {
        const tableLines = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          tableLines.push(lines[i]);
          i++;
        }
        elements.push(renderMarkdownTable(tableLines, `${segmentKey}-tbl-${i}`));
        continue;
      }
    }

    // 4. الاقتباسات والملاحظات البارزة (> ...)
    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      elements.push(
        <blockquote
          key={`${segmentKey}-q-${i}`}
          dir="auto"
          className="my-3.5 ps-4 pe-3 py-2.5 border-s-4 border-cyan-500 bg-cyan-950/20 rounded-e-xl text-slate-200 text-[14.5px] leading-relaxed"
        >
          {quoteLines.map((ql, qIdx) => (
            <p key={qIdx} className={qIdx > 0 ? 'mt-1.5' : ''}>
              {renderInlineFormatting(ql, `q-${segmentKey}-${i}-${qIdx}`)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // 5. القوائم النقطية (* أو -)
    if (/^[-*•]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        const itemText = lines[i].replace(/^\s*[-*•]\s+/, '');
        items.push(itemText);
        i++;
      }
      elements.push(
        <ul
          key={`${segmentKey}-ul-${i}`}
          dir="auto"
          className="my-3 space-y-2 ps-5 list-disc marker:text-cyan-400 text-[15px] leading-[1.8] text-slate-200"
        >
          {items.map((item, idx) => (
            <li key={idx} className="ps-1">
              {renderInlineFormatting(item, `ul-${segmentKey}-${i}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // 6. القوائم الرقمية (1. 2. 3.)
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        const match = lines[i].match(/^\s*(\d+)[.)]\s+(.*)$/);
        if (match) {
          items.push({ num: match[1], text: match[2] });
        }
        i++;
      }
      elements.push(
        <ol
          key={`${segmentKey}-ol-${i}`}
          dir="auto"
          className="my-3 space-y-2.5 text-[15px] leading-[1.8] text-slate-200"
        >
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span className="mt-1 shrink-0 w-6 h-6 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-mono text-xs font-bold flex items-center justify-center">
                {item.num}
              </span>
              <div className="flex-1 min-w-0">
                {renderInlineFormatting(item.text, `ol-${segmentKey}-${i}-${idx}`)}
              </div>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // 7. فقرة نصية عادية (تجمع الأسطر المتتالية غير الفارغة في فقرة متناسقة)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,4}\s+|[-*•]\s+|\d+[.)]\s+|>\s?|```|---|\*\*\*|\|)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }

    if (paraLines.length > 0) {
      elements.push(
        <p
          key={`${segmentKey}-p-${i}`}
          dir="auto"
          className="my-2.5 text-[15px] leading-[1.85] text-slate-200/95"
        >
          {renderInlineFormatting(paraLines.join(' '), `p-${segmentKey}-${i}`)}
        </p>
      );
    } else {
      i++;
    }
  }

  return elements;
}

export default function MarkdownRenderer({ content, onOpenInStudio }) {
  const cleanedContent = useMemo(() => {
    return String(content || '')
      .replace(/<think>[\s\S]*?<\/think>/gi, '')
      .replace(/<thinking>[\s\S]*?<\/thinking>/gi, '')
      .trim();
  }, [content]);

  // تقسيم المحتوى إلى كتل كود مغلقة (أو مفتوحة أثناء التدفق) ونصوص Markdown
  const blocks = useMemo(() => {
    const result = [];
    const fenceRegex = /```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)(?:```|$)/g;
    let lastIndex = 0;
    let match;

    while ((match = fenceRegex.exec(cleanedContent)) !== null) {
      if (match.index > lastIndex) {
        result.push({
          type: 'text',
          value: cleanedContent.slice(lastIndex, match.index),
        });
      }
      result.push({
        type: 'code',
        language: match[1] || 'plaintext',
        value: match[2].replace(/\n$/, ''),
      });
      lastIndex = fenceRegex.lastIndex;
    }

    if (lastIndex < cleanedContent.length) {
      result.push({
        type: 'text',
        value: cleanedContent.slice(lastIndex),
      });
    }

    return result;
  }, [cleanedContent]);

  return (
    <div className="xerif-prose w-full break-words">
      {blocks.map((block, idx) => {
        if (block.type === 'code') {
          return (
            <CodeBlock
              key={`code-${idx}`}
              language={block.language}
              code={block.value}
              onOpenInStudio={onOpenInStudio}
            />
          );
        }
        return <React.Fragment key={`txt-${idx}`}>{renderTextSegment(block.value, idx, onOpenInStudio)}</React.Fragment>;
      })}
    </div>
  );
}
```

---

## `frontend\src\components\SettingsModal.jsx`

```javascript
'use client';

import React, { useState, useEffect } from 'react';
import { X, KeyRound, Save, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { fetchAgentSettings, saveAgentSettings } from '../lib/api';

export default function SettingsModal({ isOpen, onClose, onSaved }) {
  const [current, setCurrent] = useState(null);
  const [geminiInput, setGeminiInput] = useState('');
  const [groqInput, setGroqInput] = useState('');
  const [openRouterInput, setOpenRouterInput] = useState('');
  const [cloudflareInput, setCloudflareInput] = useState('');
  const [cohereInput, setCohereInput] = useState('');
  const [zaiInput, setZaiInput] = useState('');
  const [ollamaModel, setOllamaModel] = useState('qwen2.5-coder:7b');
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSavedBanner(false);
    setErrorBanner('');
    fetchAgentSettings()
      .then((res) => {
        if (res.success && res.settings) {
          setCurrent(res.settings);
          setOllamaModel(res.settings.ollamaCoderModel || 'qwen2.5-coder:7b');
        }
      })
      .catch((err) => setErrorBanner(`تعذر تحميل الإعدادات: ${err.message}`));
  }, [isOpen]);

  if (!isOpen) return null;

  const parseKeyLines = (raw) =>
    raw
      .split(/[\r\n,]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 10);

  const renderKeyBadges = (list) => {
    if (!Array.isArray(list) || list.length === 0) return null;
    return (
      <div dir="ltr" className="flex flex-wrap gap-1.5">
        {list.map((k, idx) => (
          <span
            key={k.id || idx}
            className="px-2 py-0.5 rounded bg-obsidian-950 border border-obsidian-800 font-mono text-[11px] text-slate-400"
          >
            {k.masked}
          </span>
        ))}
      </div>
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    setErrorBanner('');
    try {
      const payload = {
        ollamaCoderModel: ollamaModel.trim() || 'qwen2.5-coder:7b',
        ...(geminiInput.trim() ? { geminiKeys: parseKeyLines(geminiInput) } : {}),
        ...(groqInput.trim() ? { groqKeys: parseKeyLines(groqInput) } : {}),
        ...(openRouterInput.trim() ? { openRouterKeys: parseKeyLines(openRouterInput) } : {}),
        ...(cloudflareInput.trim() ? { cloudflareAccounts: parseKeyLines(cloudflareInput) } : {}),
        ...(cohereInput.trim() ? { cohereKeys: parseKeyLines(cohereInput) } : {}),
        ...(zaiInput.trim() ? { zaiKeys: parseKeyLines(zaiInput) } : {}),
      };
      const res = await saveAgentSettings(payload);
      if (res.success) {
        setCurrent(res.settings);
        setGeminiInput('');
        setGroqInput('');
        setOpenRouterInput('');
        setCloudflareInput('');
        setCohereInput('');
        setZaiInput('');
        setSavedBanner(true);
        if (onSaved) onSaved();
      } else {
        setErrorBanner(res.error || 'فشل حفظ الإعدادات.');
      }
    } catch (err) {
      setErrorBanner(`خطأ في الاتصال: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const cloudflareList = current?.keys?.cloudflare || current?.keys?.cloudflareAccounts || [];
  const cohereList = current?.keys?.cohere || [];
  const zaiList = current?.keys?.zai || [];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-obsidian-900 border border-obsidian-700 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-obsidian-800 pb-3">
          <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
            <KeyRound className="w-4 h-4" />
            <span>خزنة الإعدادات ومفاتيح API (Hot-Reload)</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-xs max-h-[75vh] overflow-y-auto pl-1">
          {/* Google Gemini */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Google Gemini API (الحالية: {current?.keys?.gemini?.length || 0})
            </label>
            {renderKeyBadges(current?.keys?.gemini)}
            <textarea
              rows={2}
              dir={geminiInput ? 'ltr' : 'rtl'}
              value={geminiInput}
              onChange={(e) => setGeminiInput(e.target.value)}
              placeholder="ألصق مفاتيح Gemini الجديدة هنا (مفتاح في كل سطر أو مفصولة بفاصلة)..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* Groq */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Groq Fast Cloud API (الحالية: {current?.keys?.groq?.length || 0})
            </label>
            {renderKeyBadges(current?.keys?.groq)}
            <textarea
              rows={2}
              dir={groqInput ? 'ltr' : 'rtl'}
              value={groqInput}
              onChange={(e) => setGroqInput(e.target.value)}
              placeholder="ألصق مفاتيح Groq الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* Cloudflare Workers AI */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              حسابات Cloudflare Workers AI (الحالية: {cloudflareList.length})
            </label>
            {renderKeyBadges(cloudflareList)}
            <textarea
              rows={2}
              dir={cloudflareInput ? 'ltr' : 'rtl'}
              value={cloudflareInput}
              onChange={(e) => setCloudflareInput(e.target.value)}
              placeholder="ألصق الحسابات بصيغة ACCOUNT_ID:API_TOKEN (حساب في كل سطر)..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* Cohere Semantic & Rerank */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Cohere Embed & Rerank v3.5 (الحالية: {cohereList.length})
            </label>
            {renderKeyBadges(cohereList)}
            <textarea
              rows={2}
              dir={cohereInput ? 'ltr' : 'rtl'}
              value={cohereInput}
              onChange={(e) => setCohereInput(e.target.value)}
              placeholder="ألصق مفاتيح Cohere الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* OpenRouter */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح OpenRouter Free Backup API (الحالية: {current?.keys?.openRouter?.length || 0})
            </label>
            {renderKeyBadges(current?.keys?.openRouter)}
            <textarea
              rows={2}
              dir={openRouterInput ? 'ltr' : 'rtl'}
              value={openRouterInput}
              onChange={(e) => setOpenRouterInput(e.target.value)}
              placeholder="ألصق مفاتيح OpenRouter الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* Z.ai GLM */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Z.ai GLM API (الحالية: {zaiList.length})
            </label>
            {renderKeyBadges(zaiList)}
            <textarea
              rows={2}
              dir={zaiInput ? 'ltr' : 'rtl'}
              value={zaiInput}
              onChange={(e) => setZaiInput(e.target.value)}
              placeholder="ألصق مفاتيح Z.ai الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* Ollama Model */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">النموذج المحلي في Ollama (RTX 2060)</label>
            <input
              type="text"
              dir="ltr"
              value={ollamaModel}
              onChange={(e) => setOllamaModel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {errorBanner && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorBanner}</span>
            </div>
          )}

          {savedBanner && (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>تم حفظ الإعدادات في .env وتحديث جميع المفاتيح في الذاكرة فوراً!</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 transition"
            >
              إغلاق
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold flex items-center gap-2 transition"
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

import React, { useState, useMemo, useEffect, useRef } from 'react';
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
  Loader2,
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
  const [isSubmittingRename, setIsSubmittingRename] = useState(false);

  const menuContainerRef = useRef(null);

  useEffect(() => {
    if (!menuOpenId) return;

    const handleOutside = (e) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target)) {
        setMenuOpenId(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setMenuOpenId(null);
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpenId]);

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const q = searchQuery.toLowerCase();
    return conversations.filter(
      (c) =>
        (c.title || '').toLowerCase().includes(q) ||
        (c.sessionId || '').toLowerCase().includes(q) ||
        (c.snippet || '').toLowerCase().includes(q)
    );
  }, [conversations, searchQuery]);

  const { pinnedList, recentList } = useMemo(() => {
    const pinned = [];
    const recent = [];
    for (const c of filtered) {
      if (c.isPinned) pinned.push(c);
      else recent.push(c);
    }
    return { pinnedList: pinned, recentList: recent };
  }, [filtered]);

  if (!isOpen) return null;

  const ollamaOnline = health?.router?.tier1_local?.online ?? false;
  const geminiKeys = health?.router?.tier2_heavyCloud?.totalKeys || 0;
  const groqKeys = health?.router?.tier3a_fastCloud?.totalKeys || 0;
  const openRouterKeys = health?.router?.tier3b_backupCloud?.totalKeys || 0;
  const zaiKeys = health?.router?.tier3c_zaiCloud?.totalKeys || 0;
  const cloudflareAccs = health?.router?.tier3d_cloudflareCloud?.totalKeys || 0;
  const cohereKeys = health?.router?.tier4_semanticMemory?.totalKeys || 0;
  const vectorChunks = health?.vectorStore?.totalChunks || 0;

  const startRename = (conv) => {
    setMenuOpenId(null);
    setEditingId(conv.sessionId);
    setEditTitleValue(conv.title || '');
  };

  const commitRename = async (sessionId) => {
    if (!editTitleValue.trim() || isSubmittingRename) {
      if (!editTitleValue.trim()) setEditingId(null);
      return;
    }
    setIsSubmittingRename(true);
    try {
      await onRenameSession(sessionId, editTitleValue.trim());
      setEditingId(null);
    } finally {
      setIsSubmittingRename(false);
    }
  };

  const renderSessionItem = (conv) => {
    const isActive = conv.sessionId === activeSessionId;
    const isEditing = editingId === conv.sessionId;
    const isMenuOpen = menuOpenId === conv.sessionId;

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
              disabled={isSubmittingRename}
              value={editTitleValue}
              onChange={(e) => setEditTitleValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename(conv.sessionId);
                if (e.key === 'Escape') setEditingId(null);
              }}
              className="flex-1 bg-obsidian-950 border border-blue-500 rounded px-2 py-1 text-slate-100 focus:outline-none disabled:opacity-50"
            />
            <button
              type="button"
              disabled={isSubmittingRename}
              onClick={() => commitRename(conv.sessionId)}
              className="p-1 text-emerald-400 hover:bg-obsidian-800 rounded disabled:opacity-40"
              title="حفظ"
            >
              {isSubmittingRename ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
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

            <div className="relative" ref={isMenuOpen ? menuContainerRef : null}>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setMenuOpenId(isMenuOpen ? null : conv.sessionId);
                }}
                className="p-1 rounded-lg opacity-60 group-hover:opacity-100 hover:bg-obsidian-800 text-slate-300 transition"
                title="خيارات السجل"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>

              {isMenuOpen && (
                <div className="absolute left-0 top-7 z-40 w-44 rounded-xl bg-obsidian-900 border border-obsidian-700 shadow-2xl py-1 text-xs space-y-0.5">
                  <button
                    type="button"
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
                    type="button"
                    onClick={() => startRename(conv)}
                    className="w-full px-3 py-1.5 text-right hover:bg-obsidian-800 flex items-center gap-2 text-slate-200"
                  >
                    <Pencil className="w-3.5 h-3.5 text-blue-400" />
                    <span>إعادة تسمية</span>
                  </button>

                  <button
                    type="button"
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
                    type="button"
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
                    type="button"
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
    <aside className="w-72 max-w-[300px] bg-obsidian-900 border-l border-obsidian-700/70 flex flex-col h-screen shrink-0">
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
          type="button"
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
          type="button"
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
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute left-2.5 top-2 text-slate-400 hover:text-white"
              title="مسح البحث"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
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
          type="button"
          onClick={() => onOpenSystemDrawer('indexer')}
          className="flex flex-col items-center justify-center p-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
        >
          <FolderSearch className="w-4 h-4 text-cyan-400" />
          <span>الفهرسة</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenSystemDrawer('memory')}
          className="flex flex-col items-center justify-center p-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
        >
          <Database className="w-4 h-4 text-emerald-400" />
          <span>الذاكرة</span>
        </button>
        <button
          type="button"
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

      {/* بطاقة حالة الطبقات الهجينة + زر الإعدادات ومفاتيح API */}
      <div className="p-3 m-3 rounded-xl bg-obsidian-950 border border-obsidian-700/70 space-y-2 text-xs">
        <div className="font-semibold text-slate-300 flex items-center justify-between">
          <span>حالة البنية الهجينة</span>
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
            <Cloud className="w-3.5 h-3.5 text-blue-400" /> Cloud Pool
          </span>
          <span className="text-slate-200 font-mono text-[11px]" dir="ltr">
            {geminiKeys}G·{groqKeys}Q·{cloudflareAccs}CF·{openRouterKeys}R·{cohereKeys}CH
            {zaiKeys > 0 ? `·${zaiKeys}Z` : ''}
          </span>
        </div>

        <button
          type="button"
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


export async function exportConversationFile(
  sessionId,
  format = 'gemini_zip',
  includeSteps = true,
  scope = 'single'
) {
  const params = new URLSearchParams({
    format,
    includeSteps: String(includeSteps),
    scope,
  });
  const res = await fetch(
    `${API_BASE}/api/agent/conversations/${encodeURIComponent(sessionId)}/export?${params}`
  );

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'فشل تصدير المحادثة');
  }

  if (format === 'pdf' || format === 'gemini_zip') {
    const blob = await res.blob();
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    const fallbackExt = format === 'pdf' ? 'pdf' : 'zip';
    const filename = match ? decodeURIComponent(match[1]) : `${sessionId}.${fallbackExt}`;
    return { success: true, isBinary: true, blob, filename };
  }

  return res.json();
}

export async function importConversationFromFile(filename, content) {
  const res = await fetch(`${API_BASE}/api/agent/conversations/import-file`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, content }),
  });
  return res.json();
}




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

## `workspace\authMiddleware.js`

```javascript
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

// مسار ملف سجلات الطلبات
const LOG_FILE = path.join(__dirname, 'access_logs.json');

// ذاكرة مؤقتة لـ Rate Limiting (في بيئة الإنتاج يفضل استخدام Redis)
const rateLimitStore = new Map();

// 1. دالة تسجيل الأحداث في ملف JSON
function logEvent(eventData) {
  let logs = [];
  try {
    if (fs.existsSync(LOG_FILE)) {
      const fileData = fs.readFileSync(LOG_FILE, 'utf8');
      logs = JSON.parse(fileData || '[]');
    }
  } catch (err) {
    console.error('خطأ في قراءة ملف السجلات:', err.message);
  }

  logs.push({
    timestamp: new Date().toISOString(),
    ...eventData
  });

  try {
    fs.writeFileSync(LOG_FILE, JSON.stringify(logs, null, 2), 'utf8');
  } catch (err) {
    console.error('خطأ في كتابة ملف السجلات:', err.message);
  }
}

// 2. Middleware للتحقق من JWT و Rate Limiting
function authenticateAndRateLimit(options = {}) {
  const {
    windowMs = 15 * 60 * 1000, // النافذة الزمنية (15 دقيقة)
    maxRequests = 100,         // الحد الأقصى للطلبات لكل مستخدم
    jwtSecret = process.env.JWT_SECRET || 'your_fallback_secret_key'
  } = options;

  return (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

    if (!token) {
      logEvent({ status: 401, error: 'Unauthorized', ip: req.ip, path: req.originalUrl });
      return res.status(401).json({ error: 'لم يتم توفير رمز التوثيق (Token)' });
    }

    // التحقق من صحة JWT
    jwt.verify(token, jwtSecret, (err, decoded) => {
      if (err) {
        logEvent({ status: 403, error: 'Invalid Token', ip: req.ip, path: req.originalUrl });
        return res.status(403).json({ error: 'رمز التوثيق غير صالح أو منتهي الصلاحية' });
      }

      req.user = decoded;
      const userId = decoded.id || decoded.sub || req.ip;
      const currentTime = Date.now();

      // تطبيق نظام Rate Limiting المخصص لكل مستخدم
      let userData = rateLimitStore.get(userId);
      if (!userData || currentTime > userData.resetTime) {
        userData = {
          count: 0,
          resetTime: currentTime + windowMs
        };
      }

      userData.count += 1;
      rateLimitStore.set(userId, userData);

      // إضافة العناوين الهيدر الخاصة بالـ Rate Limit
      res.setHeader('X-RateLimit-Limit', maxRequests);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - userData.count));
      res.setHeader('X-RateLimit-Reset', Math.ceil(userData.resetTime / 1000));

      if (userData.count > maxRequests) {
        logEvent({
          status: 429,
          error: 'Rate Limit Exceeded',
          userId,
          ip: req.ip,
          path: req.originalUrl
        });
        return res.status(429).json({
          error: 'تجاوزت الحد المسموح من الطلبات، يرجى المحاولة لاحقاً'
        });
      }

      // تسجيل طلب ناجح
      logEvent({
        status: 200,
        userId,
        ip: req.ip,
        method: req.method,
        path: req.originalUrl
      });

      next();
    });
  };
}

module.exports = authenticateAndRateLimit;

```

---

## `workspace\dashboard.html`

```html
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>لوحة مراقبة XERIF-AI | 2026</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@300;400;500;700&display=swap" rel="stylesheet">
    <style>
        body {
            font-family: 'Tajawal', sans-serif;
            background-color: #0f172a;
            color: #f1f5f9;
        }
        .glass-card {
            background: rgba(30, 41, 59, 0.7);
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 1rem;
        }
        .status-pulse {
            animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: .5; }
        }
    </style>
</head>
<body class="p-4 md:p-8">
    <div class="max-w-7xl mx-auto">
        <!-- Header -->
        <header class="flex justify-between items-center mb-8">
            <div>
                <h1 class="text-3xl font-bold text-blue-400">لوحة مراقبة النظام</h1>
                <p class="text-slate-400 mt-1">XERIF-AI AGENT - حالة الذاكرة والمهام</p>
            </div>
            <div class="flex items-center gap-3 bg-slate-800 px-4 py-2 rounded-full border border-slate-700">
                <span class="relative flex h-3 w-3">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span class="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                </span>
                <span class="text-sm font-medium">متصل بالوكيل</span>
            </div>
        </header>

        <!-- Stats Grid -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div class="glass-card p-6">
                <h3 class="text-slate-400 text-sm mb-2">استهلاك الذاكرة الحالي</h3>
                <div class="flex items-end gap-2">
                    <span id="mem-percent" class="text-4xl font-bold text-white">0%</span>
                    <span class="text-blue-400 mb-1">نشط</span>
                </div>
                <div class="w-full bg-slate-700 h-2 rounded-full mt-4 overflow-hidden">
                    <div id="mem-bar" class="bg-blue-500 h-full transition-all duration-500" style="width: 0%"></div>
                </div>
            </div>

            <div class="glass-card p-6">
                <h3 class="text-slate-400 text-sm mb-2">المهام المجدولة</h3>
                <div class="flex items-end gap-2">
                    <span class="text-4xl font-bold text-white">0</span>
                    <span class="text-amber-400 mb-1">مهمة نشطة</span>
                </div>
                <p class="text-xs text-slate-500 mt-4 italic">لا توجد مهام قيد التشغيل حالياً</p>
            </div>

            <div class="glass-card p-6">
                <h3 class="text-slate-400 text-sm mb-2">وقت التشغيل (Uptime)</h3>
                <div class="flex items-end gap-2">
                    <span id="uptime" class="text-4xl font-bold text-white">00:00:00</span>
                </div>
                <p class="text-xs text-slate-500 mt-4">نظام XERIF مستقر</p>
            </div>
        </div>

        <!-- Charts Section -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="glass-card p-6">
                <h3 class="text-lg font-semibold mb-4">مخطط استهلاك الذاكرة الحي</h3>
                <canvas id="memoryChart" height="200"></canvas>
            </div>
            
            <div class="glass-card p-6">
                <h3 class="text-lg font-semibold mb-4">سجل المهام الأخيرة</h3>
                <div class="overflow-hidden">
                    <table class="w-full text-right">
                        <thead>
                            <tr class="text-slate-400 border-b border-slate-700">
                                <th class="pb-3 font-medium">المهمة</th>
                                <th class="pb-3 font-medium">الحالة</th>
                                <th class="pb-3 font-medium">التوقيت</th>
                            </tr>
                        </thead>
                        <tbody class="text-sm">
                            <tr class="border-b border-slate-800/50">
                                <td class="py-4 text-slate-300">فحص الذاكرة الدوري</td>
                                <td class="py-4"><span class="bg-green-500/10 text-green-400 px-2 py-1 rounded text-xs">ناجح</span></td>
                                <td class="py-4 text-slate-500">منذ دقيقتين</td>
                            </tr>
                            <tr>
                                <td class="py-4 text-slate-300">تحديث قاعدة البيانات</td>
                                <td class="py-4"><span class="bg-blue-500/10 text-blue-400 px-2 py-1 rounded text-xs">مكتمل</span></td>
                                <td class="py-4 text-slate-500">منذ ساعة</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>

    <script>
        // Memory Chart Setup
        const ctx = document.getElementById('memoryChart').getContext('2d');
        const memoryData = {
            labels: Array(20).fill(''),
            datasets: [{
                label: 'استهلاك الذاكرة (MB)',
                data: Array(20).fill(0),
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointRadius: 0
            }]
        };

        const chart = new Chart(ctx, {
            type: 'line',
            data: memoryData,
            options: {
                responsive: true,
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: true, grid: { color: '#1e293b' }, ticks: { color: '#64748b' } },
                    x: { grid: { display: false }, ticks: { display: false } }
                }
            }
        });

        // Simulation Logic
        let startTime = Date.now();
        
        function updateStats() {
            // Simulate Memory
            const memUsage = Math.floor(Math.random() * (65 - 40 + 1)) + 40;
            document.getElementById('mem-percent').innerText = memUsage + '%';
            document.getElementById('mem-bar').style.width = memUsage + '%';

            // Update Chart
            memoryData.datasets[0].data.shift();
            memoryData.datasets[0].data.push(memUsage * 10); // Scale for visual
            chart.update('none');

            // Update Uptime
            const diff = Math.floor((Date.now() - startTime) / 1000);
            const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
            const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
            const secs = String(diff % 60).padStart(2, '0');
            document.getElementById('uptime').innerText = `${hrs}:${mins}:${secs}`;
        }

        setInterval(updateStats, 2000);
        updateStats();
    </script>
</body>
</html>
```

---

## `workspace\distributedSeatReservation.js`

```javascript
/**
 * Distributed Seat Reservation System
 * Prevents race conditions when booking the last airline seat
 * Uses Redis atomic operations + distributed locking
 */

const redis = require('redis');
const { v4: uuidv4 } = require('uuid');

class DistributedSeatReservation {
  constructor(redisUrl = 'redis://localhost:6379') {
    this.client = redis.createClient({ url: redisUrl });
    this.client.on('error', (err) => console.error('Redis Client Error', err));
    this.isConnected = false;
    
    // Lua script for atomic seat reservation
    this.reserveSeatScript = `\n      local flightKey = KEYS[1]\n      local lockKey = KEYS[2]\n      local lockValue = ARGV[1]\n      local lockTTL = tonumber(ARGV[2])\n      local seatCountKey = flightKey .. ':seats'\n      local bookedKey = flightKey .. ':booked'\n      
      -- Try to acquire distributed lock\n      local lockAcquired = redis.call('SET', lockKey, lockValue, 'NX', 'EX', lockTTL)\n      if not lockAcquired then\n        return {0, 'LOCK_FAILED', 'Could not acquire lock'}\n      end\n      
      -- Atomic check and decrement\n      local available = tonumber(redis.call('GET', seatCountKey) or '0')\n      if available <= 0 then\n        redis.call('DEL', lockKey)\n        return {0, 'NO_SEATS', 'No seats available'}\n      end\n      
      -- Reserve the seat\n      local newCount = redis.call('DECR', seatCountKey)\n      local bookingId = redis.call('INCR', flightKey .. ':booking_counter')\n      local bookingRef = 'BK' .. bookingId\n      
      -- Record booking details\n      local bookingData = cjson.encode({\n        bookingRef = bookingRef,\n        flightId = string.match(flightKey, 'flight:(.+)'),\n        timestamp = ARGV[3],\n        seatNumber = newCount + 1\n      })\n      redis.call('HSET', bookedKey, bookingRef, bookingData)\n      redis.call('SADD', flightKey .. ':bookings', bookingRef)\n      
      -- Release lock\n      redis.call('DEL', lockKey)\n      
      return {1, 'SUCCESS', bookingRef, newCount}\n    `;
    
    // Lua script for atomic seat release (cancellation)
    this.releaseSeatScript = `\n      local flightKey = KEYS[1]\n      local lockKey = KEYS[2]\n      local lockValue = ARGV[1]\n      local lockTTL = tonumber(ARGV[2])\n      local bookingRef = ARGV[3]\n      local seatCountKey = flightKey .. ':seats'\n      local bookedKey = flightKey .. ':booked'\n      
      local lockAcquired = redis.call('SET', lockKey, lockValue, 'NX', 'EX', lockTTL)\n      if not lockAcquired then\n        return {0, 'LOCK_FAILED'}\n      end\n      
      local bookingData = redis.call('HGET', bookedKey, bookingRef)\n      if not bookingData then\n        redis.call('DEL', lockKey)\n        return {0, 'BOOKING_NOT_FOUND'}\n      end\n      
      redis.call('INCR', seatCountKey)\n      redis.call('HDEL', bookedKey, bookingRef)\n      redis.call('SREM', flightKey .. ':bookings', bookingRef)\n      redis.call('DEL', lockKey)\n      
      return {1, 'SUCCESS'}\n    `;
  }

  async connect() {
    if (!this.isConnected) {
      await this.client.connect();
      this.isConnected = true;
      
      // Register Lua scripts
      this.reserveSeatSha = await this.client.scriptLoad(this.reserveSeatScript);
      this.releaseSeatSha = await this.client.scriptLoad(this.releaseSeatScript);
    }
  }

  async disconnect() {
    if (this.isConnected) {
      await this.client.quit();
      this.isConnected = false;
    }
  }

  /**
   * Initialize flight with seat count
   * @param {string} flightId - Unique flight identifier
   * @param {number} totalSeats - Total available seats
   */
  async initializeFlight(flightId, totalSeats) {
    const flightKey = `flight:${flightId}`;
    const seatCountKey = `${flightKey}:seats`;
    
    // Use SETNX to only initialize if not exists
    const initialized = await this.client.setNX(seatCountKey, totalSeats.toString());
    if (initialized) {
      await this.client.expire(seatCountKey, 86400 * 30); // 30 days TTL
      console.log(`Flight ${flightId} initialized with ${totalSeats} seats`);
    }
    return initialized;
  }

  /**
   * Reserve a seat atomically with distributed lock
   * @param {string} flightId - Flight identifier
   * @param {Object} passengerData - Passenger information
   * @param {Object} options - Reservation options
   * @returns {Object} Reservation result
   */
  async reserveSeat(flightId, passengerData, options = {}) {
    await this.connect();
    
    const flightKey = `flight:${flightId}`;
    const lockKey = `${flightKey}:lock`;
    const lockValue = uuidv4();
    const lockTTL = options.lockTTL || 10; // 10 seconds default
    const timestamp = new Date().toISOString();
    
    const maxRetries = options.maxRetries || 3;
    const retryDelay = options.retryDelay || 50; // ms
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const result = await this.client.evalSha(
          this.reserveSeatSha,
          {
            keys: [flightKey, lockKey],
            arguments: [lockValue, lockTTL.toString(), timestamp]
          }
        );
        
        const [success, status, ...data] = result;
        
        if (success === 1) {
          const [bookingRef, remainingSeats] = data;
          return {
            success: true,
            bookingRef,
            remainingSeats: parseInt(remainingSeats),
            flightId,
            passengerData,
            timestamp,
            status: 'CONFIRMED'
          };
        }
        
        if (status === 'NO_SEATS') {
          return {
            success: false,
            error: 'NO_SEATS_AVAILABLE',
            message: 'No seats available on this flight',
            flightId
          };
        }
        
        // Lock failed, retry after delay
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, retryDelay * attempt));
          continue;
        }
        
        return {
          success: false,
          error: 'LOCK_CONTENTION',
          message: 'High contention, please try again',
          flightId
        };
        
      } catch (error) {
        // Script might have been flushed, reload and retry
        if (error.message.includes('NOSCRIPT')) {
          this.reserveSeatSha = await this.client.scriptLoad(this.reserveSeatScript);
          if (attempt < maxRetries) continue;
        }
        
        if (attempt === maxRetries) {
          throw error;
        }
        await new Promise(resolve => setTimeout(resolve, retryDelay * attempt));
      }
    }
  }

  /**
   * Cancel a reservation atomically
   * @param {string} flightId - Flight identifier
   * @param {string} bookingRef - Booking reference to cancel
   * @returns {Object} Cancellation result
   */
  async cancelReservation(flightId, bookingRef) {
    await this.connect();
    
    const flightKey = `flight:${flightId}`;
    const lockKey = `${flightKey}:lock`;
    const lockValue = uuidv4();
    const lockTTL = 10;
    
    const result = await this.client.evalSha(
      this.releaseSeatSha,
      {
        keys: [flightKey, lockKey],
        arguments: [lockValue, lockTTL.toString(), bookingRef]
      }
    );
    
    const [success, status] = result;
    
    if (success === 1) {
      return { success: true, message: 'Reservation cancelled successfully' };
    }
    
    return { success: false, error: status };
  }

  /**
   * Get current seat availability
   * @param {string} flightId - Flight identifier
   * @returns {Object} Availability info
   */
  async getAvailability(flightId) {
    await this.connect();
    
    const flightKey = `flight:${flightId}`;
    const seatCountKey = `${flightKey}:seats`;
    const bookedKey = `${flightKey}:booked`;
    
    const [available, bookings] = await Promise.all([
      this.client.get(seatCountKey),
      this.client.hGetAll(bookedKey)
    ]);
    
    return {
      flightId,
      availableSeats: parseInt(available) || 0,
      totalBookings: Object.keys(bookings).length,
      bookings: Object.entries(bookings).map(([ref, data]) => ({
        bookingRef: ref,
        ...JSON.parse(data)
      }))
    };
  }

  /**
   * Health check
   */
  async healthCheck() {
    try {
      await this.connect();
      await this.client.ping();
      return { status: 'healthy', redis: 'connected' };
    } catch (error) {
      return { status: 'unhealthy', error: error.message };
    }
  }
}

// Express.js Middleware for seat reservation
const createSeatReservationMiddleware = (reservationService) => {
  return async (req, res, next) => {
    // Attach reservation service to request
    req.seatReservation = reservationService;
    next();
  };
};

// Express.js Route Handlers
const createSeatReservationRoutes = (reservationService) => {
  const router = require('express').Router();
  
  // Reserve a seat
  router.post('/flights/:flightId/reserve', async (req, res) => {
    try {
      const { flightId } = req.params;
      const { passengerData, options } = req.body;
      
      if (!passengerData || !passengerData.name || !passengerData.email) {
        return res.status(400).json({
          error: 'VALIDATION_ERROR',
          message: 'Passenger data (name, email) is required'
        });
      }
      
      const result = await reservationService.reserveSeat(flightId, passengerData, options);
      
      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = result.error === 'NO_SEATS_AVAILABLE' ? 409 : 503;
        res.status(statusCode).json(result);
      }
    } catch (error) {
      console.error('Reservation error:', error);
      res.status(500).json({ error: 'INTERNAL_ERROR', message: error.message });
    }
  });
  
  // Cancel reservation
  router.delete('/flights/:flightId/reservations/:bookingRef', async (req, res) => {
    try {
      const { flightId, bookingRef } = req.params;
      const result = await reservationService.cancelReservation(flightId, bookingRef);
      
      if (result.success) {
        res.json(result);
      } else {
        res.status(404).json(result);
      }
    } catch (error) {
      res.status(500).json({ error: 'INTERNAL_ERROR', message: error.message });
    }
  });
  
  // Get availability
  router.get('/flights/:flightId/availability', async (req, res) => {
    try {
      const { flightId } = req.params;
      const availability = await reservationService.getAvailability(flightId);
      res.json(availability);
    } catch (error) {
      res.status(500).json({ error: 'INTERNAL_ERROR', message: error.message });
    }
  });
  
  return router;
};

module.exports = {
  DistributedSeatReservation,
  createSeatReservationMiddleware,
  createSeatReservationRoutes
};

// Example usage:
/*
const express = require('express');
const { DistributedSeatReservation, createSeatReservationRoutes } = require('./distributedSeatReservation');

const app = express();
app.use(express.json());

const reservationService = new DistributedSeatReservation('redis://localhost:6379');

// Initialize flights
async function initializeFlights() {
  await reservationService.initializeFlight('EK202', 180);
  await reservationService.initializeFlight('QR832', 250);
}

initializeFlights().then(() => {
  app.use('/api', createSeatReservationRoutes(reservationService));
  
  app.listen(3000, () => {
    console.log('Seat reservation service running on port 3000');
  });
});
*/
```

---

## `workspace\index.html`

```html
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>صفحة هبوط احترافية | 2026</title>
    <style>
        :root {
            --primary-color: #2563eb;
            --secondary-color: #1e40af;
            --text-dark: #1f2937;
            --text-light: #6b7280;
            --bg-light: #f9fafb;
            --white: #ffffff;
            --success: #10b981;
            --border: #e5e7eb;
        }

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
            font-family: system-ui, -apple-system, sans-serif;
        }

        body {
            line-height: 1.6;
            color: var(--text-dark);
            background-color: var(--white);
        }

        .container {
            max-width: 1100px;
            margin: 0 auto;
            padding: 0 20px;
        }

        /* Header & Hero */
        .hero {
            background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
            padding: 100px 20px;
            text-align: center;
        }

        .hero h1 {
            font-size: 3rem;
            margin-bottom: 20px;
            color: var(--secondary-color);
        }

        .hero p {
            font-size: 1.25rem;
            color: var(--text-light);
            max-width: 700px;
            margin: 0 auto 30px;
        }

        .btn {
            display: inline-block;
            padding: 12px 32px;
            background-color: var(--primary-color);
            color: var(--white);
            text-decoration: none;
            border-radius: 8px;
            font-weight: bold;
            transition: background 0.3s ease;
            border: none;
            cursor: pointer;
        }

        .btn:hover {
            background-color: var(--secondary-color);
        }

        /* Features Section */
        .features {
            padding: 80px 20px;
            background: var(--white);
        }

        .section-title {
            text-align: center;
            margin-bottom: 50px;
            font-size: 2rem;
        }

        .features-grid {
            display: flex;
            flex-wrap: wrap;
            gap: 30px;
            justify-content: center;
        }

        .feature-card {
            flex: 1 1 300px;
            max-width: 350px;
            padding: 30px;
            text-align: center;
            border: 1px solid var(--border);
            border-radius: 12px;
            transition: transform 0.3s ease;
        }

        .feature-card:hover {
            transform: translateY(-10px);
            box-shadow: 0 10px 20px rgba(0,0,0,0.05);
        }

        .feature-icon {
            width: 60px;
            height: 60px;
            margin: 0 auto 20px;
            background: #dbeafe;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: var(--primary-color);
        }

        /* FAQ Section */
        .faq {
            padding: 80px 20px;
            background: var(--white);
        }

        .faq-container {
            max-width: 800px;
            margin: 0 auto;
        }

        .faq-item {
            border: 1px solid var(--border);
            border-radius: 8px;
            margin-bottom: 15px;
            overflow: hidden;
        }

        .faq-question {
            padding: 20px;
            background: var(--bg-light);
            cursor: pointer;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-weight: 600;
            transition: background 0.3s;
        }

        .faq-question:hover {
            background: #f3f4f6;
        }

        .faq-answer {
            padding: 0 20px;
            max-height: 0;
            overflow: hidden;
            transition: max-height 0.3s ease-out, padding 0.3s ease;
            background: var(--white);
            color: var(--text-light);
        }

        .faq-item.active .faq-answer {
            max-height: 200px;
            padding: 20px;
        }

        .faq-item.active .faq-question {
            border-bottom: 1px solid var(--border);
            color: var(--primary-color);
        }

        /* Contact Section */
        .contact {
            padding: 80px 20px;
            background: var(--bg-light);
        }

        .contact-form {
            max-width: 600px;
            margin: 0 auto;
            background: var(--white);
            padding: 40px;
            border-radius: 12px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.05);
        }

        .form-group {
            margin-bottom: 20px;
        }

        .form-group label {
            display: block;
            margin-bottom: 8px;
            font-weight: 600;
        }

        .form-group input, .form-group textarea {
            width: 100%;
            padding: 12px;
            border: 1px solid #d1d5db;
            border-radius: 6px;
            font-size: 1rem;
        }

        /* Footer */
        footer {
            padding: 40px 20px;
            text-align: center;
            background: var(--text-dark);
            color: var(--white);
        }

        #toast {
            visibility: hidden;
            min-width: 250px;
            background-color: var(--success);
            color: #fff;
            text-align: center;
            border-radius: 8px;
            padding: 16px;
            position: fixed;
            z-index: 1000;
            bottom: 30px;
            left: 50%;
            transform: translateX(-50%);
        }

        #toast.show {
            visibility: visible;
            animation: fadein 0.5s, fadeout 0.5s 2.5s;
        }

        @keyframes fadein { from {bottom: 0; opacity: 0;} to {bottom: 30px; opacity: 1;} }
        @keyframes fadeout { from {bottom: 30px; opacity: 1;} to {bottom: 0; opacity: 0;} }

        @media (max-width: 768px) {
            .hero h1 { font-size: 2rem; }
            .features-grid { flex-direction: column; align-items: center; }
        }
    </style>
</head>
<body>

    <section class="hero">
        <div class="container">
            <h1>مستقبل أعمالك يبدأ هنا</h1>
            <p>نحن نقدم حلولاً تقنية مبتكرة تبدأ من 5000 د.ج فقط لتساعدك على النمو والتميز في سوق العمل الرقمي لعام 2026.</p>
            <a href="#contact" class="btn">ابدأ الآن</a>
        </div>
    </section>

    <section class="features">
        <div class="container">
            <h2 class="section-title">لماذا تختارنا؟</h2>
            <div class="features-grid">
                <div class="feature-card">
                    <div class="feature-icon">
                        <svg width="32" height="32" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                    </div>
                    <h3>سرعة فائقة</h3>
                    <p>نضمن لك أداءً سريعاً وتجربة مستخدم سلسة على كافة الأجهزة.</p>
                </div>
                <div class="feature-card">
                    <div class="feature-icon">
                        <svg width="32" height="32" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
                    </div>
                    <h3>أمان متكامل</h3>
                    <p>حماية بياناتك هي أولويتنا القصوى باستخدام أحدث تقنيات التشفير.</p>
                </div>
                <div class="feature-card">
                    <div class="feature-icon">
                        <svg width="32" height="32" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    </div>
                    <h3>دعم فني 24/7</h3>
                    <p>فريقنا متواجد دائماً للإجابة على استفساراتكم وحل مشكلاتكم التقنية.</p>
                </div>
            </div>
        </div>
    </section>

    <section class="faq">
        <div class="container">
            <h2 class="section-title">الأسئلة الشائعة</h2>
            <div class="faq-container">
                <div class="faq-item">
                    <div class="faq-question">
                        <span>ما هي تكلفة الخدمات؟</span>
                        <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 9l-7 7-7-7"></path></svg>
                    </div>
                    <div class="faq-answer">
                        تبدأ باقاتنا من 5000 د.ج وتختلف حسب متطلبات مشروعك الخاص.
                    </div>
                </div>
                <div class="faq-item">
                    <div class="faq-question">
                        <span>هل تقدمون الدعم بعد التسليم؟</span>
                        <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 9l-7 7-7-7"></path></svg>
                    </div>
                    <div class="faq-answer">
                        نعم، نوفر فترة دعم فني مجانية لضمان استقرار مشروعك وعمله بكفاءة.
                    </div>
                </div>
                <div class="faq-item">
                    <div class="faq-question">
                        <span>كيف يمكنني الدفع؟</span>
                        <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 9l-7 7-7-7"></path></svg>
                    </div>
                    <div class="faq-answer">
                        نقبل الدفع عبر بريدي موب (BaridiMob) أو التحويل البنكي المباشر بالدينار الجزائري.
                    </div>
                </div>
            </div>
        </div>
    </section>

    <section class="contact" id="contact">
        <div class="container">
            <h2 class="section-title">تواصل معنا</h2>
            <div class="contact-form">
                <form id="mainForm">
                    <div class="form-group">
                        <label for="name">الاسم الكامل</label>
                        <input type="text" id="name" required placeholder="أدخل اسمك هنا">
                    </div>
                    <div class="form-group">
                        <label for="email">البريد الإلكتروني</label>
                        <input type="email" id="email" required placeholder="example@domain.com">
                    </div>
                    <div class="form-group">
                        <label for="message">رسالتك</label>
                        <textarea id="message" rows="5" required placeholder="كيف يمكننا مساعدتك؟"></textarea>
                    </div>
                    <button type="submit" class="btn" style="width: 100%;">إرسال الرسالة</button>
                </form>
            </div>
        </div>
    </section>

    <footer>
        <p>جميع الحقوق محفوظة &copy; 2026 | تم التطوير بواسطة XERIF-AI</p>
    </footer>

    <div id="toast">تم إرسال رسالتك بنجاح!</div>

    <script>
        // FAQ Accordion Toggle
        document.querySelectorAll('.faq-question').forEach(item => {
            item.addEventListener('click', () => {
                const parent = item.parentElement;
                parent.classList.toggle('active');
            });
        });

        // Form Validation & Toast
        const form = document.getElementById('mainForm');
        const toast = document.getElementById('toast');

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;
            
            if(name.length < 3) {
                alert('يرجى إدخال اسم صحيح');
                return;
            }

            showToast();
            form.reset();
        });

        function showToast() {
            toast.className = "show";
            setTimeout(() => { toast.className = toast.className.replace("show", ""); }, 3000);
        }
    </script>
</body>
</html>
```

---

## `workspace\landing_page.html`

```html
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>XERIF-AI | حلول الذكاء الاصطناعي المستقبلية</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;700;900&display=swap" rel="stylesheet">
    <style>
        :root {
            --primary: #2563eb;
            --secondary: #7c3aed;
            --dark: #0f172a;
            --light: #f8fafc;
            --accent: #10b981;
            --text-main: #1e293b;
            --text-muted: #64748b;
        }

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
            font-family: 'Cairo', sans-serif;
        }

        body {
            background-color: var(--light);
            color: var(--text-main);
            line-height: 1.6;
            overflow-x: hidden;
        }

        /* Navigation */
        nav {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 1.5rem 10%;
            background: rgba(255, 255, 255, 0.8);
            backdrop-filter: blur(10px);
            position: fixed;
            width: 100%;
            top: 0;
            z-index: 1000;
            border-bottom: 1px solid rgba(0,0,0,0.05);
        }

        .logo {
            font-size: 1.5rem;
            font-weight: 900;
            color: var(--primary);
            text-decoration: none;
        }

        .nav-links {
            display: flex;
            gap: 2rem;
            list-style: none;
        }

        .nav-links a {
            text-decoration: none;
            color: var(--text-main);
            font-weight: 600;
            transition: color 0.3s;
        }

        .nav-links a:hover {
            color: var(--primary);
        }

        .btn-cta {
            background: linear-gradient(135deg, var(--primary), var(--secondary));
            color: white;
            padding: 0.8rem 1.5rem;
            border-radius: 50px;
            text-decoration: none;
            font-weight: 700;
            transition: transform 0.3s, box-shadow 0.3s;
            border: none;
            cursor: pointer;
        }

        .btn-cta:hover {
            transform: translateY(-2px);
            box-shadow: 0 10px 20px rgba(37, 99, 235, 0.2);
        }

        /* Hero Section */
        .hero {
            padding: 10rem 10% 5rem;
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: radial-gradient(circle at top right, rgba(37, 99, 235, 0.05), transparent);
        }

        .hero-content {
            flex: 1;
            max-width: 600px;
        }

        .hero-content h1 {
            font-size: 3.5rem;
            line-height: 1.2;
            margin-bottom: 1.5rem;
            color: var(--dark);
        }

        .hero-content h1 span {
            color: var(--primary);
        }

        .hero-content p {
            font-size: 1.2rem;
            color: var(--text-muted);
            margin-bottom: 2.5rem;
        }

        .hero-image {
            flex: 1;
            display: flex;
            justify-content: center;
            position: relative;
        }

        .hero-image svg {
            width: 100%;
            max-width: 500px;
            filter: drop-shadow(0 20px 40px rgba(0,0,0,0.1));
        }

        /* Features Section */
        .features {
            padding: 5rem 10%;
            background: white;
        }

        .section-title {
            text-align: center;
            margin-bottom: 4rem;
        }

        .section-title h2 {
            font-size: 2.5rem;
            margin-bottom: 1rem;
        }

        .features-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 2rem;
        }

        .feature-card {
            padding: 2.5rem;
            border-radius: 20px;
            background: var(--light);
            transition: transform 0.3s;
            border: 1px solid rgba(0,0,0,0.03);
        }

        .feature-card:hover {
            transform: translateY(-10px);
            background: white;
            box-shadow: 0 20px 40px rgba(0,0,0,0.05);
        }

        .feature-icon {
            width: 60px;
            height: 60px;
            background: rgba(37, 99, 235, 0.1);
            border-radius: 15px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 1.5rem;
            color: var(--primary);
        }

        /* Pricing Section */
        .pricing {
            padding: 5rem 10%;
        }

        .pricing-card {
            max-width: 400px;
            margin: 0 auto;
            background: var(--dark);
            color: white;
            padding: 3rem;
            border-radius: 30px;
            text-align: center;
            position: relative;
            overflow: hidden;
        }

        .pricing-card h3 {
            font-size: 1.5rem;
            margin-bottom: 1rem;
        }

        .price {
            font-size: 3.5rem;
            font-weight: 900;
            margin-bottom: 2rem;
        }

        .price span {
            font-size: 1rem;
            font-weight: 400;
            opacity: 0.7;
        }

        .features-list {
            list-style: none;
            margin-bottom: 2.5rem;
            text-align: right;
        }

        .features-list li {
            margin-bottom: 1rem;
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }

        .features-list li::before {
            content: '✓';
            color: var(--accent);
            font-weight: bold;
        }

        /* Footer */
        footer {
            padding: 3rem 10%;
            background: var(--light);
            text-align: center;
            border-top: 1px solid rgba(0,0,0,0.05);
        }

        @media (max-width: 768px) {
            .hero {
                flex-direction: column;
                text-align: center;
                padding-top: 8rem;
            }
            .hero-content h1 {
                font-size: 2.5rem;
            }
            .nav-links {
                display: none;
            }
            .features-list {
                text-align: center;
            }
            .features-list li {
                justify-content: center;
            }
        }
    </style>
</head>
<body>

    <nav>
        <a href="#" class="logo">XERIF-AI</a>
        <ul class="nav-links">
            <li><a href="#features">المميزات</a></li>
            <li><a href="#pricing">الأسعار</a></li>
            <li><a href="#about">عن الشركة</a></li>
        </ul>
        <button class="btn-cta">ابدأ الآن</button>
    </nav>

    <section class="hero">
        <div class="hero-content">
            <h1>حوّل أعمالك باستخدام <span>الذكاء الاصطناعي</span> المتطور</h1>
            <p>نحن نوفر لك الأدوات الذكية التي تحتاجها لأتمتة عملياتك، زيادة مبيعاتك، وتوفير وقتك الثمين في عام 2026.</p>
            <div style="display: flex; gap: 1rem; justify-content: flex-start;">
                <button class="btn-cta">تجربة مجانية</button>
                <button class="btn-cta" style="background: white; color: var(--primary); border: 2px solid var(--primary);">مشاهدة العرض</button>
            </div>
        </div>
        <div class="hero-image">
            <!-- Abstract AI Illustration SVG -->
            <svg viewBox="0 0 500 500" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" style="stop-color:#2563eb;stop-opacity:1" />
                        <stop offset="100%" style="stop-color:#7c3aed;stop-opacity:1" />
                    </linearGradient>
                </defs>
                <circle cx="250" cy="250" r="200" fill="url(#grad1)" opacity="0.1" />
                <rect x="150" y="150" width="200" height="200" rx="30" fill="url(#grad1)" />
                <circle cx="250" cy="250" r="50" fill="white" opacity="0.2" />
                <path d="M200 250 L300 250 M250 200 L250 300" stroke="white" stroke-width="10" stroke-linecap="round" />
            </svg>
        </div>
    </section>

    <section id="features" class="features">
        <div class="section-title">
            <h2>لماذا تختار XERIF-AI؟</h2>
            <p>حلولنا مصممة لتناسب احتياجات الشركات العصرية</p>
        </div>
        <div class="features-grid">
            <div class="feature-card">
                <div class="feature-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                </div>
                <h3>أمان فائق</h3>
                <p>تشفير كامل لبياناتك وحماية متطورة ضد التهديدات السيبرانية باستخدام خوارزميات 2026.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
                </div>
                <h3>أداء صاروخي</h3>
                <p>سرعة استجابة لا تضاهى بفضل البنية التحتية السحابية الموزعة عالمياً.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>
                </div>
                <h3>سهولة التكامل</h3>
                <p>اربط منصتنا مع أدواتك الحالية بضغطة زر واحدة عبر واجهة برمجة تطبيقات مرنة.</p>
            </div>
        </div>
    </section>

    <section id="pricing" class="pricing">
        <div class="pricing-card">
            <h3>الباقة الاحترافية</h3>
            <div class="price">99$ <span>/ شهرياً</span></div>
            <ul class="features-list">
                <li>وصول كامل لجميع أدوات الذكاء الاصطناعي</li>
                <li>دعم فني على مدار الساعة</li>
                <li>تحديثات أسبوعية مجانية</li>
                <li>سعة تخزين غير محدودة</li>
            </ul>
            <button class="btn-cta" style="width: 100%; background: white; color: var(--dark);">اشترك الآن</button>
        </div>
    </section>

    <footer>
        <p>جميع الحقوق محفوظة &copy; 2026 XERIF-AI AGENT</p>
    </footer>

    <script>
        // Smooth scroll for navigation links
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                document.querySelector(this.getAttribute('href')).scrollIntoView({
                    behavior: 'smooth'
                });
            });
        });

        // Simple scroll animation for cards
        const observerOptions = {
            threshold: 0.1
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }
            });
        }, observerOptions);

        document.querySelectorAll('.feature-card').forEach(card => {
            card.style.opacity = '0';
            card.style.transform = 'translateY(20px)';
            card.style.transition = 'all 0.6s ease-out';
            observer.observe(card);
        });
    </script>
</body>
</html>
```

---

## `workspace\package.json`

```json
{
  "dependencies": {
    "redis": "^6.4.0"
  }
}

```

---

## `workspace\reverseString.js`

```javascript
function reverseString(str) {
  let reversed = '';
  for (let i = str.length - 1; i >= 0; i--) {
    reversed += str[i];
  }
  return reversed;
}

// Example usage:
console.log(reverseString('Hello, World!')); // Output: !dlroW ,olleH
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

## `workspace\schoolScheduler.js`

```javascript
/**
 * schoolScheduler.js
 * خوارزمية توليد جدول الحصص الأسبوعي لثانوية جزائرية
 * تمنع التعارض في أوقات الأساتذة والقاعات والأقسام وتصدر الجدول بصيغة JSON.
 */

const fs = require('fs');
const path = require('path');

// أيام الأسبوع الدراسي في الجزائر (الأحد إلى الخميس)
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];

// الفترات الزمنية اليومية (الفترة الصباحية والمسائية)
const PERIODS = [
  { id: 'P1', name: '08:00 - 09:00', type: 'Morning' },
  { id: 'P2', name: '09:00 - 10:00', type: 'Morning' },
  { id: 'P3', name: '10:00 - 11:00', type: 'Morning' },
  { id: 'P4', name: '11:00 - 12:00', type: 'Morning' },
  { id: 'P5', name: '13:30 - 14:30', type: 'Afternoon' },
  { id: 'P6', name: '14:30 - 15:30', type: 'Afternoon' },
  { id: 'P7', name: '15:30 - 16:30', type: 'Afternoon' }
];

// بيانات الأقسام والمواد والأرقام الساعية في الثانوي الجزائري (مثال: 1 ثانوي علوم)
const classesData = [
  {
    classId: '1AS-S1',
    className: '1 ثانوي جذع مشترك علوم وتكنولوجيا 1',
    subjects: [
      { name: 'Mathematics', hours: 5, teacherId: 'T_MATH_1' },
      { name: 'Physics', hours: 4, teacherId: 'T_PHY_1' },
      { name: 'Natural Sciences', hours: 4, teacherId: 'T_SCI_1' },
      { name: 'Arabic', hours: 4, teacherId: 'T_ARAB_1' },
      { name: 'French', hours: 3, teacherId: 'T_FR_1' },
      { name: 'English', hours: 3, teacherId: 'T_ENG_1' },
      { name: 'History-Geo', hours: 3, teacherId: 'T_HG_1' },
      { name: 'Islamic Studies', hours: 2, teacherId: 'T_ISLAM_1' },
      { name: 'Computer Science', hours: 2, teacherId: 'T_CS_1' },
      { name: 'Sports', hours: 2, teacherId: 'T_SPORT_1' }
    ]
  },
  {
    classId: '1AS-L1',
    className: '1 ثانوي جذع مشترك آداب 1',
    subjects: [
      { name: 'Arabic', hours: 6, teacherId: 'T_ARAB_1' },
      { name: 'French', hours: 4, teacherId: 'T_FR_1' },
      { name: 'English', hours: 4, teacherId: 'T_ENG_1' },
      { name: 'History-Geo', hours: 4, teacherId: 'T_HG_1' },
      { name: 'Mathematics', hours: 2, teacherId: 'T_MATH_1' },
      { name: 'Physics', hours: 2, teacherId: 'T_PHY_1' },
      { name: 'Natural Sciences', hours: 2, teacherId: 'T_SCI_1' },
      { name: 'Islamic Studies', hours: 2, teacherId: 'T_ISLAM_1' },
      { name: 'Philosophy', hours: 2, teacherId: 'T_PHIL_1' },
      { name: 'Sports', hours: 2, teacherId: 'T_SPORT_1' }
    ]
  }
];

class AlgerianSchoolScheduler {
  constructor(classes) {
    this.classes = classes;
    // لتتبع حجز الأساتذة: teacherBusyState[teacherId][day][periodId] = true
    this.teacherBusy = {};
    // لتتبع حجز الأقسام: classBusyState[classId][day][periodId] = true
    this.classBusy = {};
    // لتخزين الجدول النهائي
    this.schedule = [];
  }

  isTeacherAvailable(teacherId, day, periodId) {
    return !(this.teacherBusy[teacherId] && this.teacherBusy[teacherId][day] && this.teacherBusy[teacherId][day][periodId]);
  }

  isClassAvailable(classId, day, periodId) {
    return !(this.classBusy[classId] && this.classBusy[classId][day] && this.classBusy[classId][day][periodId]);
  }

  markBooked(classId, teacherId, day, periodId) {
    if (!this.teacherBusy[teacherId]) this.teacherBusy[teacherId] = {};
    if (!this.teacherBusy[teacherId][day]) this.teacherBusy[teacherId][day] = {};
    this.teacherBusy[teacherId][day][periodId] = true;

    if (!this.classBusy[classId]) this.classBusy[classId] = {};
    if (!this.classBusy[classId][day]) this.classBusy[classId][day] = {};
    this.classBusy[classId][day][periodId] = true;
  }

  generate() {
    this.schedule = [];

    for (const cls of this.classes) {
      for (const subject of cls.subjects) {
        let remainingHours = subject.hours;

        // نحاول توزيع الحصص عبر الأيام والفترات
        for (const day of DAYS) {
          if (remainingHours <= 0) break;

          for (const period of PERIODS) {
            if (remainingHours <= 0) break;

            if (this.isClassAvailable(cls.classId, day, period.id) &&
                this.isTeacherAvailable(subject.teacherId, day, period.id)) {

              this.markBooked(cls.classId, subject.teacherId, day, period.id);

              this.schedule.push({
                classId: cls.classId,
                className: cls.className,
                subject: subject.name,
                teacherId: subject.teacherId,
                day: day,
                periodId: period.id,
                timeSlot: period.name,
                periodType: period.type
              });

              remainingHours--;
            }
          }
        }

        if (remainingHours > 0) {
          console.warn(`[تحذير] لم يتم جدولة ${remainingHours} ساعة لمادة ${subject.name} في قسم ${cls.className} بسبب ضيق الوقت أو تعارض الاساتذة.`);
        }
      }
    }

    return this.schedule;
  }

  exportToJson(filePath) {
    const data = JSON.stringify(this.schedule, null, 2);
    fs.writeFileSync(filePath, data, 'utf-8');
    console.log(` تم تصدير الجدول بنجاح إلى: ${filePath}`);
  }
}

// تشغيل الخوارزمية والتصدير
function runScheduler() {
  console.log(' بدء خوارزمية توليد جدول الحصص للثانوية الجزائرية...');
  const scheduler = new AlgerianSchoolScheduler(classesData);
  const result = scheduler.generate();

  const outputPath = path.join(__dirname, 'timetable_output.json');
  scheduler.exportToJson(outputPath);

  console.log(` إجمالي الحصص المجدولة: ${result.length}`);
  console.log(' عينة من أول 3 حصص مجدولة:');
  console.log(result.slice(0, 3));
}

if (require.main === module) {
  runScheduler();
}

module.exports = { AlgerianSchoolScheduler, classesData };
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

## `workspace\systemMonitor.html`

```html
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>XERIF-AI | مراقب النظام 2026</title>
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;600&display=swap" rel="stylesheet">
    <style>
        :root {
            --bg-color: #0f172a;
            --card-bg: #1e293b;
            --text-primary: #f8fafc;
            --text-secondary: #94a3b8;
            --accent-color: #38bdf8;
            --success: #22c55e;
            --warning: #f59e0b;
            --danger: #ef4444;
        }

        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            font-family: 'IBM Plex Sans Arabic', sans-serif;
        }

        body {
            background-color: var(--bg-color);
            color: var(--text-primary);
            padding: 2rem;
            line-height: 1.6;
        }

        .container {
            max-width: 1200px;
            margin: 0 auto;
        }

        header {
            text-align: center;
            margin-bottom: 3rem;
            border-bottom: 1px solid #334155;
            padding-bottom: 1rem;
        }

        header h1 {
            font-size: 2.5rem;
            color: var(--accent-color);
            margin-bottom: 0.5rem;
        }

        header p {
            color: var(--text-secondary);
        }

        .dashboard-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 1.5rem;
        }

        .tier-card {
            background: var(--card-bg);
            border-radius: 12px;
            padding: 1.5rem;
            border: 1px solid #334155;
            transition: transform 0.3s ease, border-color 0.3s ease;
            position: relative;
            overflow: hidden;
        }

        .tier-card:hover {
            transform: translateY(-5px);
            border-color: var(--accent-color);
        }

        .tier-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 1rem;
        }

        .tier-name {
            font-weight: 600;
            font-size: 1.2rem;
        }

        .status-badge {
            padding: 0.25rem 0.75rem;
            border-radius: 20px;
            font-size: 0.85rem;
            font-weight: 600;
        }

        .status-online { background: rgba(34, 197, 94, 0.2); color: var(--success); }
        .status-offline { background: rgba(239, 68, 68, 0.2); color: var(--danger); }

        .tier-details {
            margin-bottom: 1.5rem;
        }

        .detail-item {
            display: flex;
            justify-content: space-between;
            margin-bottom: 0.5rem;
            font-size: 0.9rem;
        }

        .detail-label { color: var(--text-secondary); }

        .latency-bar-container {
            height: 8px;
            background: #334155;
            border-radius: 4px;
            margin-top: 0.5rem;
            overflow: hidden;
        }

        .latency-bar {
            height: 100%;
            width: 0%;
            background: var(--accent-color);
            transition: width 0.5s ease;
        }

        .actions {
            display: flex;
            gap: 0.5rem;
        }

        button {
            flex: 1;
            padding: 0.6rem;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-weight: 600;
            transition: opacity 0.2s;
            background: var(--accent-color);
            color: var(--bg-color);
        }

        button:hover { opacity: 0.9; }
        button:disabled { background: #475569; cursor: not-allowed; }

        .log-section {
            margin-top: 3rem;
            background: #000;
            padding: 1rem;
            border-radius: 8px;
            font-family: 'Courier New', Courier, monospace;
            font-size: 0.85rem;
            max-height: 200px;
            overflow-y: auto;
            border: 1px solid #334155;
        }

        .log-entry { margin-bottom: 0.25rem; }
        .log-time { color: var(--text-secondary); margin-left: 10px; }
        .log-msg { color: #fff; }

        @keyframes pulse {
            0% { opacity: 1; }
            50% { opacity: 0.5; }
            100% { opacity: 1; }
        }

        .simulating { animation: pulse 1s infinite; }
    </style>
</head>
<body>

<div class="container">
    <header>
        <h1>XERIF-AI AGENT</h1>
        <p>لوحة مراقبة طبقات الذكاء الاصطناعي - نظام التشغيل الذاتي 2026</p>
    </header>

    <div class="dashboard-grid" id="dashboard">
        <!-- Tier: Ollama -->
        <div class="tier-card" id="tier-ollama">
            <div class="tier-header">
                <span class="tier-name">Ollama (Local)</span>
                <span class="status-badge status-online">متصل</span>
            </div>
            <div class="tier-details">
                <div class="detail-item">
                    <span class="detail-label">العتاد:</span>
                    <span>RTX 2060 (6GB VRAM)</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">زمن الاستجابة:</span>
                    <span class="latency-val">0ms</span>
                </div>
                <div class="latency-bar-container">
                    <div class="latency-bar"></div>
                </div>
            </div>
            <div class="actions">
                <button onclick="simulateTest('ollama', 1500, 3500)">اختبار الاستجابة</button>
            </div>
        </div>

        <!-- Tier: Gemini -->
        <div class="tier-card" id="tier-gemini">
            <div class="tier-header">
                <span class="tier-name">Google Gemini</span>
                <span class="status-badge status-online">متصل</span>
            </div>
            <div class="tier-details">
                <div class="detail-item">
                    <span class="detail-label">النوع:</span>
                    <span>Heavy Cloud (Tier 2)</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">زمن الاستجابة:</span>
                    <span class="latency-val">0ms</span>
                </div>
                <div class="latency-bar-container">
                    <div class="latency-bar"></div>
                </div>
            </div>
            <div class="actions">
                <button onclick="simulateTest('gemini', 2000, 5000)">اختبار الاستجابة</button>
            </div>
        </div>

        <!-- Tier: Groq -->
        <div class="tier-card" id="tier-groq">
            <div class="tier-header">
                <span class="tier-name">Groq LPU</span>
                <span class="status-badge status-online">متصل</span>
            </div>
            <div class="tier-details">
                <div class="detail-item">
                    <span class="detail-label">النوع:</span>
                    <span>Fast Inference (Tier 3A)</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">زمن الاستجابة:</span>
                    <span class="latency-val">0ms</span>
                </div>
                <div class="latency-bar-container">
                    <div class="latency-bar"></div>
                </div>
            </div>
            <div class="actions">
                <button onclick="simulateTest('groq', 200, 800)">اختبار الاستجابة</button>
            </div>
        </div>

        <!-- Tier: Cloudflare -->
        <div class="tier-card" id="tier-cloudflare">
            <div class="tier-header">
                <span class="tier-name">Cloudflare Workers AI</span>
                <span class="status-badge status-online">متصل</span>
            </div>
            <div class="tier-details">
                <div class="detail-item">
                    <span class="detail-label">النوع:</span>
                    <span>Edge Computing</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">زمن الاستجابة:</span>
                    <span class="latency-val">0ms</span>
                </div>
                <div class="latency-bar-container">
                    <div class="latency-bar"></div>
                </div>
            </div>
            <div class="actions">
                <button onclick="simulateTest('cloudflare', 500, 1500)">اختبار الاستجابة</button>
            </div>
        </div>

        <!-- Tier: Cohere -->
        <div class="tier-card" id="tier-cohere">
            <div class="tier-header">
                <span class="tier-name">Cohere Rerank/Cmd</span>
                <span class="status-badge status-online">متصل</span>
            </div>
            <div class="tier-details">
                <div class="detail-item">
                    <span class="detail-label">النوع:</span>
                    <span>Specialized NLP</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">زمن الاستجابة:</span>
                    <span class="latency-val">0ms</span>
                </div>
                <div class="latency-bar-container">
                    <div class="latency-bar"></div>
                </div>
            </div>
            <div class="actions">
                <button onclick="simulateTest('cohere', 800, 2000)">اختبار الاستجابة</button>
            </div>
        </div>
    </div>

    <div class="log-section" id="logs">
        <div class="log-entry">
            <span class="log-time">[12:00:00]</span>
            <span class="log-msg">تم تشغيل نظام مراقبة XERIF-AI بنجاح...</span>
        </div>
    </div>
</div>

<script>
    function addLog(message) {
        const logsContainer = document.getElementById('logs');
        const now = new Date();
        const timeStr = now.getHours().toString().padStart(2, '0') + ':' + 
                        now.getMinutes().toString().padStart(2, '0') + ':' + 
                        now.getSeconds().toString().padStart(2, '0');
        
        const entry = document.createElement('div');
        entry.className = 'log-entry';
        entry.innerHTML = `<span class="log-time">[${timeStr}]</span> <span class="log-msg">${message}</span>`;
        logsContainer.prepend(entry);
    }

    async function simulateTest(tierId, minMs, maxMs) {
        const card = document.getElementById(`tier-${tierId}`);
        const btn = card.querySelector('button');
        const latencyText = card.querySelector('.latency-val');
        const bar = card.querySelector('.latency-bar');
        const badge = card.querySelector('.status-badge');

        // Reset & Start
        btn.disabled = true;
        badge.classList.add('simulating');
        latencyText.innerText = 'جاري الاختبار...';
        bar.style.width = '0%';
        addLog(`بدء اختبار زمن الاستجابة لـ ${tierId}...`);

        // Simulate network delay
        const actualLatency = Math.floor(Math.random() * (maxMs - minMs + 1) + minMs);
        
        await new Promise(resolve => setTimeout(resolve, actualLatency));

        // Update UI
        badge.classList.remove('simulating');
        latencyText.innerText = `${actualLatency}ms`;
        
        // Calculate bar width (max 5000ms = 100%)
        const widthPercent = Math.min((actualLatency / 5000) * 100, 100);
        bar.style.width = `${widthPercent}%`;
        
        // Color logic based on latency
        if (actualLatency < 1000) bar.style.background = '#22c55e';
        else if (actualLatency < 2500) bar.style.background = '#f59e0b';
        else bar.style.background = '#ef4444';

        addLog(`اكتمل اختبار ${tierId}: الاستجابة ${actualLatency}ms.`);
        btn.disabled = false;
    }
</script>

</body>
</html>
```

---

