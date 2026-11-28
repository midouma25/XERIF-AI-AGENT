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
import workspaceFilesRoutes from './routes/workspaceFiles.js';

// منع انهيار الخادم وإسقاط اتصالات المتصفح عند وقوع أخطاء غير معالجة
process.on('unhandledRejection', (reason) => {
  console.error('⚠️ [Unhandled Rejection]:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('🔥 [Uncaught Exception]:', err);
});

// تسجيل أدوات التنفيذ (Phase 3)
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

// مسار معاينة وتحميل ملفات مساحة العمل
app.use('/api/workspace', workspaceFilesRoutes);

// فحص حالة النظام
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

// مسارات المرحلة 1: الموجه الهجين ثلاثي الطبقات
app.use('/api/router', routerTestRoutes);

// مسارات المرحلتين 2 و 3: حلقة الوكيل المستقلة، الذاكرة المزدوجة، وأدوات التنفيذ
app.use('/api/agent', agentRoutes);

// مسارات المرحلة 4: محرك الصوت والمُجدول الاستباقي
app.use('/api', voiceAndCronRoutes);

// معالج أخطاء Express العام لإرجاع JSON منظم بدلاً من قطع الاتصال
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