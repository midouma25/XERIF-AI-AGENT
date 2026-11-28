import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { execFile } from 'child_process';
import { promisify } from 'util';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  HeadingLevel,
  AlignmentType,
  WidthType,
  BorderStyle,
} from 'docx';

const execFileAsync = promisify(execFile);

const DEFAULT_WORKSPACE = path.resolve(process.cwd(), '../workspace');

function hasArabic(text = '') {
  return /[\u0600-\u06FF]/.test(String(text));
}

function sanitizeFileName(rawName, ext) {
  const base = path.basename(String(rawName || 'document'), path.extname(String(rawName || '')));
  const clean = base.replace(/[<>:"/\\|?*\x00-\x1F]/g, '_').trim() || 'document';
  return `${clean}.${ext.replace(/^\./, '')}`;
}

function resolveSafeWorkspacePath(workspaceDir, inputPath) {
  const root = path.resolve(workspaceDir || DEFAULT_WORKSPACE);
  const candidate = path.isAbsolute(inputPath)
    ? path.resolve(inputPath)
    : path.resolve(root, inputPath);

  const normalizedRoot = root.toLowerCase() + path.sep;
  const normalizedCandidate = candidate.toLowerCase();

  if (candidate !== root && !normalizedCandidate.startsWith(normalizedRoot)) {
    throw new Error(`Access denied: Path "${inputPath}" is outside the workspace directory.`);
  }
  return candidate;
}

/**
 * حذف العنوان الأول (# Title) إذا كان مطابقاً لحقل title لمنع تكراره في أعلى المستند
 */
function stripDuplicateLeadingTitle(content, title) {
  const text = String(content || '');
  if (!title) return text;

  const normalizedTitle = title.replace(/[:\-–—]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  const lines = text.split(/\r?\n/);
  const firstNonEmptyIdx = lines.findIndex((l) => l.trim().length > 0);

  if (firstNonEmptyIdx !== -1 && /^#\s+/.test(lines[firstNonEmptyIdx].trim())) {
    const headingText = lines[firstNonEmptyIdx]
      .trim()
      .replace(/^#\s+/, '')
      .replace(/[:\-–—]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();

    if (headingText === normalizedTitle || headingText.includes(normalizedTitle) || normalizedTitle.includes(headingText)) {
      lines.splice(firstNonEmptyIdx, 1);
      return lines.join('\n').replace(/^\s+/, '');
    }
  }
  return text;
}

/**
 * عزل المصطلحات الإنجليزية والأقواس والأسهم (->) بوسم <bdi dir="ltr"> لمنع انقلابها داخل الفقرات العربية
 */
function applyBdiIsolationToHtml(html) {
  const tokens = html.split(/(<[^>]+>)/g);
  let insideCode = false;

  return tokens
    .map((token) => {
      if (token.startsWith('<')) {
        if (/^<(code|pre)\b/i.test(token)) insideCode = true;
        else if (/^<\/(code|pre)>/i.test(token)) insideCode = false;
        return token;
      }
      if (insideCode || !token.trim()) return token;

      return token.replace(
        /(\(?[A-Za-z][A-Za-z0-9_./:-]*(?:\s*(?:->|&gt;|[-–—/])\s*[A-Za-z0-9_./:-]+|\s+[A-Za-z0-9_./:-]+)*\)?)/g,
        '<bdi dir="ltr">$1</bdi>'
      );
    })
    .join('');
}

function convertMarkdownTablesToHtml(text) {
  const lines = text.split(/\r?\n/);
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (
      line.startsWith('|') &&
      line.endsWith('|') &&
      i + 1 < lines.length &&
      /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())
    ) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        const cells = lines[i]
          .trim()
          .slice(1, -1)
          .split('|')
          .map((c) => c.trim());
        rows.push(cells);
        i++;
      }

      const dataRows = rows.filter((_, idx) => idx !== 1);
      if (dataRows.length > 0) {
        const tableClass = dataRows.length <= 8 ? ' class="short-table"' : '';
        const thead = `<thead><tr>${dataRows[0].map((h) => `<th>${h}</th>`).join('')}</tr></thead>`;
        const tbody =
          dataRows.length > 1
            ? `<tbody>${dataRows
                .slice(1)
                .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
                .join('')}</tbody>`
            : '';
        out.push(`<table${tableClass}>${thead}${tbody}</table>`);
      }
      continue;
    }

    out.push(lines[i]);
    i++;
  }

  return out.join('\n');
}

function markdownToStyledHtml({ title, content }) {
  const cleanContent = stripDuplicateLeadingTitle(content, title);
  const isRtl = hasArabic(`${title} ${cleanContent}`);

  const escaped = String(cleanContent || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const withTables = convertMarkdownTablesToHtml(escaped);

  let htmlBody = withTables
    .replace(/```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)```/g, (_, __, code) => `<pre dir="ltr"><code>${code}</code></pre>`)
    .replace(/^###\s+(.+)$/gm, '<h3>$1</h3>')
    .replace(/^##\s+(.+)$/gm, '<h2>$1</h2>')
    .replace(/^#\s+(.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code dir="ltr">$1</code>')
    .replace(/^[-*•]\s+(.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\r?\n?)+/g, (match) => `<ul>${match}</ul>`)
    .split(/\n{2,}/)
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return '';
      if (/^<(h[1-3]|ul|pre|table)/i.test(trimmed)) return trimmed;
      return `<p>${trimmed.replace(/\n/g, '<br/>')}</p>`;
    })
    .join('\n');

  if (isRtl) {
    htmlBody = applyBdiIsolationToHtml(htmlBody);
  }

  const isoDate = new Date().toISOString().slice(0, 10);
  const escapedTitle = String(title || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return `<!DOCTYPE html>
<html lang="${isRtl ? 'ar' : 'en'}" dir="${isRtl ? 'rtl' : 'ltr'}">
<head>
  <meta charset="UTF-8" />
  <style>
    @page { margin: 18mm 16mm; size: A4; }
    body {
      font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
      color: #0f172a;
      line-height: 1.75;
      font-size: 12pt;
    }
    .doc-header {
      border-bottom: 2px solid #0284c7;
      padding-bottom: 12px;
      margin-bottom: 22px;
    }
    .doc-title {
      font-size: 20pt;
      font-weight: 700;
      color: #0f172a;
      margin: 0;
    }
    .doc-meta {
      font-size: 9.5pt;
      color: #64748b;
      margin-top: 6px;
      display: flex;
      gap: 10px;
      align-items: center;
    }
    h1 { font-size: 16pt; color: #0369a1; margin-top: 22px; break-after: avoid; }
    h2 { font-size: 13.5pt; color: #0f172a; margin-top: 18px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; break-after: avoid; }
    h3 { font-size: 12pt; color: #334155; margin-top: 14px; break-after: avoid; }
    p { margin: 9px 0; }
    ul { padding-inline-start: 22px; margin: 10px 0; }
    li { margin-bottom: 6px; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0;
      font-size: 10.5pt;
    }
    table.short-table {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    thead { display: table-header-group; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    th {
      background: #0f172a;
      color: #ffffff;
      font-weight: 700;
      text-align: start;
      padding: 10px 12px;
      border: 1px solid #cbd5e1;
    }
    td {
      padding: 9px 12px;
      border: 1px solid #cbd5e1;
      color: #1e293b;
    }
    tbody tr:nth-child(even) { background: #f8fafc; }
    code {
      background: #f1f5f9;
      color: #0369a1;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: Consolas, monospace;
      font-size: 10pt;
    }
    pre {
      background: #0f172a;
      color: #f8fafc;
      padding: 14px;
      border-radius: 8px;
      overflow-x: auto;
      font-family: Consolas, monospace;
      font-size: 9.5pt;
      line-height: 1.5;
      break-inside: avoid;
    }
    pre code { background: transparent; color: inherit; padding: 0; }
  </style>
</head>
<body>
  ${
    escapedTitle
      ? `<div class="doc-header">
          <h1 class="doc-title">${isRtl ? applyBdiIsolationToHtml(escapedTitle) : escapedTitle}</h1>
          <div class="doc-meta">
            <bdi dir="ltr">Generated by XERIF-AI AGENT</bdi>
            <span>•</span>
            <bdi dir="ltr">${isoDate}</bdi>
          </div>
        </div>`
      : ''
  }
  ${htmlBody}
</body>
</html>`;
}

async function findHeadlessBrowser() {
  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ];

  for (const bin of candidates) {
    try {
      await fs.access(bin);
      return bin;
    } catch {
      // تجاهل المسار غير الموجود
    }
  }
  return null;
}

async function buildPdfBuffer({ title, content }) {
  const html = markdownToStyledHtml({ title, content });

  // المحاولة 1: استخدام Puppeteer إن كان مثبتاً
  try {
    const puppeteer = await import('puppeteer');
    const browser = await puppeteer.default.launch({ headless: true });
    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });
      const pdfUint8 = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' },
      });
      return Buffer.from(pdfUint8);
    } finally {
      await browser.close();
    }
  } catch {
    // الانتقال إلى المتصفح المثبت محلياً على النظام (Edge/Chrome)
  }

  const browserBin = await findHeadlessBrowser();
  if (!browserBin) {
    throw new Error('No PDF engine found (install puppeteer or ensure Microsoft Edge/Chrome is installed).');
  }

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'xerif-pdf-'));
  const htmlPath = path.join(tmpDir, 'input.html');
  const pdfPath = path.join(tmpDir, 'output.pdf');

  try {
    await fs.writeFile(htmlPath, html, 'utf8');
    const fileUrl = `file:///${htmlPath.replace(/\\/g, '/')}`;
    await execFileAsync(browserBin, [
      '--headless',
      '--disable-gpu',
      '--no-sandbox',
      '--no-pdf-header-footer',
      `--print-to-pdf=${pdfPath}`,
      fileUrl,
    ]);
    return await fs.readFile(pdfPath);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

function parseInlineRuns(text, isRtl) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts
    .filter(Boolean)
    .map((part) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return new TextRun({
          text: part.slice(2, -2),
          bold: true,
          font: 'Segoe UI',
          size: 23,
          rightToLeft: isRtl,
        });
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return new TextRun({
          text: part.slice(1, -1),
          font: 'Consolas',
          size: 20,
          color: '0369A1',
          rightToLeft: false,
        });
      }
      return new TextRun({
        text: part,
        font: 'Segoe UI',
        size: 23,
        rightToLeft: isRtl,
      });
    });
}

async function buildDocxBuffer({ title, content }) {
  const cleanContent = stripDuplicateLeadingTitle(content, title);
  const isRtl = hasArabic(`${title} ${cleanContent}`);
  const children = [];

  if (title) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.TITLE,
        alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
        bidirectional: isRtl,
        spacing: { after: 240 },
        children: [
          new TextRun({
            text: title,
            bold: true,
            size: 38,
            color: '0F172A',
            font: 'Segoe UI',
            rightToLeft: isRtl,
          }),
        ],
      })
    );
  }

  const lines = String(cleanContent || '').split(/\r?\n/);
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // جداول Markdown
    if (
      trimmed.startsWith('|') &&
      trimmed.endsWith('|') &&
      i + 1 < lines.length &&
      /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())
    ) {
      const tableLines = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(
          lines[i]
            .trim()
            .slice(1, -1)
            .split('|')
            .map((c) => c.trim())
        );
        i++;
      }

      const dataRows = tableLines.filter((_, idx) => idx !== 1);
      if (dataRows.length > 0) {
        const docxRows = dataRows.map((rowCells, rowIdx) => {
          const isHeader = rowIdx === 0;
          return new TableRow({
            tableHeader: isHeader,
            children: rowCells.map(
              (cellText) =>
                new TableCell({
                  shading: isHeader ? { fill: '0F172A' } : rowIdx % 2 === 0 ? { fill: 'F8FAFC' } : undefined,
                  margins: { top: 100, bottom: 100, left: 140, right: 140 },
                  borders: {
                    top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                    bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                    left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                    right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                  },
                  children: [
                    new Paragraph({
                      alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                      bidirectional: isRtl,
                      children: [
                        new TextRun({
                          text: cellText.replace(/\*\*/g, ''),
                          bold: isHeader,
                          color: isHeader ? 'FFFFFF' : '1E293B',
                          font: 'Segoe UI',
                          size: 21,
                          rightToLeft: isRtl,
                        }),
                      ],
                    }),
                  ],
                })
            ),
          });
        });

        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            visuallyRightToLeft: isRtl,
            rows: docxRows,
          })
        );
      }
      continue;
    }

    // العناوين
    if (/^###\s+/.test(trimmed)) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_3,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          bidirectional: isRtl,
          spacing: { before: 180, after: 80 },
          children: parseInlineRuns(trimmed.replace(/^###\s+/, ''), isRtl),
        })
      );
      i++;
      continue;
    }

    if (/^##\s+/.test(trimmed)) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          bidirectional: isRtl,
          spacing: { before: 220, after: 100 },
          children: parseInlineRuns(trimmed.replace(/^##\s+/, ''), isRtl),
        })
      );
      i++;
      continue;
    }

    if (/^#\s+/.test(trimmed)) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          bidirectional: isRtl,
          spacing: { before: 260, after: 120 },
          children: parseInlineRuns(trimmed.replace(/^#\s+/, ''), isRtl),
        })
      );
      i++;
      continue;
    }

    // القوائم النقطية
    if (/^[-*•]\s+/.test(trimmed)) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          bidirectional: isRtl,
          spacing: { after: 80 },
          children: parseInlineRuns(trimmed.replace(/^[-*•]\s+/, ''), isRtl),
        })
      );
      i++;
      continue;
    }

    // الفقرات العادية
    children.push(
      new Paragraph({
        alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
        bidirectional: isRtl,
        spacing: { after: 120 },
        children: parseInlineRuns(trimmed, isRtl),
      })
    );
    i++;
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}

/**
 * استخراج النص الفعلي والجداول من ملفات PDF / DOCX / MD / TXT الموجودة على القرص
 */
export async function extractDocumentContent(filePath) {
  const ext = path.extname(filePath).toLowerCase();

  if (ext === '.md' || ext === '.txt') {
    const raw = await fs.readFile(filePath, 'utf8');
    return { title: path.basename(filePath, ext), content: raw };
  }

  if (ext === '.docx') {
    const buffer = await fs.readFile(filePath);

    // استخراج مباشر من بنية DOCX XML للحفاظ على الجداول والفقرات بدقة
    try {
      const JSZip = (await import('jszip')).default;
      const zip = await JSZip.loadAsync(buffer);
      const xmlFile = zip.file('word/document.xml');
      if (xmlFile) {
        const xml = await xmlFile.async('string');
        const blocks = [];
        const bodyMatch = xml.match(/<w:body>([\s\S]*?)<\/w:body>/);
        const bodyXml = bodyMatch ? bodyMatch[1] : xml;

        const blockRegex = /<(w:p|w:tbl)\b[\s\S]*?<\/\1>/g;
        let match;
        while ((match = blockRegex.exec(bodyXml)) !== null) {
          const tag = match[1];
          const fragment = match[0];

          if (tag === 'w:p') {
            const texts = [...fragment.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)].map((m) => m[1]);
            const line = texts.join('').trim();
            if (line) {
              const isHeading = /<w:pStyle\s+w:val="Heading([1-3])"/i.exec(fragment);
              if (isHeading) {
                blocks.push(`${'#'.repeat(Number(isHeading[1]))} ${line}`);
              } else {
                blocks.push(line);
              }
            }
          } else if (tag === 'w:tbl') {
            const rows = [...fragment.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g)].map((tr) =>
              [...tr[0].matchAll(/<w:tc\b[\s\S]*?<\/w:tc>/g)].map((tc) =>
                [...tc[0].matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)].map((t) => t[1]).join(' ').trim()
              )
            );
            if (rows.length > 0) {
              const header = `| ${rows[0].join(' | ')} |`;
              const sep = `| ${rows[0].map(() => '---').join(' | ')} |`;
              const body = rows.slice(1).map((r) => `| ${r.join(' | ')} |`);
              blocks.push([header, sep, ...body].join('\n'));
            }
          }
        }

        const extracted = blocks.join('\n\n').trim();
        if (extracted) {
          return { title: path.basename(filePath, ext), content: extracted };
        }
      }
    } catch {
      // الانتقال إلى mammoth إن لم يتوفر jszip
    }

    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ buffer });
    return { title: path.basename(filePath, ext), content: result.value.trim() };
  }

  if (ext === '.pdf') {
    const buffer = await fs.readFile(filePath);
    try {
      const pdfParse = (await import('pdf-parse')).default;
      const parsed = await pdfParse(buffer);
      return { title: path.basename(filePath, ext), content: String(parsed.text || '').trim() };
    } catch {
      const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
      const pdfDoc = await loadingTask.promise;
      const pages = [];
      for (let p = 1; p <= pdfDoc.numPages; p++) {
        const page = await pdfDoc.getPage(p);
        const tc = await page.getTextContent();
        pages.push(tc.items.map((item) => item.str).join(' '));
      }
      return { title: path.basename(filePath, ext), content: pages.join('\n\n').trim() };
    }
  }

  throw new Error(`Unsupported source file extension: "${ext}"`);
}

export async function generateDocumentFile({
  format,
  fileName,
  title = '',
  content = '',
  workspaceDir = DEFAULT_WORKSPACE,
}) {
  const fmt = String(format || 'pdf').toLowerCase().trim();
  if (!['pdf', 'docx', 'md', 'txt'].includes(fmt)) {
    throw new Error(`Unsupported format "${format}". Allowed: pdf, docx, md, txt.`);
  }

  const targetDir = path.resolve(workspaceDir || DEFAULT_WORKSPACE);
  await fs.mkdir(targetDir, { recursive: true });

  const safeName = sanitizeFileName(fileName, fmt);
  const outputPath = resolveSafeWorkspacePath(targetDir, safeName);

  let buffer;
  if (fmt === 'pdf') {
    buffer = await buildPdfBuffer({ title, content });
  } else if (fmt === 'docx') {
    buffer = await buildDocxBuffer({ title, content });
  } else {
    const textOut = title ? `# ${title}\n\n${stripDuplicateLeadingTitle(content, title)}` : String(content);
    buffer = Buffer.from(textOut, 'utf8');
  }

  await fs.writeFile(outputPath, buffer);
  const stat = await fs.stat(outputPath);

  return {
    success: true,
    fileName: safeName,
    format: fmt,
    path: outputPath,
    sizeBytes: stat.size,
  };
}

/**
 * تحويل مستند فعلي من مساحة العمل إلى صيغة أخرى مع الحفاظ على المحتوى الأصلي
 */
export async function convertDocumentFile({
  sourcePath,
  targetFormat,
  outputFileName = '',
  titleOverride = '',
  workspaceDir = DEFAULT_WORKSPACE,
}) {
  const targetDir = path.resolve(workspaceDir || DEFAULT_WORKSPACE);
  const resolvedSource = resolveSafeWorkspacePath(targetDir, sourcePath);

  await fs.access(resolvedSource);
  const extracted = await extractDocumentContent(resolvedSource);

  if (!extracted.content) {
    throw new Error(`Source file "${path.basename(resolvedSource)}" appears to be empty or unreadable.`);
  }

  const baseName = outputFileName || path.basename(resolvedSource, path.extname(resolvedSource));
  const generated = await generateDocumentFile({
    format: targetFormat,
    fileName: baseName,
    title: titleOverride || extracted.title,
    content: extracted.content,
    workspaceDir: targetDir,
  });

  return {
    ...generated,
    sourcePath: resolvedSource,
    extractedCharacters: extracted.content.length,
  };
}