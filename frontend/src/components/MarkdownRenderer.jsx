'use client';

import React, { useState, useMemo } from 'react';
import { Copy, Check, Code2, Terminal, Download, ExternalLink } from 'lucide-react';
import { API_BASE } from '../lib/api';

function resolveHref(rawUrl) {
  const trimmed = rawUrl ? String(rawUrl).trim() : '';
  const base = API_BASE ? String(API_BASE).replace(/\/$/, '') : 'http://localhost:5050';
  if (trimmed.startsWith('/api/')) {
    return `${base}${trimmed}`;
  }
  if (trimmed.startsWith('api/')) {
    return `${base}/${trimmed}`;
  }
  return trimmed;
}
function CodeBlock({ language, code, onOpenInStudio }) { const [copied, setCopied] = useState(false);  const handleCopy = async () => { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1800); };  const lineCount = useMemo(() => code.split('\n').length, [code]); const displayLang = language ? language : 'code'; const fileExt = language ? language : 'txt'; const studioLang = language ? language : 'plaintext';  return ( <div dir="ltr" className="my-4 rounded-xl overflow-hidden border border-obsidian-700/90 bg-[#090d16] shadow-lg shadow-black/30" > <div className="flex items-center justify-between px-3.5 py-2 bg-obsidian-900/95 border-b border-obsidian-800 text-xs"> <div className="flex items-center gap-2 text-slate-400"> <Terminal className="w-3.5 h-3.5 text-cyan-400" /> <span className="font-mono font-semibold text-cyan-300 uppercase tracking-wider text-[11px]"> {displayLang} </span> <span className="text-[10px] text-slate-500">({lineCount} lines)</span> </div>  <div className="flex items-center gap-1.5"> {onOpenInStudio && ( <button type="button" onClick={() => onOpenInStudio({ title: `snippet.${fileExt}`,
                  language: studioLang,
                  code,
                })
              }
              className="px-2 py-1 rounded-md bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/25 text-[11px] font-medium flex items-center gap-1 transition"
            >
              <Code2 className="w-3 h-3" />
              <span>استوديو الأكواد</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="px-2 py-1 rounded-md bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 border border-obsidian-700/70 text-[11px] flex items-center gap-1 transition"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-300">تم النسخ</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>نسخ</span>
              </>
            )}
          </button>
        </div>
      </div>

      <pre className="p-4 overflow-x-auto text-[13px] leading-[1.65] text-slate-200 font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInlineFormatting(text, keyPrefix = '') {
  if (!text) return null;

  const codeSegments = text.split(/(`[^`\n]+`)/g);

  return codeSegments.map((seg, i) => {
    if (seg.startsWith('`') && seg.endsWith('`') && seg.length > 2) {
      const innerCode = seg.slice(1, -1);
      const codeLinkMatch = innerCode.match(/^\[([^\]]+)\]\(([^)\s]+(?:\([^)\s]*\)[^)\s]*)*)\)$/);
      if (codeLinkMatch) {
        const href = resolveHref(codeLinkMatch[2]);
        const isDownload = href.includes('download=1');
        return (
          <a
            key={`${keyPrefix}-clink-${i}`}
            href={href}
            target={isDownload ? undefined : '_blank'}
            rel={isDownload ? undefined : 'noopener noreferrer'}
            download={isDownload ? '' : undefined}
            className="inline-flex items-center gap-1.5 mx-1 px-2.5 py-0.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-semibold transition"
          >
            {isDownload ? <Download className="w-3.5 h-3.5" /> : <ExternalLink className="w-3.5 h-3.5" />}
            <span>{codeLinkMatch[1]}</span>
          </a>
        );
      }

      return (
        <code
          key={`${keyPrefix}-code-${i}`}
          dir="ltr"
          className="mx-1 px-1.5 py-0.5 rounded-md bg-obsidian-800/95 border border-obsidian-700/80 text-cyan-300 font-mono text-[0.86em]"
        >
          {innerCode}
        </code>
      );
    }

    const tokenRegex = /(\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\([^)\s]+(?:\([^)\s]*\)[^)\s]*)*\))/g;
    const parts = seg.split(tokenRegex);

    return parts.map((part, j) => {
      if (!part) return null;

      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={`${keyPrefix}-b-${i}-${j}`} className="font-bold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }

      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={`${keyPrefix}-i-${i}-${j}`} className="italic text-slate-200">
            {part.slice(1, -1)}
          </em>
        );
      }

      const linkMatch = part.match(/^\[([^\]]+)\]\(([^)\s]+(?:\([^)\s]*\)[^)\s]*)*)\)$/);
      if (linkMatch) {
        const label = linkMatch[1];
        const href = resolveHref(linkMatch[2]);
        const isWorkspaceFile = href.includes('/api/workspace/file');
        const isDownload = href.includes('download=1');

        if (isWorkspaceFile) {
          return (
            <a
              key={`${keyPrefix}-ws-${i}-${j}`}
              href={href}
              target={isDownload ? undefined : '_blank'}
              rel={isDownload ? undefined : 'noopener noreferrer'}
              download={isDownload ? '' : undefined}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition ${
                isDownload
                  ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/35 text-emerald-300'
                  : 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-500/35 text-cyan-300'
              }`}
            >
              {isDownload ? <Download className="w-3.5 h-3.5" /> : <ExternalLink className="w-3.5 h-3.5" />}
              <span>{label}</span>
            </a>
          );
        }

        return (
          <a
            key={`${keyPrefix}-a-${i}-${j}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-cyan-400 hover:text-cyan-300 underline decoration-cyan-500/40 underline-offset-4 transition"
          >
            {label}
          </a>
        );
      }

      return <React.Fragment key={`${keyPrefix}-t-${i}-${j}`}>{part}</React.Fragment>;
    });
  });
}

function renderMarkdownTable(tableLines, key) {
  const rows = tableLines
    .map((line) =>
      line
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((cell) => cell.trim())
    )
    .filter((cells) => cells.length > 0);

  if (rows.length < 2) return null;

  const headers = rows[0];
  const isSeparator = rows[1].every((cell) => /^:?-{2,}:?$/.test(cell));
  const bodyRows = isSeparator ? rows.slice(2) : rows.slice(1);

  return (
    <div key={key} className="my-4 overflow-x-auto rounded-xl border border-obsidian-700/80 bg-obsidian-900/60">
      <table className="w-full text-sm text-start border-collapse">
        <thead>
          <tr className="bg-obsidian-850 border-b border-obsidian-700">
            {headers.map((h, idx) => (
              <th key={idx} className="px-4 py-2.5 font-bold text-cyan-300 text-start whitespace-nowrap">
                {renderInlineFormatting(h, `th-${key}-${idx}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-obsidian-800/80">
          {bodyRows.map((row, rIdx) => (
            <tr key={rIdx} className="hover:bg-obsidian-850/40 transition-colors">
              {headers.map((_, cIdx) => {
                const cellVal = row[cIdx] ? row[cIdx] : '';
                return (
                  <td key={cIdx} className="px-4 py-2.5 text-slate-200 leading-relaxed">
                    {renderInlineFormatting(cellVal, `td-${key}-${rIdx}-${cIdx}`)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function renderTextSegment(text, segmentKey, onOpenInStudio) {
  const lines = text.split(/\r?\n/);
  const elements = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      elements.push(<hr key={`${segmentKey}-hr-${i}`} className="my-5 border-obsidian-800" />);
      i++;
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const cleanHeading = headingMatch[2].replace(/^\*\*(.+)\*\*$/, '$1');

      const styles = {
        1: 'text-xl font-bold text-white mt-6 mb-3 pb-2 border-b border-obsidian-800',
        2: 'text-lg font-bold text-cyan-300 mt-5 mb-2.5 flex items-center gap-2',
        3: 'text-base font-bold text-slate-100 mt-4 mb-2',
        4: 'text-sm font-bold text-cyan-200 mt-3 mb-1.5',
      };

      const Tag = `h${level}`;
      elements.push(
        <Tag key={`${segmentKey}-h-${i}`} dir="auto" className={styles[level]}>
          {renderInlineFormatting(cleanHeading, `h-${segmentKey}-${i}`)}
        </Tag>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|') && i + 1 < lines.length) {
      const nextTrimmed = lines[i + 1].trim();
      if (nextTrimmed.startsWith('|') && nextTrimmed.includes('-')) {
        const tableLines = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          tableLines.push(lines[i]);
          i++;
        }
        elements.push(renderMarkdownTable(tableLines, `${segmentKey}-tbl-${i}`));
        continue;
      }
    }

    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      elements.push(
        <blockquote
          key={`${segmentKey}-q-${i}`}
          dir="auto"
          className="my-3.5 ps-4 pe-3 py-2.5 border-s-4 border-cyan-500 bg-cyan-950/20 rounded-e-xl text-slate-200 text-[14.5px] leading-relaxed"
        >
          {quoteLines.map((ql, qIdx) => (
            <p key={qIdx} className={qIdx > 0 ? 'mt-1.5' : ''}>
              {renderInlineFormatting(ql, `q-${segmentKey}-${i}-${qIdx}`)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        const itemText = lines[i].replace(/^\s*[-*•]\s+/, '');
        items.push(itemText);
        i++;
      }
      elements.push(
        <ul
          key={`${segmentKey}-ul-${i}`}
          dir="auto"
          className="my-3 space-y-2 ps-5 list-disc marker:text-cyan-400 text-[15px] leading-[1.8] text-slate-200"
        >
          {items.map((item, idx) => (
            <li key={idx} className="ps-1">
              {renderInlineFormatting(item, `ul-${segmentKey}-${i}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        const match = lines[i].match(/^\s*(\d+)[.)]\s+(.*)$/);
        if (match) {
          items.push({ num: match[1], text: match[2] });
        }
        i++;
      }
      elements.push(
        <ol
          key={`${segmentKey}-ol-${i}`}
          dir="auto"
          className="my-3 space-y-2.5 text-[15px] leading-[1.8] text-slate-200"
        >
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span className="mt-1 shrink-0 w-6 h-6 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-mono text-xs font-bold flex items-center justify-center">
                {item.num}
              </span>
              <div className="flex-1 min-w-0">
                {renderInlineFormatting(item.text, `ol-${segmentKey}-${i}-${idx}`)}
              </div>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,4}\s+|[-*•]\s+|\d+[.)]\s+|>\s?|```|---|\*\*\*|\|)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }

    if (paraLines.length > 0) {
      elements.push(
        <p
          key={`${segmentKey}-p-${i}`}
          dir="auto"
          className="my-2.5 text-[15px] leading-[1.85] text-slate-200/95"
        >
          {renderInlineFormatting(paraLines.join(' '), `p-${segmentKey}-${i}`)}
        </p>
      );
    } else {
      i++;
    }
  }

  return elements;
}

export default function MarkdownRenderer({ content, onOpenInStudio }) {
  const cleanedContent = useMemo(() => {
    const raw = content ? String(content) : '';
    return raw
      .replace(/<think>[\s\S]*?<\/think>/gi, '')
      .replace(/<thinking>[\s\S]*?<\/thinking>/gi, '')
      .trim();
  }, [content]);

  const blocks = useMemo(() => {
    const result = [];
    const fenceRegex = /```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)(?:```|$)/g;
    let lastIndex = 0;
    let match;

    while ((match = fenceRegex.exec(cleanedContent)) !== null) {
      if (match.index > lastIndex) {
        result.push({
          type: 'text',
          value: cleanedContent.slice(lastIndex, match.index),
        });
      }
      result.push({
        type: 'code',
        language: match[1] ? match[1] : 'plaintext',
        value: match[2].replace(/\n$/, ''),
      });
      lastIndex = fenceRegex.lastIndex;
    }

    if (lastIndex < cleanedContent.length) {
      result.push({
        type: 'text',
        value: cleanedContent.slice(lastIndex),
      });
    }

    return result;
  }, [cleanedContent]);

  return (
    <div className="xerif-prose w-full break-words">
      {blocks.map((block, idx) => {
        if (block.type === 'code') {
          return (
            <CodeBlock
              key={`code-${idx}`}
              language={block.language}
              code={block.value}
              onOpenInStudio={onOpenInStudio}
            />
          );
        }
        return (
          <React.Fragment key={`txt-${idx}`}>
            {renderTextSegment(block.value, idx, onOpenInStudio)}
          </React.Fragment>
        );
      })}
    </div>
  );
}