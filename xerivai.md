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
    ├── CommandSandbox.js
    ├── package.json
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
                ├── ToolRegistry.js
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
            ├── keyPool.js
            ├── selfHealingParser.js
    ├── vector_store/
        ├── xerif_vectors.json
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

## `backend\CommandSandbox.js`

```javascript
const { exec } = require('child_process');
const { schedule } = require('node-cron');

function runCommand(command, cwd, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const child = exec(command, { cwd }, (error, stdout, stderr) => {
      if (error) {
        reject(error);
      } else {
        resolve({ stdout, stderr });
      }
    });

    child.on('error', (error) => {
      reject(error);
    });

    child.on('exit', (code) => {
      if (code !== 0) {
        reject(new Error(`Command exited with code ${code}`));
      }
    });

    setTimeout(() => {
      child.kill('SIGTERM');
      reject(new Error('Command execution timed out'));
    }, timeoutMs);
  });
}

module.exports = { runCommand };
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

  app.listen(config.port, async () => {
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
import { v4 as uuidv4 } from 'uuid';
import { modelRouter } from '../router/ModelRouter.js';
import { memoryManager } from '../memory/MemoryManager.js';
import { toolRegistry } from './ToolRegistry.js';
import { AgentPrompts } from './AgentPrompts.js';
import { SelfHealingParser } from '../../utils/selfHealingParser.js';



/**
 * حلقة الوكيل المستقلة لـ XERIF-AI AGENT (Plan -> Tool -> Verify -> Respond)
 */
export class AgentLoop extends EventEmitter {
  constructor() {
    super();
    this.maxIterations = 8;
    this.pendingApprovals = new Map();
  }

  emitStep(runId, eventType, payload) {
    this.emit('agent_event', {
      runId,
      type: eventType,
      timestamp: new Date().toISOString(),
      ...payload,
    });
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

    const listener = (evt) => {
      if (evt.runId === runId && typeof onEvent === 'function') {
        onEvent(evt);
      }
    };
    this.on('agent_event', listener);

    try {
      this.emitStep(runId, 'status', { message: 'جاري استرجاع السياق والذاكرة طويلة المدى...' });

      const conv = await memoryManager.getOrCreateConversation(sessionId);
      const workspacePath = conv.activeWorkspace || process.cwd();
      const augmented = await memoryManager.buildAugmentedContext(sessionId, userMessage);

      await memoryManager.appendMessage(sessionId, {
        role: 'user',
        content: userMessage,
      });

      const systemPrompt = AgentPrompts.buildDecisionPrompt({
        toolsSchema: toolRegistry.getToolsPromptSchema(),
        augmentedContext: augmented.contextBlock,
        workspacePath,
      });

      const scratchpadMessages = [
        ...augmented.recentMessages,
        { role: 'user', content: userMessage },
      ];

      let finalAnswer = '';
      let lastMeta = null;
const executedSignatures = new Set();


      for (let step = 1; step <= this.maxIterations; step++) {
        this.emitStep(runId, 'thinking', {
          step,
          message: `الخطوة ${step}: تحليل الخطة واتخاذ القرار...`,
        });

        const decisionResult = await modelRouter.generate({
          systemPrompt,
          messages: scratchpadMessages,
          taskType,
          modeOverride,
          temperature: 0.25,
          jsonMode: true,
          requiredJsonKeys: ['thought', 'action'],
          allowTextFallback: true,
          images: step === 1 ? images : [],
        });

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
          const missingMsg = `Tool "${toolName}" does not exist. Choose only from registered tools.`;
          scratchpadMessages.push({
            role: 'assistant',
            content: JSON.stringify(decision),
          });
          scratchpadMessages.push({
            role: 'user',
            content: `[SYSTEM ERROR]: ${missingMsg}`,
          });
          continue;
        }
// التحقق المسبق من المعاملات الإلزامية للأداة قبل تنفيذها
        const requiredParams = tool.parameters?.required || [];
        const missingParams = requiredParams.filter(
          (key) => toolArgs[key] === undefined || toolArgs[key] === null || toolArgs[key] === ''
        );

        if (missingParams.length > 0) {
          scratchpadMessages.push({
            role: 'assistant',
            content: JSON.stringify(decision),
          });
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
          scratchpadMessages.push({
            role: 'assistant',
            content: JSON.stringify(decision),
          });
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
        }

        // تقليم مخرجات الأداة الكبيرة حتى لا تتجاوز حدود التوكنات في المزودات السحابية
        const rawToolJson = JSON.stringify(toolOutput);
        const safeToolPayload =
          rawToolJson.length > 10000
            ? rawToolJson.slice(0, 10000) + '... [TRUNCATED FOR CONTEXT SAFETY]'
            : rawToolJson;

        scratchpadMessages.push({
          role: 'assistant',
          content: JSON.stringify(decision),
        });
        scratchpadMessages.push({
          role: 'user',
          content: `[TOOL RESULT for "${toolName}" (${stepStatus})]:\n${safeToolPayload}${verificationNote}`,
        });
      }

      if (!finalAnswer) {
        finalAnswer = 'تم الوصول إلى الحد الأقصى لخطوات التنفيذ الذاتية. إليك ملخص ما تم إنجازه في الخطوات السابقة.';
      }

      const totalDuration = Date.now() - startTime;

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
        meta: { ...lastMeta, durationMs: totalDuration },
      });

      return {
        success: true,
        status: 'completed',
        sessionId,
        response: finalAnswer,
        executionSteps,
        meta: { ...lastMeta, durationMs: totalDuration },
      };
    } catch (error) {
      this.emitStep(runId, 'error', { error: error.message });
      throw error;
    } finally {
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

/**
 * مدير الذاكرة الموحد (Unified Dual-Layer Memory Facade)
 * يدمج الذاكرة المهيكلة (MongoDB) مع الذاكرة الدلالية (Local Vector RAG)
 */
export class MemoryManager {
  constructor() {
    this.fallbackConversations = new Map();
    this.fallbackFacts = new Map();
  }

  async getOrCreateConversation(sessionId, activeWorkspace = process.cwd()) {
    if (isDatabaseConnected()) {
      let conv = await Conversation.findOne({ sessionId });
      if (!conv) {
        conv = await Conversation.create({ sessionId, activeWorkspace, messages: [] });
      }
      return conv;
    }

    if (!this.fallbackConversations.has(sessionId)) {
      this.fallbackConversations.set(sessionId, {
        sessionId,
        title: 'محادثة محلية',
        activeWorkspace,
        messages: [],
        updatedAt: new Date(),
      });
    }
    return this.fallbackConversations.get(sessionId);
  }

  async appendMessage(sessionId, messageObj) {
    if (isDatabaseConnected()) {
      const conv = await this.getOrCreateConversation(sessionId);
      if (conv.messages.length === 0 && messageObj.role === 'user') {
        conv.title = messageObj.content.slice(0, 60);
      }
      conv.messages.push(messageObj);
      await conv.save();
      return conv;
    }

    const conv = await this.getOrCreateConversation(sessionId);
    if (conv.messages.length === 0 && messageObj.role === 'user') {
      conv.title = messageObj.content.slice(0, 60);
    }
    conv.messages.push({ ...messageObj, timestamp: new Date() });
    conv.updatedAt = new Date();
    return conv;
  }

  async getRecentHistory(sessionId, limit = 12) {
    const conv = await this.getOrCreateConversation(sessionId);
    return conv.messages.slice(-limit).map((m) => ({
      role: m.role,
      content: m.content,
    }));
  }

  async listConversations(limit = 20) {
    if (isDatabaseConnected()) {
      return Conversation.find({}, { sessionId: 1, title: 1, activeWorkspace: 1, updatedAt: 1 })
        .sort({ updatedAt: -1 })
        .limit(limit)
        .lean();
    }
    return Array.from(this.fallbackConversations.values())
      .map(({ sessionId, title, activeWorkspace, updatedAt }) => ({
        sessionId,
        title,
        activeWorkspace,
        updatedAt,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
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

  async getTopEpisodicFacts(limit = 10) {
    if (isDatabaseConnected()) {
      return EpisodicMemory.find({}).sort({ importance: -1, updatedAt: -1 }).limit(limit).lean();
    }
    return Array.from(this.fallbackFacts.values())
      .sort((a, b) => b.importance - a.importance)
      .slice(0, limit);
  }

  async semanticSearch(query, topK = 5) {
    try {
      return await localVectorStore.search(query, { topK, minScore: 0.32 });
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

  resolveExecutionChain(taskType, activeMode, hasImages, isHeavyContext = false) {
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
    if (isHeavyContext) {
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

    // الوضع الهجين الذكي (auto): السحابة القوية أولاً لحلقات الوكيل، و Ollama كخط دفاع أخير مضمون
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
    const isHeavyContext = estimatedChars > 18_000;

    const chain = this.resolveExecutionChain(taskType, activeMode, hasImages, isHeavyContext);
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
            // إذا فشل تحليل JSON وكان هناك مزود بديل في السلسلة، ننتقل إليه تلقائياً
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
import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../../../config/env.js';
import { KeyPool } from '../../../utils/keyPool.js';

export class GeminiProvider {
  constructor() {
    this.name = 'Google-Gemini-Cloud';
    this.keyPool = new KeyPool('GEMINI', config.keys.gemini, 65_000);
    // تقديم النماذج المتاحة فعلياً في الخطة المجانية أولاً
    this.defaultCascade = [
      'gemma-4-31b-it',
      'gemini-omni-flash-preview',
      'gemini-omni-1.2-flash',
      'gemini-pro-latest',
      'gemini-2.5-flash',
    ];
    this.discoveredModels = null;
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

  async discoverAvailableModels(apiKey) {
    if (this.discoveredModels && this.discoveredModels.length > 0) {
      return this.discoveredModels;
    }
    try {
      const res = await axios.get(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`,
        { timeout: 10_000 }
      );
      const valid = (res.data?.models || [])
        .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => m.name.replace(/^models\//, ''))
        .filter(
          (name) =>
            (name.includes('gemini') || name.includes('gemma')) &&
            !name.includes('embedding') &&
            !name.includes('tts') &&
            !name.includes('image') &&
            !name.includes('lite') &&
            !name.includes('3.1-pro')
        );

      if (valid.length > 0) {
        this.discoveredModels = valid.slice(0, 6);
        return this.discoveredModels;
      }
    } catch {
      // الاعتماد على القائمة الافتراضية
    }
    return this.defaultCascade;
  }

  async generate({
    messages,
    systemPrompt = '',
    temperature = 0.6,
    maxTokens = 8192,
    jsonMode = false,
    images = [],
    preferredModels = null,
  }) {
    if (!this.isAvailable()) {
      throw new Error('No Gemini API keys configured.');
    }

    const firstKey = this.keyPool.getNextKey();
    const discovered = await this.discoverAvailableModels(firstKey.value);
    const modelsToTry = preferredModels || [...new Set([...this.defaultCascade, ...discovered])];
    let lastError = null;

    for (const modelName of modelsToTry) {
      const keyObj = this.keyPool.getNextKey();
      try {
        const genAI = new GoogleGenerativeAI(keyObj.value);
        const isGemma = modelName.startsWith('gemma');

        const model = genAI.getGenerativeModel({
          model: modelName,
          ...(!isGemma && systemPrompt ? { systemInstruction: systemPrompt } : {}),
          generationConfig: {
            temperature,
            maxOutputTokens: maxTokens,
            ...(jsonMode && !isGemma ? { responseMimeType: 'application/json' } : {}),
          },
        });

        const conversationText = messages
          .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
          .join('\n\n');

        const promptParts = [];
        if (isGemma && systemPrompt) {
          promptParts.push(`System Instructions:\n${systemPrompt}\n\n---\n\n${conversationText}`);
        } else {
          promptParts.push(conversationText);
        }

        for (const img of images) {
          if (img?.base64 && img?.mimeType) {
            promptParts.push({
              inlineData: {
                data: img.base64,
                mimeType: img.mimeType,
              },
            });
          }
        }

        const result = await model.generateContent(promptParts);
        const text = result.response.text();

        if (!text) {
          throw new Error(`Empty response from ${modelName}`);
        }

        return {
          text,
          provider: this.name,
          model: modelName,
          keyUsed: keyObj.id,
          tier: 'TIER_2_CLOUD_HEAVY',
        };
      } catch (err) {
        lastError = err;
        const status = err?.status || err?.response?.status;
        if (status === 429 || String(err.message).includes('429')) {
          this.keyPool.markRateLimited(keyObj.id);
        }
        console.warn(`[XERIF-AI GeminiProvider] ⚠️ تعذر استخدام ${modelName} (${keyObj.id}): ${err.message}`);
      }
    }

    throw new Error(`All Gemini models failed. Last error: ${lastError?.message}`);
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
    this.cachedModels = null;
  }

  isAvailable() {
    return this.keyPool.hasKeys();
  }

  async getAvailableModels(groqClient) {
    if (this.cachedModels && this.cachedModels.length > 0) {
      return this.cachedModels;
    }

    try {
      const list = await groqClient.models.list();
      const validIds = (list.data || [])
        .map((m) => m.id)
        .filter(
          (id) =>
            !id.includes('whisper') &&
            !id.includes('guard') &&
            !id.includes('tts') &&
            !id.includes('orpheus') &&
            !id.includes('safeguard')
        );

      if (validIds.length > 0) {
        const priorityScore = (id) => {
          if (id.includes('70b')) return 100;
          if (id.includes('gpt-oss-120b')) return 95;
          if (id.includes('qwen')) return 90;
          if (id.includes('llama-4')) return 88;
          if (id.includes('deepseek')) return 85;
          if (id.includes('llama')) return 70;
          return 50;
        };

        this.cachedModels = validIds.sort((a, b) => priorityScore(b) - priorityScore(a));
        return this.cachedModels;
      }
    } catch (err) {
      console.warn(`[XERIF-AI GroqProvider] ⚠️ تعذر جلب قائمة نماذج Groq: ${err.message}`);
    }

    return ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
  }

  async generate({
    messages,
    systemPrompt = '',
    temperature = 0.5,
    maxTokens = 4096,
    jsonMode = false,
    preferredModels = null,
  }) {
    if (!this.isAvailable()) {
      throw new Error('No Groq API keys configured.');
    }

    const firstKey = this.keyPool.getNextKey();
    const bootstrapClient = new Groq({ apiKey: firstKey.value });
    const modelsToTry = preferredModels || (await this.getAvailableModels(bootstrapClient));

    const formattedMessages = [];
    if (systemPrompt) {
      formattedMessages.push({ role: 'system', content: systemPrompt });
    }
    formattedMessages.push(...messages);

    let lastError = null;

    for (const modelName of modelsToTry) {
      const keyObj = this.keyPool.getNextKey();
      const groq = new Groq({ apiKey: keyObj.value });

      try {
        const completion = await groq.chat.completions.create({
          model: modelName,
          messages: formattedMessages,
          temperature,
          max_tokens: Math.min(maxTokens, 4096),
          ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        });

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
        // إذا فشل التحقق الصارم للـ JSON على خادم Groq، نعيد المحاولة فوراً بدونه ونترك SelfHealingParser يستخلص أول JSON
        if (jsonMode && String(err.message).includes('json_validate_failed')) {
          try {
            const retryCompletion = await groq.chat.completions.create({
              model: modelName,
              messages: formattedMessages,
              temperature,
              max_tokens: maxTokens,
            });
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
            // الانتقال للموديل التالي
          }
        }

        lastError = err;
        const status = err?.status || err?.response?.status;
        if (status === 429 || String(err.message).includes('429')) {
          this.keyPool.markRateLimited(keyObj.id);
        }
        console.warn(`[XERIF-AI GroqProvider] ⚠️ تعذر استخدام ${modelName} (${keyObj.id}): ${err.message}`);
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
    temperature = 0.3,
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
        ...(jsonMode ? { format: 'json' } : {}),
        options: {
          temperature,
          num_ctx: 16384,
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
    // مهلة 90 ثانية مع إعادة محاولة واحدة لتحمل التحميل الأولي للنموذج في VRAM
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await axios.post(
          `${this.baseUrl}/api/embeddings`,
          {
            model: this.embedModel,
            prompt: text,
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

router.post('/approve', async (req, res) => {
  try {
    const { approvalId, approved } = req.body;
    const result = await agentLoop.resolveApproval({ approvalId, approved: Boolean(approved) });
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.get('/tools', (req, res) => {
  res.json({ success: true, tools: toolRegistry.listTools() });
});

router.get('/conversations', async (req, res) => {
  const list = await memoryManager.listConversations();
  res.json({ success: true, conversations: list });
});

router.get('/conversations/:sessionId', async (req, res) => {
  const conv = await memoryManager.getOrCreateConversation(req.params.sessionId);
  res.json({ success: true, conversation: conv });
});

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



// استيراد رابط محادثة مُشاركة مباشرة إلى جلسة جديدة في XERIF-AI AGENT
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

export default router;
```

---

## `backend\src\services\cronSchedulerService.js`

```javascript
import cron from 'node-cron';
import { v4 as uuidv4 } from 'uuid';
import { isDatabaseConnected } from '../config/db.js';
import { ScheduledTask } from '../core/memory/models/ScheduledTask.js';
import { agentLoop } from '../core/agent/AgentLoop.js';
import { toolRegistry } from '../core/agent/ToolRegistry.js';

export class CronSchedulerService {
  constructor() {
    this.activeJobs = new Map(); // taskId -> cron.ScheduledTask
    this.fallbackTasks = new Map(); // احتياطي في RAM إذا كان MongoDB غير متصل
  }

  async init() {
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

    if (!task.enabled) return;

    if (!cron.validate(task.cronExpression)) {
      console.warn(`[XERIF-AI CronScheduler] ⚠️ تعبير Cron غير صالح للمهمة "${task.name}": ${task.cronExpression}`);
      return;
    }

    const job = cron.schedule(task.cronExpression, async () => {
      await this.executeTaskNow(task.taskId);
    });

    this.activeJobs.set(task.taskId, job);
  }

  async createTask({ name, cronExpression, prompt, autoApproveDestructive = false }) {
    if (!cron.validate(cronExpression)) {
      throw new Error(
        `Invalid cron expression "${cronExpression}". Examples: "*/15 * * * *" (every 15 min), "0 9 * * *" (daily at 9 AM).`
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
    } else {
      this.fallbackTasks.set(taskId, taskData);
    }

    this.scheduleInMemory(taskData);
    return taskData;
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
    } else {
      this.fallbackTasks.delete(taskId);
    }

    return { deleted: true, taskId };
  }

  async executeTaskNow(taskId) {
    let task = null;
    if (isDatabaseConnected()) {
      task = await ScheduledTask.findOne({ taskId });
    } else {
      task = this.fallbackTasks.get(taskId);
    }

    if (!task) {
      throw new Error(`Scheduled task "${taskId}" not found.`);
    }

    console.log(`\n⏰ [XERIF-AI Proactive Execution] بدء تنفيذ المهمة المجدولة: "${task.name}"`);

    try {
      const result = await agentLoop.run({
        sessionId: `scheduled_${task.taskId}`,
        userMessage: `[PROACTIVE SCHEDULED TASK: ${task.name}]\n${task.prompt}`,
        taskType: 'reasoning',
        autoApproveDestructive: task.autoApproveDestructive,
      });

      const preview = (result.response || '').slice(0, 600);

      if (isDatabaseConnected()) {
        task.lastRunAt = new Date();
        task.lastStatus = 'success';
        task.lastOutputPreview = preview;
        task.runCount += 1;
        await task.save();
      } else {
        task.lastRunAt = new Date();
        task.lastStatus = 'success';
        task.lastOutputPreview = preview;
        task.runCount += 1;
      }

      console.log(`✅ [XERIF-AI Proactive Execution] اكتملت المهمة "${task.name}" بنجاح.\n`);
      return { success: true, taskId, output: result.response };
    } catch (err) {
      if (isDatabaseConnected()) {
        task.lastRunAt = new Date();
        task.lastStatus = 'error';
        task.lastOutputPreview = err.message;
        await task.save();
      } else {
        task.lastRunAt = new Date();
        task.lastStatus = 'error';
        task.lastOutputPreview = err.message;
      }
      console.error(`❌ [XERIF-AI Proactive Execution] فشلت المهمة "${task.name}": ${err.message}`);
      return { success: false, taskId, error: err.message };
    }
  }

  registerAgentCronTool() {
    toolRegistry.registerTool({
      name: 'cron_scheduler',
      description:
        'Create, list, trigger immediately, or delete proactive background scheduled tasks for XERIF-AI AGENT using standard 5-field cron expressions.',
      riskLevel: 'elevated',
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['create', 'list', 'run_now', 'delete'],
          },
          name: { type: 'string', description: 'Human-readable name for the scheduled task' },
          cronExpression: {
            type: 'string',
            description: '5-field cron schedule (e.g. "0 8 * * *" for daily at 8:00 AM, "*/30 * * * *" for every 30 mins)',
          },
          prompt: {
            type: 'string',
            description: 'The autonomous instruction the agent should execute when triggered',
          },
          taskId: { type: 'string', description: 'Task ID (required for run_now or delete)' },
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
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { modelRouter } from '../core/router/ModelRouter.js';

const execAsync = promisify(exec);

const BLOCKED_COMMAND_PATTERNS = [
  /format\s+[a-z]:/i,
  /rm\s+-rf\s+\//i,
  /del\s+\/s\s+\/q\s+c:\\/i,
  /rd\s+\/s\s+\/q\s+c:\\/i,
  /shutdown\s+/i,
  /reg\s+delete/i,
];

export const terminalExecutorTool = {
  name: 'terminal_executor',
  description:
    'Execute shell commands (PowerShell, Node.js, Python, npm, git) in a specified working directory. Captures stdout, stderr, exitCode, and automatically diagnoses errors for self-debugging loops.',
  riskLevel: 'destructive', // محمي بنظام الموافقة Human-in-the-Loop إلا إذا فعّلت autoApproveDestructive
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
        description: 'Execution timeout in milliseconds (default 45000)',
      },
    },
    required: ['command'],
  },

  async execute(args, context = {}) {
    const { command, cwd, timeoutMs = 45_000 } = args;
    const workingDir = cwd || context.workspacePath || process.cwd();

    for (const pattern of BLOCKED_COMMAND_PATTERNS) {
      if (pattern.test(command)) {
        throw new Error(`Security Guard: Command "${command}" matches a destructive OS-level pattern and was blocked.`);
      }
    }

    const startTime = Date.now();
    try {
      const { stdout, stderr } = await execAsync(command, {
        cwd: workingDir,
        shell: 'powershell.exe',
        timeout: timeoutMs,
        maxBuffer: 1024 * 1024 * 5, // 5MB
      });

      return {
        success: true,
        exitCode: 0,
        command,
        cwd: workingDir,
        durationMs: Date.now() - startTime,
        stdout: (stdout || '').trim().slice(0, 6000),
        stderr: (stderr || '').trim().slice(0, 2000),
      };
    } catch (err) {
      const stdout = (err.stdout || '').trim().slice(0, 3000);
      const stderr = (err.stderr || err.message || '').trim().slice(0, 4000);
      const exitCode = typeof err.code === 'number' ? err.code : 1;

      // حلقة التشخيص الذاتي التلقائية (Auto-Debug Diagnosis)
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
        autoDebug = { rootCause: 'Command failed with non-zero exit code.', fixStrategy: 'Inspect stderr manually.' };
      }

      return {
        success: false,
        exitCode,
        command,
        cwd: workingDir,
        durationMs: Date.now() - startTime,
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
  Mic,
  ImagePlus,
  Volume2,
  Code2,
  Cpu,
  Cloud,
  Sparkles,
  ShieldCheck,
  Link2,
  X,
  Loader2,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import ExecutionTimeline from '../components/ExecutionTimeline';
import ArtifactsPanel from '../components/ArtifactsPanel';
import VoiceModal from '../components/VoiceModal';
import SystemDrawer from '../components/SystemDrawer';
import {
  API_BASE,
  fetchSystemHealth,
  switchRouterMode,
  fetchConversations,
  fetchConversationById,
  streamAgentChat,
  approveAgentAction,
  synthesizeSpeech,
  importSharedChatUrl,
} from '../lib/api';

function extractCodeBlocksFromText(text) {
  if (!text) return [];
  const blocks = [];
  const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    blocks.push({
      language: match[1] || 'plaintext',
      code: match[2].trim(),
    });
  }
  return blocks;
}

export default function XerifCommandCenter() {
  const [sessionId, setSessionId] = useState('xerif-main-session');
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [routerMode, setRouterMode] = useState('auto');
  const [autoApprove, setAutoApprove] = useState(false);
  const [health, setHealth] = useState(null);

  const [isRunning, setIsRunning] = useState(false);
  const [liveEvents, setLiveEvents] = useState([]);
  const [pendingApproval, setPendingApproval] = useState(null);

  const [attachedImages, setAttachedImages] = useState([]);
  const [artifacts, setArtifacts] = useState([]);
  const [showArtifacts, setShowArtifacts] = useState(false);

  const [voiceOpen, setVoiceOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState(null);

  // حالة نافذة استيراد رابط المحادثة المُشاركة
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [sharedUrlInput, setSharedUrlInput] = useState('');
  const [importingUrl, setImportingUrl] = useState(false);
  const [importError, setImportError] = useState('');

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const refreshHealthAndSessions = async () => {
    try {
      const [h, c] = await Promise.all([fetchSystemHealth(), fetchConversations()]);
      setHealth(h);
      if (h?.router?.activeMode) setRouterMode(h.router.activeMode);
      if (c?.conversations) setConversations(c.conversations);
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
    try {
      const res = await fetchConversationById(id);
      const loadedMsgs = res?.conversation?.messages || [];
      setMessages(loadedMsgs);
      const lastAssistant = [...loadedMsgs].reverse().find((m) => m.role === 'assistant');
      if (lastAssistant) {
        const blocks = extractCodeBlocksFromText(lastAssistant.content);
        if (blocks.length > 0) setArtifacts(blocks);
      }
    } catch {
      setMessages([]);
    }
  };

  const handleNewChat = () => {
    const newId = `session-${Date.now()}`;
    setSessionId(newId);
    setMessages([]);
    setLiveEvents([]);
    setPendingApproval(null);
    setArtifacts([]);
    setShowArtifacts(false);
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

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result);
        const base64 = result.split(',')[1];
        setAttachedImages((prev) => [
          ...prev,
          { name: file.name, mimeType: file.type || 'image/png', base64, previewUrl: result },
        ]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if ((!input.trim() && attachedImages.length === 0) || isRunning) return;

    const userText = input.trim() || 'حلل الصورة المرفقة بدقة.';
    const currentImages = attachedImages.map(({ base64, mimeType }) => ({ base64, mimeType }));

    setMessages((prev) => [...prev, { role: 'user', content: userText }]);
    setInput('');
    setAttachedImages([]);
    setIsRunning(true);
    setLiveEvents([]);
    setPendingApproval(null);

    try {
      await streamAgentChat(
        {
          sessionId,
          message: userText,
          taskType: currentImages.length > 0 ? 'vision' : 'reasoning',
          modeOverride: routerMode,
          autoApproveDestructive: autoApprove,
          images: currentImages,
        },
        (evt) => {
          if (evt.type === 'done') {
            setIsRunning(false);
            setLiveEvents([]);
            setMessages((prev) => [
              ...prev,
              {
                role: 'assistant',
                content: evt.response,
                executionSteps: evt.executionSteps || [],
                meta: evt.meta,
              },
            ]);
            const extracted = extractCodeBlocksFromText(evt.response);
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
        }
      );
    } catch (err) {
      setIsRunning(false);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `⚠️ تعذر الاتصال بالخادم: ${err.message}` },
      ]);
    }
  };

  const handleApprovalDecision = async (approvalId, approved) => {
    setPendingApproval(null);
    setIsRunning(true);
    try {
      const res = await approveAgentAction(approvalId, approved);
      setIsRunning(false);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.response,
          executionSteps: res.executionSteps || [],
          meta: res.meta,
        },
      ]);
      refreshHealthAndSessions();
    } catch (err) {
      setIsRunning(false);
      setMessages((prev) => [...prev, { role: 'assistant', content: `⚠️ خطأ: ${err.message}` }]);
    }
  };

  const handleSpeakMessage = async (text) => {
    const res = await synthesizeSpeech(text);
    if (res?.audioUrl) {
      const audio = new Audio(`${API_BASE}${res.audioUrl}`);
      audio.play();
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-obsidian-950">
      {/* 1. الشريط الجانبي */}
      <Sidebar
        conversations={conversations}
        activeSessionId={sessionId}
        onSelectSession={loadSession}
        onNewChat={handleNewChat}
        onImportSharedChat={() => {
          setImportError('');
          setImportModalOpen(true);
        }}
        health={health}
        onOpenSystemDrawer={(t) => setDrawerTab(t)}
      />

      {/* 2. منطقة العمل الرئيسية */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-5 border-b border-obsidian-700/70 bg-obsidian-900/70 backdrop-blur flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-obsidian-950 p-1 rounded-xl border border-obsidian-700/70">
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

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer bg-obsidian-850 px-3 py-1.5 rounded-xl border border-obsidian-700/60">
              <input
                type="checkbox"
                checked={autoApprove}
                onChange={(e) => setAutoApprove(e.target.checked)}
                className="accent-emerald-500"
              />
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>تنفيذ تلقائي للأوامر</span>
            </label>

            {artifacts.length > 0 && (
              <button
                onClick={() => setShowArtifacts(!showArtifacts)}
                className="px-3 py-1.5 rounded-xl bg-cyan-600/20 text-cyan-300 border border-cyan-500/40 text-xs font-semibold flex items-center gap-1.5 hover:bg-cyan-600/30 transition"
              >
                <Code2 className="w-4 h-4" />
                <span>الأكواد ({artifacts.length})</span>
              </button>
            )}
          </div>
        </header>

        {/* ساحة المحادثة */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {messages.length === 0 && !isRunning && (
            <div className="max-w-2xl mx-auto text-center py-16 space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-xl shadow-blue-600/20">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-white">أهلاً بك في XERIF-AI AGENT</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                وكيلك البرمجي والشخصي المستقل. اطلب كتابة أو تعديل ملفات مشاريعك، تشغيل السكربتات، استيراد محادثات
                Gemini أو ChatGPT، تحليل لقطات الشاشة، أو التحدث صوتياً مباشرة.
              </p>
            </div>
          )}

          {messages.map((msg, index) => (
            <div
              key={index}
              className={`max-w-4xl mx-auto flex flex-col ${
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
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-cyan-400">
                    {msg.role === 'user' ? 'أنت' : 'XERIF-AI AGENT'}
                  </span>

                  {msg.role === 'assistant' && (
                    <div className="flex items-center gap-2">
                      {msg.meta?.model && (
                        <span
                          dir="ltr"
                          className="text-[11px] font-mono px-2 py-0.5 rounded bg-obsidian-950 text-slate-400 border border-obsidian-800"
                        >
                          {msg.meta.model}
                        </span>
                      )}
                      <button
                        onClick={() => handleSpeakMessage(msg.content)}
                        className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400 hover:text-cyan-300 transition"
                        title="استماع للرد صوتياً"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {msg.executionSteps && msg.executionSteps.length > 0 && (
                  <ExecutionTimeline steps={msg.executionSteps} />
                )}

                <div className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</div>
              </div>
            </div>
          ))}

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

        {/* شريط الإدخال السفلي */}
        <div className="p-4 border-t border-obsidian-700/70 bg-obsidian-900/90">
          <form onSubmit={handleSend} className="max-w-4xl mx-auto space-y-2">
            {attachedImages.length > 0 && (
              <div className="flex items-center gap-2 pb-1">
                {attachedImages.map((img, i) => (
                  <div key={i} className="relative group">
                    <img
                      src={img.previewUrl}
                      alt={img.name}
                      className="w-16 h-16 object-cover rounded-lg border border-cyan-500/50"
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
              </div>
            )}

            <div className="flex items-end gap-2 bg-obsidian-950 border border-obsidian-700 focus-within:border-blue-500 rounded-2xl p-2 transition">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                onChange={handleImageSelect}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-cyan-400 transition"
                title="إرفاق لقطة شاشة للتحليل البصري"
              >
                <ImagePlus className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => setVoiceOpen(true)}
                className="p-2.5 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-emerald-400 transition"
                title="بدء محادثة صوتية"
              >
                <Mic className="w-5 h-5" />
              </button>

              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="اكتب أمرك هنا..."
                className="flex-1 bg-transparent border-0 focus:outline-none text-sm text-slate-100 placeholder-slate-500 py-2 px-2 resize-none max-h-36"
              />

              <button
                type="submit"
                disabled={isRunning || (!input.trim() && attachedImages.length === 0)}
                className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white transition shadow-md shadow-blue-600/20"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>
      </main>

      {/* 3. لوحة الأكواد والمعاينة الحية */}
      {showArtifacts && (
        <ArtifactsPanel artifacts={artifacts} onClose={() => setShowArtifacts(false)} />
      )}

      {/* نافذة استيراد رابط محادثة خارجية */}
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
                الصق رابط المشاركة العام وسيقوم المتصفح الخفي باستخراج جميع الرسائل والأكواد وحفظها كجلسة عمل جديدة
                في ذاكرة الوكيل:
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

      {/* نافذة المحادثة الصوتية */}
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

      {/* نافذة الفهرسة والذاكرة والمهام المجدولة */}
      <SystemDrawer
        activeTab={drawerTab}
        onClose={() => setDrawerTab(null)}
        onRefreshHealth={refreshHealthAndSessions}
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
import { Code2, Eye, Copy, Check, Download, X } from 'lucide-react';

export default function ArtifactsPanel({ artifacts = [], onClose }) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [viewMode, setViewMode] = useState('code'); // 'code' | 'preview'
  const [copied, setCopied] = useState(false);

  if (!artifacts || artifacts.length === 0) return null;

  const active = artifacts[Math.min(selectedIdx, artifacts.length - 1)];
  const isHtml = active.language === 'html' || active.code.trim().startsWith('<!DOCTYPE html');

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

  return (
    <section className="w-[460px] xl:w-[540px] bg-obsidian-900 border-r border-obsidian-700/70 flex flex-col h-screen shrink-0">
      {/* رأس اللوحة */}
      <div className="p-3.5 border-b border-obsidian-700/70 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Code2 className="w-5 h-5 text-cyan-400" />
          <span className="font-bold text-sm text-white">استوديو الأكواد والمخرجات الحية</span>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* ألسنة الأكواد المستخرجة */}
      {artifacts.length > 1 && (
        <div className="px-3 py-2 border-b border-obsidian-800 flex items-center gap-1.5 overflow-x-auto">
          {artifacts.map((art, idx) => (
            <button
              key={idx}
              onClick={() => {
                setSelectedIdx(idx);
                setViewMode('code');
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-mono transition ${
                idx === selectedIdx
                  ? 'bg-blue-600 text-white'
                  : 'bg-obsidian-850 text-slate-400 hover:text-slate-200'
              }`}
            >
              #{idx + 1} ({art.language || 'code'})
            </button>
          ))}
        </div>
      )}

      {/* شريط الأدوات */}
      <div className="px-3.5 py-2 bg-obsidian-950 border-b border-obsidian-800 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setViewMode('code')}
            className={`px-2.5 py-1 rounded text-xs flex items-center gap-1 ${
              viewMode === 'code' ? 'bg-obsidian-800 text-cyan-300' : 'text-slate-400'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" /> الكود
          </button>
          {isHtml && (
            <button
              onClick={() => setViewMode('preview')}
              className={`px-2.5 py-1 rounded text-xs flex items-center gap-1 ${
                viewMode === 'preview' ? 'bg-obsidian-800 text-emerald-300' : 'text-slate-400'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> معاينة حية
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="px-2.5 py-1 rounded bg-obsidian-850 hover:bg-obsidian-800 text-xs text-slate-300 flex items-center gap-1"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
          </button>
          <button
            onClick={handleDownload}
            className="px-2.5 py-1 rounded bg-obsidian-850 hover:bg-obsidian-800 text-xs text-slate-300 flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تحميل</span>
          </button>
        </div>
      </div>

      {/* محتوى الكود أو المعاينة */}
      <div className="flex-1 overflow-auto bg-obsidian-950">
        {viewMode === 'preview' && isHtml ? (
          <iframe
            title="Live HTML Preview"
            srcDoc={active.code}
            className="w-full h-full bg-white border-0"
            sandbox="allow-scripts"
          />
        ) : (
          <pre dir="ltr" className="p-4 text-xs font-mono text-slate-200 leading-relaxed whitespace-pre">
            {active.code}
          </pre>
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

## `frontend\src\components\Sidebar.jsx`

```javascript
'use client';

import React from 'react';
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
} from 'lucide-react';

export default function Sidebar({
  conversations,
  activeSessionId,
  onSelectSession,
  onNewChat,
  onImportSharedChat,
  health,
  onOpenSystemDrawer,
}) {
  const ollamaOnline = health?.router?.tier1_local?.online;
  const geminiKeys = health?.router?.tier2_heavyCloud?.totalKeys || 0;
  const groqKeys = health?.router?.tier3a_fastCloud?.totalKeys || 0;
  const vectorChunks = health?.vectorStore?.totalChunks || 0;

  return (
    <aside className="w-72 bg-obsidian-900 border-l border-obsidian-700/70 flex flex-col h-screen shrink-0">
      {/* الهوية */}
      <div className="p-4 border-b border-obsidian-700/70 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-600/20">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-wide text-white">XERIF-AI AGENT</h1>
            <p className="text-[11px] text-cyan-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> مركز القيادة المستقل
            </p>
          </div>
        </div>
      </div>

      {/* زر محادثة جديدة */}
      <div className="p-3">
        <button
          onClick={onNewChat}
          className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm flex items-center justify-center gap-2 transition shadow-md shadow-blue-600/20"
        >
          <Plus className="w-4 h-4" />
          جلسة عمل جديدة
        </button>

      </div>

      
              {/* زر استيراد رابط محادثة خارجية */}
      <div className="px-3 pb-3">
        <button
          onClick={onImportSharedChat}
          className="w-full py-2 px-3 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-cyan-500/30 text-cyan-300 font-medium text-xs flex items-center justify-center gap-2 transition"
        >
          <Link2 className="w-3.5 h-3.5" />
          استيراد رابط محادثة (Gemini / GPT)
        </button>
      </div>




      {/* أدوات النظام السريعة */}
      <div className="px-3 pb-3 grid grid-cols-3 gap-1.5">
        <button
          onClick={() => onOpenSystemDrawer('indexer')}
          className="flex flex-col items-center justify-center p-2 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
          title="فهرسة مشروع برمجي"
        >
          <FolderSearch className="w-4 h-4 text-cyan-400" />
          <span>الفهرسة</span>
        </button>
        <button
          onClick={() => onOpenSystemDrawer('memory')}
          className="flex flex-col items-center justify-center p-2 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
          title="الذاكرة طويلة المدى"
        >
          <Database className="w-4 h-4 text-emerald-400" />
          <span>الذاكرة</span>
        </button>
        <button
          onClick={() => onOpenSystemDrawer('cron')}
          className="flex flex-col items-center justify-center p-2 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
          title="المهام الاستباقية المجدولة"
        >
          <Clock className="w-4 h-4 text-amber-400" />
          <span>الجدولة</span>
        </button>
      </div>

      {/* قائمة المحادثات */}
      <div className="flex-1 overflow-y-auto px-3 space-y-1">
        <div className="text-[11px] font-semibold text-slate-500 px-2 py-1.5">
          سجل الجلسات ({conversations.length})
        </div>
        {conversations.length === 0 ? (
          <div className="text-xs text-slate-500 text-center py-6">لا توجد جلسات سابقة بعد</div>
        ) : (
          conversations.map((conv) => {
            const isActive = conv.sessionId === activeSessionId;
            return (
              <button
                key={conv.sessionId}
                onClick={() => onSelectSession(conv.sessionId)}
                className={`w-full text-right px-3 py-2.5 rounded-lg text-xs flex items-center gap-2.5 transition ${
                  isActive
                    ? 'bg-blue-600/20 text-blue-200 border border-blue-500/40'
                    : 'text-slate-400 hover:bg-obsidian-850 hover:text-slate-200'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-75" />
                <span className="truncate">{conv.title || conv.sessionId}</span>
              </button>
            );
          })
        )}
      </div>

      {/* بطاقة مراقبة العتاد والطبقات الثلاث */}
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
            {ollamaOnline ? 'متصل ●' : 'متوقف ○'}
          </span>
        </div>

        <div className="flex items-center justify-between text-slate-400">
          <span className="flex items-center gap-1.5">
            <Cloud className="w-3.5 h-3.5 text-blue-400" /> Gemini / Groq Pool
          </span>
          <span className="text-slate-200 font-mono" dir="ltr">
            {geminiKeys}G / {groqKeys}Q
          </span>
        </div>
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
import { X, FolderSearch, Database, Clock, Play, Trash2, Plus, Loader2 } from 'lucide-react';
import {
  indexCodebaseDirectory,
  fetchMemoryFacts,
  saveMemoryFact,
  fetchCronTasks,
  createCronTask,
  runCronTaskNow,
  deleteCronTask,
} from '../lib/api';

export default function SystemDrawer({ activeTab, onClose, onRefreshHealth }) {
  const [tab, setTab] = useState(activeTab || 'indexer');

  // حالة الفهرسة
  const [dirPath, setDirPath] = useState('E:\\XERIF-AI AGENT\\backend\\src');
  const [indexing, setIndexing] = useState(false);
  const [indexResult, setIndexResult] = useState(null);

  // حالة الذاكرة
  const [facts, setFacts] = useState([]);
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
    if (tab === 'memory') loadFacts();
    if (tab === 'cron') loadTasks();
  }, [tab, activeTab]);

  if (!activeTab) return null;

  const loadFacts = async () => {
    const res = await fetchMemoryFacts();
    if (res.success) setFacts(res.facts || []);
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
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-obsidian-900 border border-obsidian-700 overflow-hidden shadow-2xl">
        {/* ألسنة التنقل */}
        <div className="px-4 py-3 bg-obsidian-950 border-b border-obsidian-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab('indexer')}
              className={`px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 ${
                tab === 'indexer' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-obsidian-800'
              }`}
            >
              <FolderSearch className="w-4 h-4" /> فهرسة المشاريع
            </button>
            <button
              onClick={() => setTab('memory')}
              className={`px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 ${
                tab === 'memory' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-obsidian-800'
              }`}
            >
              <Database className="w-4 h-4" /> الذاكرة طويلة المدى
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

        <div className="p-5 max-h-[75vh] overflow-y-auto text-xs space-y-4">
          {tab === 'indexer' && (
            <form onSubmit={handleIndex} className="space-y-3">
              <p className="text-slate-300 leading-relaxed">
                أدخل مسار أي مشروع على جهازك ليقوم نموذج <code className="text-cyan-400">nomic-embed-text</code>{' '}
                على كرت RTX 2060 بفهرسته محلياً بالكامل:
              </p>
              <input
                type="text"
                dir="ltr"
                value={dirPath}
                onChange={(e) => setDirPath(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 text-slate-200 font-mono"
                placeholder="E:\Projects\SmartEdu"
              />
              <button
                type="submit"
                disabled={indexing}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-2"
              >
                {indexing && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{indexing ? 'جاري الفهرسة المحلية...' : 'بدء الفهرسة الآن'}</span>
              </button>
              {indexResult && (
                <pre dir="ltr" className="p-3 rounded-xl bg-obsidian-950 text-emerald-300 font-mono overflow-x-auto">
                  {JSON.stringify(indexResult, null, 2)}
                </pre>
              )}
            </form>
          )}

          {tab === 'memory' && (
            <div className="space-y-4">
              <form onSubmit={handleAddFact} className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={factKey}
                  onChange={(e) => setFactKey(e.target.value)}
                  placeholder="مفتاح (مثال: coding_style)"
                  className="px-3 py-2 rounded-lg bg-obsidian-950 border border-obsidian-700 text-slate-200"
                />
                <input
                  type="text"
                  value={factContent}
                  onChange={(e) => setFactContent(e.target.value)}
                  placeholder="المعلومة أو القاعدة الدائمة..."
                  className="px-3 py-2 rounded-lg bg-obsidian-950 border border-obsidian-700 text-slate-200"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center justify-center gap-1"
                >
                  <Plus className="w-4 h-4" /> حفظ في الذاكرة
                </button>
              </form>

              <div className="space-y-2">
                {facts.map((f, i) => (
                  <div key={i} className="p-3 rounded-xl bg-obsidian-950 border border-obsidian-800">
                    <div className="font-mono text-cyan-400 font-bold">{f.key}</div>
                    <div className="text-slate-300 mt-1">{f.content}</div>
                  </div>
                ))}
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
                  إضافة مهمة استباقية
                </button>
              </form>

              <div className="space-y-2">
                {tasks.map((t) => (
                  <div
                    key={t.taskId}
                    className="p-3 rounded-xl bg-obsidian-950 border border-obsidian-800 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-slate-200">
                        {t.name}{' '}
                        <span dir="ltr" className="text-amber-400 font-mono text-[11px]">
                          ({t.cronExpression})
                        </span>
                      </div>
                      <div className="text-slate-400 mt-0.5">{t.prompt}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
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

export async function approveAgentAction(approvalId, approved) {
  const res = await fetch(`${API_BASE}/api/agent/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approvalId, approved }),
  });
  return res.json();
}

/**
 * إرسال رسالة واستقبال خطوات التفكير والأدوات لحظة بلحظة عبر Server-Sent Events (SSE)
 */
export async function streamAgentChat(payload, onEvent) {
  const response = await fetch(`${API_BASE}/api/agent/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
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

