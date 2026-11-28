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