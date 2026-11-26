import { EventEmitter } from 'node:events';
import { v4 as uuidv4 } from 'uuid';
import { modelRouter } from '../router/ModelRouter.js';
import { memoryManager } from '../memory/MemoryManager.js';
import { toolRegistry } from './ToolRegistry.js';
import { AgentPrompts } from './AgentPrompts.js';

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

      for (let step = 1; step <= this.maxIterations; step++) {
        this.emitStep(runId, 'thinking', {
          step,
          message: `الخطوة ${step}: تحليل الخطة واتخاذ القرار...`,
        });

    const decisionResult = await modelRouter.generate({
          systemPrompt,
          messages: scratchpadMessages,
          taskType: step === 1 ? taskType : 'fast',
          modeOverride,
          temperature: 0.25,
          jsonMode: true,
          requiredJsonKeys: ['thought', 'action'],
          allowTextFallback: true,
          images: step === 1 ? images : [],
        });

        lastMeta = decisionResult.meta;
        const decision = decisionResult.json;

           // إذا أجاب النموذج بنص عادي أو JSON غير قياسي في الخطوة الأخيرة
        if (!decision) {
          const fallbackMatch = decisionResult.text.match(/"finalResponse"\s*:\s*"([\s\S]*?)"\s*\}\s*$/);
          finalAnswer = fallbackMatch
            ? fallbackMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\')
            : decisionResult.text;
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

        scratchpadMessages.push({
          role: 'assistant',
          content: JSON.stringify(decision),
        });
        scratchpadMessages.push({
          role: 'user',
          content: `[TOOL RESULT for "${toolName}" (${stepStatus})]:\n${JSON.stringify(toolOutput)}${verificationNote}`,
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