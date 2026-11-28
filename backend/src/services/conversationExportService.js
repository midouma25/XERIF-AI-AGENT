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