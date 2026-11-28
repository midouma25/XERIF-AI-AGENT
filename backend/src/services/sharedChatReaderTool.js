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