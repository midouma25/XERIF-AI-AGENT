import fs from 'node:fs';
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
