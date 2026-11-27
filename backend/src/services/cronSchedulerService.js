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