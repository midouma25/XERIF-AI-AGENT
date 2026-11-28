'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Eye,
  Code2,
  Copy,
  Check,
  Download,
  RefreshCw,
  ExternalLink,
  Maximize2,
  Minimize2,
  Monitor,
  Tablet,
  Smartphone,
  FileCode2,
  FileText,
  FolderOpen,
  AlertTriangle,
  Pencil,
  Save,
  Loader2,
  Sparkles,
  Heading2,
  Bold,
  List,
  Table,
} from 'lucide-react';
import {
  API_BASE,
  rebuildWorkspaceDocument,
  extractWorkspaceDocumentText,
  enhanceUserPrompt,
} from '../lib/api';
import DocxViewer from './DocxViewer';

const BACKEND_URL = API_BASE ? String(API_BASE).replace(/\/$/, '') : 'http://localhost:5050';
const WEB_PREVIEW_LANGS = new Set(['html', 'htm', 'svg', 'jsx', 'tsx', 'react']);

function isPdfArtifact(artifact) {
  if (!artifact) return false;
  const lang = (artifact.language ? artifact.language : '').toLowerCase();
  const title = (artifact.title ? artifact.title : '').toLowerCase();
  const filePath = (artifact.filePath ? artifact.filePath : '').toLowerCase();
  return lang === 'pdf' ? true : title.endsWith('.pdf') ? true : filePath.endsWith('.pdf');
}

function isDocxArtifact(artifact) {
  if (!artifact) return false;
  const lang = (artifact.language ? artifact.language : '').toLowerCase();
  const title = (artifact.title ? artifact.title : '').toLowerCase();
  const filePath = (artifact.filePath ? artifact.filePath : '').toLowerCase();
  if (lang === 'docx' || lang === 'doc') return true;
  if (title.endsWith('.docx') || title.endsWith('.doc')) return true;
  return filePath.endsWith('.docx') ? true : filePath.endsWith('.doc');
}

function detectWebPreviewable(artifact) {
  if (!artifact) return false;
  if (isPdfArtifact(artifact)) return false;
  if (isDocxArtifact(artifact)) return false;

  const lang = (artifact.language ? artifact.language : '').toLowerCase();
  const title = (artifact.title ? artifact.title : '').toLowerCase();
  const code = (artifact.code ? artifact.code : '').trim();

  if (WEB_PREVIEW_LANGS.has(lang)) return true;
  if (title.endsWith('.html') || title.endsWith('.htm') || title.endsWith('.svg')) return true;
  if (code.startsWith('<!DOCTYPE html') || code.startsWith('<html') || code.startsWith('<svg')) return true;
  return false;
}

function canOpenVisualTab(artifact) {
  if (detectWebPreviewable(artifact)) return true;
  if (isPdfArtifact(artifact)) return true;
  return isDocxArtifact(artifact);
}

function buildSandboxDocument(activeArtifact, allArtifacts = []) {
  if (!activeArtifact) return '';

  const lang = (activeArtifact.language ? activeArtifact.language : '').toLowerCase();
  const title = (activeArtifact.title ? activeArtifact.title : '').toLowerCase();
  const rawCode = activeArtifact.code ? activeArtifact.code : '';

  const errorBridgeScript = `
    <script>
      window.onerror = function(msg, url, line) {
        window.parent.postMessage({
          source: 'xerif-sandbox',
          type: 'runtime-error',
          message: String(msg) + (line ? ' (Line ' + line + ')' : '')
        }, '*');
        return false;
      };
      window.addEventListener('unhandledrejection', function(e) {
        window.parent.postMessage({
          source: 'xerif-sandbox',
          type: 'runtime-error',
          message: 'Unhandled Promise Rejection: ' + (e.reason && e.reason.message ? e.reason.message : e.reason)
        }, '*');
      });
    </script>
  `;

  if (lang === 'svg' || title.endsWith('.svg') || rawCode.trim().startsWith('<svg')) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: #090d16;
      background-image: radial-gradient(#1e293b 1px, transparent 1px);
      background-size: 16px 16px;
      padding: 24px;
    }
    svg { max-width: 100%; max-height: 90vh; height: auto; }
  </style>
  ${errorBridgeScript}
</head>
<body>${rawCode}</body>
</html>`;
  }

  if (lang === 'jsx' || lang === 'tsx' || lang === 'react') {
    const cleanedReactCode = rawCode
      .replace(/^import\s+.*?from\s+['"].*?['"];?\s*$/gm, '')
      .replace(/export\s+default\s+function\s+([A-Za-z0-9_]+)/g, 'function $1')
      .replace(/export\s+default\s+/g, 'const App = ');

    const componentNameMatch = cleanedReactCode.match(/function\s+([A-Z][A-Za-z0-9_]*)\s*\(/);
    const rootComponent = componentNameMatch ? componentNameMatch[1] : 'App';

    return `<!DOCTYPE html>
<html lang="ar">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <style>
    body { margin: 0; background: #0b0f19; color: #f1f5f9; font-family: system-ui, sans-serif; }
  </style>
  ${errorBridgeScript}
</head>
<body>
  <div id="root"></div>
  <script type="text/babel">
    const { useState, useEffect, useMemo, useRef, useCallback } = React;
    ${cleanedReactCode}
    const rootEl = ReactDOM.createRoot(document.getElementById('root'));
    rootEl.render(<${rootComponent} />);
  </script>
</body>
</html>`;
  }

  const siblingCss = allArtifacts
    .filter((a) => {
      if (a === activeArtifact) return false;
      const t = a.title ? a.title : '';
      return a.language === 'css' ? true : t.endsWith('.css');
    })
    .map((a) => a.code)
    .join('\n\n');

  const siblingJs = allArtifacts
    .filter((a) => {
      if (a === activeArtifact) return false;
      const l = (a.language ? a.language : '').toLowerCase();
      const t = a.title ? a.title : '';
      return l === 'js' || l === 'javascript' ? true : t.endsWith('.js');
    })
    .map((a) => a.code)
    .join('\n\n');

  let htmlDoc = rawCode;
  const hasHtmlWrapper = /<html[\s>]/i.test(htmlDoc) ? true : /<!DOCTYPE/i.test(htmlDoc);

  if (!hasHtmlWrapper) {
    htmlDoc = `<!DOCTYPE html>
<html lang="ar" dir="auto">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    body { margin: 0; padding: 16px; background: #0b0f19; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; }
  </style>
</head>
<body>
${rawCode}
</body>
</html>`;
  }

  const headInjection = `${errorBridgeScript}${siblingCss ? `\n<style id="xerif-bundled-css">\n${siblingCss}\n</style>` : ''}`;
  if (/<\/head>/i.test(htmlDoc)) {
    htmlDoc = htmlDoc.replace(/<\/head>/i, `${headInjection}\n</head>`);
  } else {
    htmlDoc = `${headInjection}\n${htmlDoc}`;
  }

  if (siblingJs) {
    const jsInjection = `<script id="xerif-bundled-js">\n${siblingJs}\n</script>`;
    if (/<\/body>/i.test(htmlDoc)) {
      htmlDoc = htmlDoc.replace(/<\/body>/i, `${jsInjection}\n</body>`);
    } else {
      htmlDoc = `${htmlDoc}\n${jsInjection}`;
    }
  }

  return htmlDoc;
}

export default function ArtifactsPanel({
  isOpen,
  artifacts = [],
  modifiedFiles = [],
  workspacePath = '',
  onClose,
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeTab, setActiveTab] = useState('preview');
  const [viewport, setViewport] = useState('desktop');
  const [isExpanded, setIsExpanded] = useState(false);

  const [isEditingCode, setIsEditingCode] = useState(false);
  const [editedCodes, setEditedCodes] = useState({});
  const [savedCodes, setSavedCodes] = useState({});
  const [isRebuildingDoc, setIsRebuildingDoc] = useState(false);
  const [isExtractingText, setIsExtractingText] = useState(false);
  const [docFeedback, setDocFeedback] = useState(null);

  const [aiEditPrompt, setAiEditPrompt] = useState('');
  const [isAiRewriting, setIsAiRewriting] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copiedPath, setCopiedPath] = useState('');
  const [runtimeError, setRuntimeError] = useState(null);

  const editorTextareaRef = useRef(null);

  const resolvedArtifacts = useMemo(() => {
    return artifacts.map((art, idx) => {
      const currentText =
        editedCodes[idx] !== undefined
          ? editedCodes[idx]
          : savedCodes[idx] !== undefined
          ? savedCodes[idx]
          : art.code;
      return {
        ...art,
        code: currentText,
      };
    });
  }, [artifacts, editedCodes, savedCodes]);

  useEffect(() => {
    setEditedCodes({});
    setSavedCodes({});
    setIsEditingCode(false);
    setRuntimeError(null);
    setDocFeedback(null);

    if (artifacts.length > 0) {
      const firstVisualIdx = artifacts.findIndex((a) => canOpenVisualTab(a));
      const targetIdx = firstVisualIdx !== -1 ? firstVisualIdx : 0;
      setSelectedIndex(targetIdx);
      setActiveTab(canOpenVisualTab(artifacts[targetIdx]) ? 'preview' : 'code');
    } else if (modifiedFiles.length > 0) {
      setActiveTab('files');
    }
  }, [artifacts, modifiedFiles.length]);

  useEffect(() => {
    const handleSandboxMessage = (event) => {
      if (event.data && event.data.source === 'xerif-sandbox' && event.data.type === 'runtime-error') {
        setRuntimeError(event.data.message);
      }
    };
    window.addEventListener('message', handleSandboxMessage);
    return () => window.removeEventListener('message', handleSandboxMessage);
  }, []);

  const currentArtifact = resolvedArtifacts[selectedIndex] ? resolvedArtifacts[selectedIndex] : null;
  const isPdf = isPdfArtifact(currentArtifact);
  const isDocx = isDocxArtifact(currentArtifact);
  const isDocumentFile = isPdf ? true : isDocx;
  const isWebPreview = detectWebPreviewable(currentArtifact);
  const hasVisualTab = canOpenVisualTab(currentArtifact);

  // الاستخراج التلقائي للنص إذا كان المستند ثنائياً ومحتواه النصي غير محمّل بعد
  useEffect(() => {
    if (!isOpen || activeTab !== 'code' || !currentArtifact || !isDocumentFile) return;
    if (currentArtifact.code && currentArtifact.code.trim().length > 0) return;
    if (!currentArtifact.filePath || isExtractingText) return;

    let cancelled = false;
    setIsExtractingText(true);
    extractWorkspaceDocumentText(currentArtifact.filePath)
      .then((res) => {
        if (!cancelled && res && res.content) {
          setSavedCodes((prev) => ({ ...prev, [selectedIndex]: res.content }));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setDocFeedback({ type: 'error', text: err.message });
        }
      })
      .finally(() => {
        if (!cancelled) setIsExtractingText(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, activeTab, currentArtifact, isDocumentFile, selectedIndex, isExtractingText]);

  if (!isOpen) return null;

  const hasUnsavedChanges =
    editedCodes[selectedIndex] !== undefined &&
    editedCodes[selectedIndex] !== (savedCodes[selectedIndex] !== undefined ? savedCodes[selectedIndex] : artifacts[selectedIndex]?.code);

  const workspaceFileUrl =
    currentArtifact && currentArtifact.filePath
      ? `${BACKEND_URL}/api/workspace/file?path=${encodeURIComponent(currentArtifact.filePath)}&v=${reloadKey}`
      : '';
  const workspaceDownloadUrl =
    currentArtifact && currentArtifact.filePath
      ? `${BACKEND_URL}/api/workspace/file?path=${encodeURIComponent(currentArtifact.filePath)}&download=1&v=${reloadKey}`
      : '';

  const sandboxHtml = useMemo(() => {
    if (!currentArtifact || !isWebPreview) return '';
    return buildSandboxDocument(currentArtifact, resolvedArtifacts);
  }, [currentArtifact, isWebPreview, resolvedArtifacts]);

  const handleCopyCode = async () => {
    if (!currentArtifact || !currentArtifact.code) return;
    await navigator.clipboard.writeText(currentArtifact.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadArtifact = () => {
    if (!currentArtifact) return;

    if (isDocumentFile && workspaceDownloadUrl) {
      const a = document.createElement('a');
      a.href = workspaceDownloadUrl;
      const fallbackName = isPdf ? 'document.pdf' : 'document.docx';
      a.download = currentArtifact.title ? currentArtifact.title : fallbackName;
      a.click();
      return;
    }

    const content = isWebPreview && activeTab === 'preview' ? sandboxHtml : currentArtifact.code;
    const mime =
      isWebPreview && activeTab === 'preview' ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentArtifact.title ? currentArtifact.title : `artifact_${selectedIndex + 1}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenExternalTab = () => {
    if (isPdf && workspaceFileUrl) {
      window.open(workspaceFileUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (!sandboxHtml) return;
    const blob = new Blob([sandboxHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleReloadPreview = () => {
    setRuntimeError(null);
    setReloadKey((k) => k + 1);
  };

  // إعادة بناء ملف PDF أو Word على القرص انطلاقاً من المحتوى النصي المعدّل
  const handleRebuildDocument = async () => {
    if (!currentArtifact || !currentArtifact.filePath || isRebuildingDoc) return;
    const updatedMarkdown = currentArtifact.code ? currentArtifact.code : '';
    if (!updatedMarkdown.trim()) {
      setDocFeedback({ type: 'error', text: 'لا يمكن حفظ مستند فارغ.' });
      return;
    }

    setIsRebuildingDoc(true);
    setDocFeedback(null);
    try {
      const targetFormat = isPdf ? 'pdf' : 'docx';
      await rebuildWorkspaceDocument({
        filePath: currentArtifact.filePath,
        content: updatedMarkdown,
        format: targetFormat,
      });

      setSavedCodes((prev) => ({ ...prev, [selectedIndex]: updatedMarkdown }));
      setEditedCodes((prev) => {
        const copy = { ...prev };
        delete copy[selectedIndex];
        return copy;
      });
      setIsEditingCode(false);
      setReloadKey((k) => k + 1);
      setActiveTab('preview');
      setDocFeedback({
        type: 'success',
        text: `تم تحديث ملف ${targetFormat.toUpperCase()} بنجاح وعرض النسخة الجديدة.`,
      });
      setTimeout(() => setDocFeedback(null), 3500);
    } catch (err) {
      setDocFeedback({ type: 'error', text: err.message });
    } finally {
      setIsRebuildingDoc(false);
    }
  };

  // إدراج تنسيق Markdown سريع عند موضع المؤشر
  const insertMarkdownSyntax = (prefix, suffix = '') => {
    const el = editorTextareaRef.current;
    const currentText = currentArtifact && currentArtifact.code ? currentArtifact.code : '';
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = currentText.slice(start, end);
    const replacement = `${prefix}${selected}${suffix}`;
    const nextValue = currentText.slice(0, start) + replacement + currentText.slice(end);

    setEditedCodes((prev) => ({ ...prev, [selectedIndex]: nextValue }));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  };

  // تعديل المحتوى النصي للمستند بمساعدة الذكاء الاصطناعي
  const handleAiDocumentEdit = async (e) => {
    e.preventDefault();
    if (!aiEditPrompt.trim() || isAiRewriting || !currentArtifact) return;

    setIsAiRewriting(true);
    setDocFeedback(null);
    try {
      const instruction = `عدّل محتوى مستند Markdown التالي وفق التعليمات المطلوبة بدقة، وأعد إخراج كامل نص Markdown المعدّل فقط دون أي مقدمات أو شروحات إضافية:\n\n[التعليمات]: ${aiEditPrompt}\n\n[المستند الحالي]:\n${currentArtifact.code}`;
      const res = await enhanceUserPrompt(instruction, 'doc-studio-editor');
      if (res && res.success && res.enhancedPrompt) {
        setEditedCodes((prev) => ({ ...prev, [selectedIndex]: res.enhancedPrompt }));
        setAiEditPrompt('');
        setDocFeedback({
          type: 'success',
          text: 'تم تطبيق التعديل الذكي على النص. اضغط «حفظ وتحديث المستند» لاعتماده.',
        });
      }
    } catch (err) {
      setDocFeedback({ type: 'error', text: err.message });
    } finally {
      setIsAiRewriting(false);
    }
  };

  const viewportWidths = {
    desktop: 'w-full',
    tablet: 'w-[768px] max-w-full shadow-2xl border-x border-obsidian-700',
    mobile: 'w-[390px] max-w-full shadow-2xl border-x border-obsidian-700',
  };

  const codeLines = useMemo(() => {
    const text = currentArtifact && currentArtifact.code ? currentArtifact.code : '';
    return text.split('\n');
  }, [currentArtifact]);

  const canShowSourceTab = currentArtifact
    ? Boolean(currentArtifact.code) ? true : isDocumentFile
    : false;

  return (
    <aside
      className={`h-full border-s border-obsidian-800 bg-obsidian-950 flex flex-col shrink-0 transition-all duration-300 z-20 ${
        isExpanded ? 'w-[74vw] max-w-5xl' : 'w-[460px] xl:w-[560px] max-w-full'
      }`}
    >
      {/* 1. الشريط العلوي لاستوديو الأكواد والمستندات */}
      <div className="h-14 px-4 border-b border-obsidian-800 bg-obsidian-900/90 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
            {isDocumentFile ? (
              <FileText className="w-4 h-4 text-emerald-400" />
            ) : (
              <Code2 className="w-4 h-4 text-cyan-400" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">
              {isDocumentFile ? 'استوديو المستندات والمعاينة' : 'استوديو الأكواد والمعاينة الحية'}
            </div>
            {currentArtifact && currentArtifact.filePath && (
              <div dir="ltr" className="text-[10px] font-mono text-slate-400 truncate">
                {currentArtifact.filePath}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400 hover:text-white transition"
            title={isExpanded ? 'تصغير اللوحة' : 'توسيع اللوحة'}
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 transition"
            title="إغلاق الاستوديو"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. شريط اختيار الملفات/المخرجات في الجلسة */}
      {resolvedArtifacts.length > 0 && (
        <div className="px-3 py-2 border-b border-obsidian-800/80 bg-obsidian-900/50 flex items-center gap-1.5 overflow-x-auto">
          {resolvedArtifacts.map((art, idx) => {
            const isSelected = idx === selectedIndex && activeTab !== 'files';
            const visualBadge = canOpenVisualTab(art);
            const docBadge = isPdfArtifact(art) ? true : isDocxArtifact(art);

            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSelectedIndex(idx);
                  setRuntimeError(null);
                  setDocFeedback(null);
                  setActiveTab(visualBadge ? 'preview' : 'code');
                }}
                dir="ltr"
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono flex items-center gap-1.5 shrink-0 border transition ${
                  isSelected
                    ? 'bg-cyan-500/15 text-cyan-200 border-cyan-500/40 font-semibold'
                    : 'bg-obsidian-900/80 text-slate-400 border-obsidian-800 hover:text-slate-200'
                }`}
              >
                {docBadge ? (
                  <FileText className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <FileCode2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                )}
                <span className="truncate max-w-[160px]">
                  {art.title ? art.title : `artifact_${idx + 1}`}
                </span>
                {visualBadge && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" title="قابل للمعاينة" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* 3. شريط التبويب والأدوات */}
      <div className="px-3 py-2 border-b border-obsidian-800 bg-obsidian-950 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-obsidian-900 p-1 rounded-xl border border-obsidian-800">
          <button
            type="button"
            disabled={!hasVisualTab}
            onClick={() => setActiveTab('preview')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'preview' && hasVisualTab
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white disabled:opacity-35 disabled:pointer-events-none'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{isDocumentFile ? 'المستند' : 'معاينة حية'}</span>
          </button>

          <button
            type="button"
            disabled={!canShowSourceTab}
            onClick={() => setActiveTab('code')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'code'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white disabled:opacity-35'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>{isDocumentFile ? 'المحتوى النصي' : 'الكود'}</span>
          </button>

          {modifiedFiles.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('files')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'files'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>الملفات ({modifiedFiles.length})</span>
            </button>
          )}
        </div>

        {/* أدوات السياق */}
        {activeTab === 'preview' && hasVisualTab && (
          <div className="flex items-center gap-1">
            {isWebPreview && (
              <div className="hidden sm:flex items-center bg-obsidian-900 p-0.5 rounded-lg border border-obsidian-800">
                <button
                  type="button"
                  onClick={() => setViewport('desktop')}
                  className={`p-1.5 rounded-md transition ${
                    viewport === 'desktop' ? 'bg-obsidian-800 text-cyan-300' : 'text-slate-400 hover:text-white'
                  }`}
                  title="سطح المكتب (100%)"
                >
                  <Monitor className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('tablet')}
                  className={`p-1.5 rounded-md transition ${
                    viewport === 'tablet' ? 'bg-obsidian-800 text-cyan-300' : 'text-slate-400 hover:text-white'
                  }`}
                  title="جهاز لوحي (768px)"
                >
                  <Tablet className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('mobile')}
                  className={`p-1.5 rounded-md transition ${
                    viewport === 'mobile' ? 'bg-obsidian-800 text-cyan-300' : 'text-slate-400 hover:text-white'
                  }`}
                  title="هاتف ذكي (390px)"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {(isWebPreview || isDocumentFile) && (
              <button
                type="button"
                onClick={handleReloadPreview}
                className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-800 text-slate-300 transition"
                title="تحديث المعاينة"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}

            {(isWebPreview || isPdf) && (
              <button
                type="button"
                onClick={handleOpenExternalTab}
                className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-800 text-cyan-300 transition"
                title="فتح في تبويب متصفح مستقل"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}

            {isDocumentFile && (
              <button
                type="button"
                onClick={handleDownloadArtifact}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                title="تحميل الملف"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تحميل {isPdf ? 'PDF' : 'DOCX'}</span>
              </button>
            )}
          </div>
        )}

        {activeTab === 'code' && currentArtifact && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsEditingCode(!isEditingCode)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 transition ${
                isEditingCode
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                  : 'bg-obsidian-900 border-obsidian-800 text-slate-300 hover:text-white'
              }`}
              title="تعديل النص وإعادة بناء المستند"
            >
              <Pencil className="w-3 h-3" />
              <span>{isEditingCode ? 'معاينة النص' : 'تعديل المحتوى'}</span>
            </button>

            {isDocumentFile && (isEditingCode || hasUnsavedChanges) && (
              <button
                type="button"
                disabled={isRebuildingDoc}
                onClick={handleRebuildDocument}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-sm transition"
                title="إعادة توليد ملف PDF أو Word بالتعديلات الجديدة"
              >
                {isRebuildingDoc ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Save className="w-3 h-3" />
                )}
                <span>حفظ وتحديث {isPdf ? 'PDF' : 'DOCX'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyCode}
              className="px-2 py-1 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-800 text-slate-300 text-[11px] flex items-center gap-1 transition"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'نُسخ' : 'نسخ'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadArtifact}
              className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-800 text-cyan-300 transition"
              title="تحميل الملف"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* إشعار حالة التحديث أو الخطأ */}
      {docFeedback && (
        <div
          className={`px-3.5 py-2 text-xs flex items-center justify-between border-b ${
            docFeedback.type === 'error'
              ? 'bg-rose-950/80 border-rose-700/50 text-rose-200'
              : 'bg-emerald-950/80 border-emerald-700/50 text-emerald-200'
          }`}
        >
          <span>{docFeedback.text}</span>
          <button
            type="button"
            onClick={() => setDocFeedback(null)}
            className="text-slate-400 hover:text-white"
          >
            ×
          </button>
        </div>
      )}

      {/* 4. منطقة العرض الرئيسية */}
      <div className="flex-1 overflow-hidden flex flex-col bg-[#080b12]">
        {!currentArtifact && activeTab !== 'files' ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 space-y-2">
            <Code2 className="w-10 h-10 text-slate-600" />
            <div className="text-sm font-semibold text-slate-300">لا توجد مخرجات محددة حالياً</div>
            <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
              اطلب من الوكيل بناء تطبيق ويب أو إنشاء تقرير PDF أو مستند Word وسيظهر هنا فوراً.
            </p>
          </div>
        ) : activeTab === 'preview' && isPdf ? (
          <div className="flex-1 flex flex-col overflow-hidden bg-[#1e2430]">
            <iframe
              key={`${selectedIndex}-${reloadKey}`}
              title={currentArtifact.title ? currentArtifact.title : 'PDF Preview'}
              src={`${workspaceFileUrl}#toolbar=1&navpanes=0`}
              className="w-full h-full border-0"
            />
          </div>
        ) : activeTab === 'preview' && isDocx ? (
          <div className="flex-1 flex flex-col overflow-hidden bg-[#131824]">
            <DocxViewer
              key={`${selectedIndex}-${reloadKey}`}
              previewUrl={workspaceFileUrl}
              fileName={currentArtifact.title}
              onDownload={handleDownloadArtifact}
            />
          </div>
        ) : activeTab === 'preview' && isWebPreview ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-auto flex justify-center bg-[#060911]">
              <iframe
                key={`${selectedIndex}-${reloadKey}`}
                title={currentArtifact.title ? currentArtifact.title : 'Live Sandbox Preview'}
                srcDoc={sandboxHtml}
                sandbox="allow-scripts allow-forms allow-modals allow-popups"
                className={`h-full bg-white transition-all duration-200 ${viewportWidths[viewport]}`}
              />
            </div>

            {runtimeError && (
              <div
                dir="ltr"
                className="px-3.5 py-2 bg-rose-950/90 border-t border-rose-500/40 text-rose-200 text-xs font-mono flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 truncate">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="truncate">{runtimeError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRuntimeError(null)}
                  className="text-rose-300 hover:text-white shrink-0"
                >
                  ×
                </button>
              </div>
            )}
          </div>
        ) : activeTab === 'files' ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>مسار العمل النشط:</span>
              <code dir="ltr" className="font-mono text-[11px] text-cyan-300">
                {workspacePath}
              </code>
            </div>

            <div className="space-y-2">
              {modifiedFiles.map((filePath, idx) => {
                const matchingIdx = resolvedArtifacts.findIndex((a) => a.filePath === filePath);
                return (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-obsidian-900 border border-obsidian-800 flex items-center justify-between gap-2"
                  >
                    <div dir="ltr" className="font-mono text-xs text-slate-200 truncate">
                      {filePath}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {matchingIdx !== -1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedIndex(matchingIdx);
                            setActiveTab(canOpenVisualTab(resolvedArtifacts[matchingIdx]) ? 'preview' : 'code');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-[11px] font-semibold transition"
                        >
                          فتح
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(filePath);
                          setCopiedPath(filePath);
                          setTimeout(() => setCopiedPath(''), 1500);
                        }}
                        className="p-1.5 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-slate-400 hover:text-white transition"
                        title="نسخ المسار"
                      >
                        {copiedPath === filePath ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* عرض أو تحرير الكود المصدري أو المحتوى النصي للمستند */
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* شريط أدوات التنسيق السريع + التعديل بالذكاء الاصطناعي للمستندات */}
            {isEditingCode && isDocumentFile && (
              <div className="p-2.5 border-b border-obsidian-800 bg-obsidian-900/90 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => insertMarkdownSyntax('## ', '')}
                      className="p-1.5 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 hover:text-cyan-300 transition"
                      title="إدراج عنوان فرعي"
                    >
                      <Heading2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertMarkdownSyntax('**', '**')}
                      className="p-1.5 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 hover:text-cyan-300 transition"
                      title="نص عريض"
                    >
                      <Bold className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertMarkdownSyntax('- ', '')}
                      className="p-1.5 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 hover:text-cyan-300 transition"
                      title="نقطة قائمة"
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        insertMarkdownSyntax(
                          '\n| البند | التفاصيل |\n| --- | --- |\n| عنصر 1 | وصف |\n',
                          ''
                        )
                      }
                      className="p-1.5 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 hover:text-cyan-300 transition"
                      title="إدراج جدول"
                    >
                      <Table className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="text-[11px] text-slate-400">
                    صيغة Markdown — تُحوَّل تلقائياً إلى {isPdf ? 'PDF' : 'Word'}
                  </span>
                </div>

                {/* شريط التعديل الذكي بالذكاء الاصطناعي */}
                <form onSubmit={handleAiDocumentEdit} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    dir="auto"
                    value={aiEditPrompt}
                    onChange={(e) => setAiEditPrompt(e.target.value)}
                    placeholder="اطلب تعديلاً ذكياً على النص (مثلاً: أضف خاتمة أو وسّع الجدول)..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-obsidian-950 border border-obsidian-700 focus:border-cyan-500 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!aiEditPrompt.trim() || isAiRewriting}
                    className="px-2.5 py-1.5 rounded-lg bg-cyan-600/25 hover:bg-cyan-600/40 border border-cyan-500/40 text-cyan-200 text-xs font-semibold flex items-center gap-1 disabled:opacity-40 transition shrink-0"
                  >
                    {isAiRewriting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>تعديل ذكي</span>
                  </button>
                </form>
              </div>
            )}

            {isExtractingText ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-2 text-xs text-slate-300">
                <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
                <span>جاري استخراج المحتوى النصي من المستند...</span>
              </div>
            ) : isEditingCode ? (
              <textarea
                ref={editorTextareaRef}
                dir={isDocumentFile ? 'auto' : 'ltr'}
                value={currentArtifact.code}
                onChange={(e) =>
                  setEditedCodes((prev) => ({
                    ...prev,
                    [selectedIndex]: e.target.value,
                  }))
                }
                spellCheck={false}
                placeholder="اكتب أو عدّل محتوى المستند بصيغة Markdown هنا..."
                className={`flex-1 w-full p-4 bg-[#080b12] text-slate-100 focus:outline-none resize-none leading-[1.75] ${
                  isDocumentFile ? 'text-sm font-sans' : 'text-[13px] font-mono'
                }`}
              />
            ) : (
              <div
                dir={isDocumentFile ? 'auto' : 'ltr'}
                className="flex-1 overflow-auto font-mono text-[13px] leading-[1.65]"
              >
                <table className="w-full border-collapse">
                  <tbody>
                    {codeLines.map((line, i) => (
                      <tr key={i} className="hover:bg-obsidian-900/60">
                        <td
                          dir="ltr"
                          className="select-none px-3 py-0.5 text-center text-[11px] text-slate-600 w-12 align-top"
                        >
                          {i + 1}
                        </td>
                        <td
                          dir={isDocumentFile ? 'auto' : 'ltr'}
                          className="px-3 py-0.5 text-slate-200 whitespace-pre-wrap break-words"
                        >
                          {line ? line : ' '}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}