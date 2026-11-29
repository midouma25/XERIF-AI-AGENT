import express from 'express';
import cors from 'cors';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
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
import workspaceFilesRoutes from './routes/workspaceFiles.js';

const execFileAsync = promisify(execFile);

process.on('unhandledRejection', (reason) => {
  console.error('⚠️ [Unhandled Rejection]:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('🔥 [Uncaught Exception]:', err);
});

registerAllTools();

const app = express();

app.use(
  cors({
    origin: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 1. إعادة بناء ملف PDF أو DOCX على القرص انطلاقاً من المحتوى النصي المعدّل
app.post('/api/workspace/document/rebuild', async (req, res) => {
  try {
    const { filePath, content, format } = req.body;
    if (!filePath || !content) {
      return res.status(400).json({ success: false, error: 'مسار الملف والمحتوى النصي مطلوبان.' });
    }

    const resolvedPath = path.resolve(filePath);
    const ext = (format ? format : path.extname(resolvedPath).slice(1)).toLowerCase();
    const fileName = path.basename(resolvedPath);
    const dirName = path.dirname(resolvedPath);

    const createDocTool =
      typeof toolRegistry.getTool === 'function'
        ? toolRegistry.getTool('create_document')
        : typeof toolRegistry.get === 'function'
        ? toolRegistry.get('create_document')
        : toolRegistry.tools instanceof Map
        ? toolRegistry.tools.get('create_document')
        : Array.isArray(toolRegistry.tools)
        ? toolRegistry.tools.find((t) => t.name === 'create_document')
        : toolRegistry.tools
        ? toolRegistry.tools['create_document']
        : null;

    if (!createDocTool) {
      return res.status(500).json({
        success: false,
        error: 'أداة create_document غير مسجلة في toolRegistry.',
      });
    }

    await fs.mkdir(dirName, { recursive: true });

    const toolResult = await createDocTool.execute(
      { fileName, format: ext, content },
      { workspacePath: dirName }
    );

    if (toolResult && toolResult.path) {
      const generatedPath = path.resolve(toolResult.path);
      if (generatedPath !== resolvedPath) {
        await fs.copyFile(generatedPath, resolvedPath);
      }
    }

    const stats = await fs.stat(resolvedPath);

    return res.json({
      success: true,
      filePath: resolvedPath,
      fileName,
      format: ext,
      sizeBytes: stats.size,
    });
  } catch (err) {
    console.error('[Document Rebuild Error]:', err);
    await fs.writeFile(`${resolvedPath}.source.md`, content, 'utf-8');
    return res.status(500).json({ success: false, error: err.message });
  }
});

// 2. استخراج النص من ملف DOCX أو PDF موجود على القرص عند فتحه للتحرير
app.get('/api/workspace/document/extract', async (req, res) => {
  try {
    const targetPath = req.query.path ? String(req.query.path) : '';
    if (!targetPath) {
      return res.status(400).json({ success: false, error: 'مسار الملف مطلوب.' });
    }

    const resolvedPath = path.resolve(targetPath);
    try {
  const savedMarkdownSource = await fs.readFile(`${resolvedPath}.source.md`, 'utf-8');
  if (savedMarkdownSource && savedMarkdownSource.trim()) {
    return res.json({ success: true, content: savedMarkdownSource });
  }
} catch {}
    const ext = path.extname(resolvedPath).toLowerCase();

    if (ext === '.docx') {
      try {
        const mammoth = await import('mammoth');
        const extracted = await mammoth.extractRawText({ path: resolvedPath });
        return res.json({ success: true, content: extracted.value });
      } catch {
        const psScript = `
          Add-Type -AssemblyName System.IO.Compression.FileSystem
          $zip = [System.IO.Compression.ZipFile]::OpenRead('${resolvedPath.replace(/'/g, "''")}')
          $entry = $zip.GetEntry('word/document.xml')
          $reader = New-Object System.IO.StreamReader($entry.Open(), [System.Text.Encoding]::UTF8)
          $xml = $reader.ReadToEnd()
          $reader.Close()
          $zip.Dispose()
          $text = ($xml -replace '</w:p>', "\`n" -replace '<[^>]+>', '')
          [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
          Write-Output $text
        `;
        const { stdout } = await execFileAsync('powershell.exe', [
          '-NoProfile',
          '-Command',
          psScript,
        ]);
        return res.json({ success: true, content: stdout.trim() });
      }
    }

    if (ext === '.pdf') {
      const pdfParseModule = await import('pdf-parse');
      const pdfParse = pdfParseModule.default ? pdfParseModule.default : pdfParseModule;
      const buffer = await fs.readFile(resolvedPath);
      const parsed = await pdfParse(buffer);
      return res.json({ success: true, content: parsed.text });
    }

    const rawText = await fs.readFile(resolvedPath, 'utf-8');
    return res.json({ success: true, content: rawText });
  } catch (err) {
    console.error('[Document Extract Error]:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// 3. حفظ التعديلات البرمجية أو النصية مباشرة على القرص الصلب
app.post('/api/workspace/file/save', async (req, res) => {
  try {
    const { filePath, content } = req.body;
    if (!filePath || typeof content !== 'string') {
      return res.status(400).json({ success: false, error: 'مسار الملف والمحتوى مطلوبان.' });
    }

    const resolvedPath = path.resolve(filePath);
    const lowerPath = resolvedPath.toLowerCase();
    const blockedPrefixes = [
      'c:\\windows',
      'c:\\program files',
      'c:\\program files (x86)',
      'c:\\programdata',
    ];

    for (const prefix of blockedPrefixes) {
      if (lowerPath.startsWith(prefix)) {
        return res.status(403).json({
          success: false,
          error: 'مرفوض أمنياً: لا يُسمح بالكتابة داخل مجلدات النظام.',
        });
      }
    }

    await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
    await fs.writeFile(resolvedPath, content, 'utf-8');
    const stats = await fs.stat(resolvedPath);

    return res.json({
      success: true,
      filePath: resolvedPath,
      fileName: path.basename(resolvedPath),
      sizeBytes: stats.size,
    });
  } catch (err) {
    console.error('[Workspace File Save Error]:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// 4. قراءة محتوى أي ملف برمجي أو نصي لفتحه في الاستوديو
app.get('/api/workspace/file/read', async (req, res) => {
  try {
    const targetPath = req.query.path ? String(req.query.path) : '';
    if (!targetPath) {
      return res.status(400).json({ success: false, error: 'مسار الملف مطلوب.' });
    }

    const resolvedPath = path.resolve(targetPath);
    const stats = await fs.stat(resolvedPath);
    if (stats.size > 1024 * 1024) {
      return res.status(400).json({ success: false, error: 'حجم الملف يتجاوز 1 ميجابايت.' });
    }

    const content = await fs.readFile(resolvedPath, 'utf-8');
    return res.json({
      success: true,
      filePath: resolvedPath,
      fileName: path.basename(resolvedPath),
      content,
    });
  } catch (err) {
    console.error('[Workspace File Read Error]:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.use('/api/workspace', workspaceFilesRoutes);

app.get('/api/health', async (req, res, next) => {
  try {
    const status = await modelRouter.getSystemStatus();
    res.json({
      system: 'XERIF-AI AGENT Core',
      phase: 'Phase 4 - Voice Engine & Proactive Cron Scheduler Active',
      timestamp: new Date().toISOString(),
      registeredTools: toolRegistry.listTools().map((t) => ({ name: t.name, riskLevel: t.riskLevel })),
      vectorStore: localVectorStore.getStats(),
      router: status,
    });
  } catch (err) {
    next(err);
  }
});

app.use('/api/router', routerTestRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api', voiceAndCronRoutes);

app.use((err, req, res, _next) => {
  console.error(`❌ [API Error] ${req.method} ${req.originalUrl}:`, err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal Server Error',
  });
});

async function bootstrap() {
  try {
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

    server.timeout = 0;
    server.keepAliveTimeout = 65_000;
    server.headersTimeout = 66_000;
  } catch (err) {
    console.error('❌ [Bootstrap Failure]:', err);
    process.exit(1);
  }
}

bootstrap();