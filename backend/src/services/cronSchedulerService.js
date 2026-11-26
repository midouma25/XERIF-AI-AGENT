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