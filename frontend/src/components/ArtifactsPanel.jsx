'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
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
  Columns2,
  Terminal,
  Wrench,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import {
  API_BASE,
  rebuildWorkspaceDocument,
  extractWorkspaceDocumentText,
  saveWorkspaceFile,
  readWorkspaceFileText,
  enhanceUserPrompt,
} from '../lib/api';
import DocxViewer from './DocxViewer';

const BACKEND_URL = API_BASE ? String(API_BASE).replace(/\/$/, '') : 'http://localhost:5050';
const WEB_PREVIEW_LANGS = new Set(['html', 'htm', 'svg', 'jsx', 'tsx', 'react']);

function stripMarkdownFences(rawText) {
  if (!rawText) return '';
  let cleaned = String(rawText).trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```[a-zA-Z0-9_-]*\r?\n/, '').replace(/\r?\n```$/, '');
  }
  return cleaned.trim();
}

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

  const sandboxBridgeScript = `
    <script>
      (function() {
        function sendToParent(payload) {
          try {
            window.parent.postMessage(Object.assign({ source: 'xerif-sandbox' }, payload), '*');
          } catch (e) {}
        }
        window.onerror = function(msg, url, line) {
          sendToParent({
            type: 'runtime-error',
            message: String(msg) + (line ? ' (Line ' + line + ')' : '')
          });
          return false;
        };
        window.addEventListener('unhandledrejection', function(e) {
          var reasonText = e.reason && e.reason.message ? e.reason.message : String(e.reason);
          sendToParent({
            type: 'runtime-error',
            message: 'Unhandled Promise Rejection: ' + reasonText
          });
        });
        ['log', 'warn', 'error'].forEach(function(level) {
          var orig = console[level];
          console[level] = function() {
            var args = Array.prototype.slice.call(arguments).map(function(item) {
              if (typeof item === 'object') {
                try { return JSON.stringify(item); } catch (e) { return String(item); }
              }
              return String(item);
            });
            sendToParent({
              type: 'console',
              level: level,
              message: args.join(' '),
              time: new Date().toLocaleTimeString()
            });
            if (level === 'error') {
              sendToParent({ type: 'runtime-error', message: args.join(' ') });
            }
            if (orig) orig.apply(console, arguments);
          };
        });
      })();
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
  ${sandboxBridgeScript}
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
  <script src="[https://cdn.tailwindcss.com](https://cdn.tailwindcss.com)"></script>
  <script crossorigin src="[https://unpkg.com/react@18/umd/react.development.js](https://unpkg.com/react@18/umd/react.development.js)"></script>
  <script crossorigin src="[https://unpkg.com/react-dom@18/umd/react-dom.development.js](https://unpkg.com/react-dom@18/umd/react-dom.development.js)"></script>
  <script src="[https://unpkg.com/@babel/standalone/babel.min.js](https://unpkg.com/@babel/standalone/babel.min.js)"></script>
  <style>
    body { margin: 0; background: #0b0f19; color: #f1f5f9; font-family: system-ui, sans-serif; }
  </style>
  ${sandboxBridgeScript}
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

  const headInjection = `${sandboxBridgeScript}${siblingCss ? `\n<style id="xerif-bundled-css">\n${siblingCss}\n</style>` : ''}`;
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
  const [extraArtifacts, setExtraArtifacts] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeTab, setActiveTab] = useState('preview');
  const [viewport, setViewport] = useState('desktop');
  const [isExpanded, setIsExpanded] = useState(false);

  const [isEditingCode, setIsEditingCode] = useState(false);
  const [editedCodes, setEditedCodes] = useState({});
  const [savedCodes, setSavedCodes] = useState({});
  const [debouncedState, setDebouncedState] = useState({ index: -1, code: '' });

  const [isSavingFile, setIsSavingFile] = useState(false);
  const [isExtractingText, setIsExtractingText] = useState(false);
  const [openingFilePath, setOpeningFilePath] = useState('');
  const [studioFeedback, setStudioFeedback] = useState(null);

  const [aiEditPrompt, setAiEditPrompt] = useState('');
  const [isAiRewriting, setIsAiRewriting] = useState(false);
  const [isAutoFixingError, setIsAutoFixingError] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copiedPath, setCopiedPath] = useState('');
  const [runtimeError, setRuntimeError] = useState(null);
  const [consoleLogs, setConsoleLogs] = useState([]);
  const [showConsole, setShowConsole] = useState(false);

  const editorTextareaRef = useRef(null);
  const syncedPathsRef = useRef({});

  const combinedBaseArtifacts = useMemo(() => {
    return [...artifacts, ...extraArtifacts];
  }, [artifacts, extraArtifacts]);

  const resolvedArtifacts = useMemo(() => {
    return combinedBaseArtifacts.map((art, idx) => {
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
  }, [combinedBaseArtifacts, editedCodes, savedCodes]);

  useEffect(() => {
    syncedPathsRef.current = {};
    setExtraArtifacts([]);
    setEditedCodes({});
    setSavedCodes({});
    setIsEditingCode(false);
    setRuntimeError(null);
    setConsoleLogs([]);
    setStudioFeedback(null);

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
      if (!event.data || event.data.source !== 'xerif-sandbox') return;
      if (event.data.type === 'runtime-error') {
        setRuntimeError(event.data.message);
      } else if (event.data.type === 'console') {
        setConsoleLogs((prev) => [
          ...prev.slice(-49),
          {
            level: event.data.level,
            message: event.data.message,
            time: event.data.time,
          },
        ]);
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

  // تحديث مؤجل (Debounce) مرتبط برقم الملف النشط لمنع تداخل المعاينات
  useEffect(() => {
    const liveCode = currentArtifact && currentArtifact.code ? currentArtifact.code : '';
    if (debouncedState.index !== selectedIndex) {
      setDebouncedState({ index: selectedIndex, code: liveCode });
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedState({ index: selectedIndex, code: liveCode });
    }, 450);
    return () => clearTimeout(timer);
  }, [currentArtifact, selectedIndex, debouncedState.index]);

  // مزامنة المحتوى الفعلي من القرص الصلب تلقائياً عند فتح الاستوديو أو بعد تحديث الصفحة (F5)
  useEffect(() => {
    if (!isOpen || !currentArtifact || !currentArtifact.filePath) return;
    if (editedCodes[selectedIndex] !== undefined) return;

    const syncKey = `${selectedIndex}:${currentArtifact.filePath}:${reloadKey}`;
    if (syncedPathsRef.current[syncKey]) return;

    syncedPathsRef.current[syncKey] = true;
    let cancelled = false;

    if (isDocumentFile) {
      if (activeTab === 'code') {
        setIsExtractingText(true);
      }
      extractWorkspaceDocumentText(currentArtifact.filePath)
        .then((res) => {
          if (!cancelled && res && typeof res.content === 'string') {
            setSavedCodes((prev) => ({ ...prev, [selectedIndex]: res.content }));
          }
        })
        .catch((err) => {
          delete syncedPathsRef.current[syncKey];
          if (!cancelled && activeTab === 'code') {
            setStudioFeedback({ type: 'error', text: err.message });
          }
        })
        .finally(() => {
          if (!cancelled) setIsExtractingText(false);
        });
    } else {
      readWorkspaceFileText(currentArtifact.filePath)
        .then((res) => {
          if (!cancelled && res && typeof res.content === 'string') {
            setSavedCodes((prev) => ({ ...prev, [selectedIndex]: res.content }));
          }
        })
        .catch(() => {
          delete syncedPathsRef.current[syncKey];
        });
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen, activeTab, currentArtifact, isDocumentFile, selectedIndex, reloadKey, editedCodes]);

  const baseCodeForCurrent =
    savedCodes[selectedIndex] !== undefined
      ? savedCodes[selectedIndex]
      : combinedBaseArtifacts[selectedIndex]
      ? combinedBaseArtifacts[selectedIndex].code
      : '';

  const hasUnsavedChanges =
    editedCodes[selectedIndex] !== undefined && editedCodes[selectedIndex] !== baseCodeForCurrent;

  // تحذير المتصفح عند محاولة تحديث الصفحة مع وجود تعديلات غير محفوظة
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // حفظ المستند أو الكود على القرص الصلب
  const handlePersistChanges = useCallback(async () => {
    if (!currentArtifact || isSavingFile) return;
    const latestContent = currentArtifact.code ? currentArtifact.code : '';

    if (!currentArtifact.filePath) {
      setSavedCodes((prev) => ({ ...prev, [selectedIndex]: latestContent }));
      setEditedCodes((prev) => {
        const copy = { ...prev };
        delete copy[selectedIndex];
        return copy;
      });
      setIsEditingCode(false);
      setStudioFeedback({
        type: 'success',
        text: 'تم اعتماد التعديل في المعاينة الحية.',
      });
      setTimeout(() => setStudioFeedback(null), 2500);
      return;
    }

    setIsSavingFile(true);
    setStudioFeedback(null);
    try {
      if (isDocumentFile) {
        if (!latestContent.trim()) {
          throw new Error('لا يمكن حفظ مستند فارغ.');
        }
        const targetFormat = isPdf ? 'pdf' : 'docx';
        await rebuildWorkspaceDocument({
          filePath: currentArtifact.filePath,
          content: latestContent,
          format: targetFormat,
        });
        setActiveTab('preview');
        setStudioFeedback({
          type: 'success',
          text: `تم تحديث ملف ${targetFormat.toUpperCase()} على القرص وعرض النسخة الجديدة.`,
        });
      } else {
        await saveWorkspaceFile({
          filePath: currentArtifact.filePath,
          content: latestContent,
        });
        setStudioFeedback({
          type: 'success',
          text: `تم حفظ التعديلات في ${currentArtifact.title ? currentArtifact.title : 'الملف'} بنجاح.`,
        });
      }

      const nextReload = reloadKey + 1;
      const nextSyncKey = `${selectedIndex}:${currentArtifact.filePath}:${nextReload}`;
      syncedPathsRef.current[nextSyncKey] = true;

      setSavedCodes((prev) => ({ ...prev, [selectedIndex]: latestContent }));
      setEditedCodes((prev) => {
        const copy = { ...prev };
        delete copy[selectedIndex];
        return copy;
      });
      setIsEditingCode(false);
      setReloadKey(nextReload);
      setTimeout(() => setStudioFeedback(null), 3200);
    } catch (err) {
      setStudioFeedback({ type: 'error', text: err.message });
    } finally {
      setIsSavingFile(false);
    }
  }, [currentArtifact, isSavingFile, selectedIndex, isDocumentFile, isPdf, reloadKey]);

  // التراجع عن التعديلات غير المحفوظة
  const handleDiscardChanges = () => {
    setEditedCodes((prev) => {
      const copy = { ...prev };
      delete copy[selectedIndex];
      return copy;
    });
    setStudioFeedback({
      type: 'success',
      text: 'تم التراجع واستعادة آخر نسخة محفوظة.',
    });
    setTimeout(() => setStudioFeedback(null), 2000);
  };

  // اختصار Ctrl + S / Cmd + S للحفظ السريع
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        if (isEditingCode || hasUnsavedChanges) {
          e.preventDefault();
          handlePersistChanges();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isEditingCode, hasUnsavedChanges, handlePersistChanges]);

  const sandboxHtml = useMemo(() => {
    if (!currentArtifact || !isWebPreview) return '';
    const activePreviewCode =
      debouncedState.index === selectedIndex && debouncedState.code
        ? debouncedState.code
        : currentArtifact.code;
    const previewArtifact = {
      ...currentArtifact,
      code: activePreviewCode,
    };
    return buildSandboxDocument(previewArtifact, resolvedArtifacts);
  }, [currentArtifact, isWebPreview, debouncedState, selectedIndex, resolvedArtifacts]);

  if (!isOpen) return null;

  const workspaceFileUrl =
    currentArtifact && currentArtifact.filePath
      ? `${BACKEND_URL}/api/workspace/file?path=${encodeURIComponent(currentArtifact.filePath)}&v=${reloadKey}`
      : '';
  const workspaceDownloadUrl =
    currentArtifact && currentArtifact.filePath
      ? `${BACKEND_URL}/api/workspace/file?path=${encodeURIComponent(currentArtifact.filePath)}&download=1&v=${reloadKey}`
      : '';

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
    setConsoleLogs([]);
    setReloadKey((k) => k + 1);
  };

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

  // تعديل المحتوى النصي أو الكود البرمجي بمساعدة الذكاء الاصطناعي
  const handleAiEditSubmit = async (e) => {
    e.preventDefault();
    if (!aiEditPrompt.trim() || isAiRewriting || !currentArtifact) return;

    setIsAiRewriting(true);
    setStudioFeedback(null);
    try {
      const instruction = isDocumentFile
        ? `عدّل محتوى مستند Markdown التالي وفق التعليمات المطلوبة بدقة، وأعد إخراج كامل نص Markdown المعدّل فقط دون أي مقدمات أو شروحات إضافية:\n\n[التعليمات]: ${aiEditPrompt}\n\n[المستند الحالي]:\n${currentArtifact.code}`
        : `Modify the following ${currentArtifact.language ? currentArtifact.language : 'code'} file according to the instructions below. Return ONLY the complete, valid updated raw code with NO markdown backtick fences and NO explanations:\n\n[Instructions]: ${aiEditPrompt}\n\n[Current Code]:\n${currentArtifact.code}`;

      const res = await enhanceUserPrompt(instruction, 'studio-inline-editor');
      if (res && res.success && res.enhancedPrompt) {
        const cleanOutput = isDocumentFile
          ? res.enhancedPrompt.trim()
          : stripMarkdownFences(res.enhancedPrompt);

        setEditedCodes((prev) => ({ ...prev, [selectedIndex]: cleanOutput }));
        setAiEditPrompt('');
        setRuntimeError(null);
        setStudioFeedback({
          type: 'success',
          text: isDocumentFile
            ? 'تم تطبيق التعديل الذكي. اضغط «حفظ وتحديث» لاعتماده في المستند.'
            : 'تم تحديث الكود بالذكاء الاصطناعي ومعاينته حياً. اضغط «حفظ الملف» لتثبيته على القرص.',
        });
      }
    } catch (err) {
      setStudioFeedback({ type: 'error', text: err.message });
    } finally {
      setIsAiRewriting(false);
    }
  };

  // إصلاح ذاتي للأخطاء البرمجية المكتشفة في المعاينة الحية
  const handleAutoFixRuntimeError = async () => {
    if (!runtimeError || !currentArtifact || isAutoFixingError) return;

    setIsAutoFixingError(true);
    setStudioFeedback(null);
    try {
      const fixInstruction = `Fix the following runtime error in this ${
        currentArtifact.language ? currentArtifact.language : 'code'
      } file. Return ONLY the complete, fixed raw code without markdown backticks or explanations.\n\n[Runtime Error]: ${runtimeError}\n\n[Code]:\n${currentArtifact.code}`;

      const res = await enhanceUserPrompt(fixInstruction, 'studio-autofix');
      if (res && res.success && res.enhancedPrompt) {
        const fixedCode = stripMarkdownFences(res.enhancedPrompt);
        setEditedCodes((prev) => ({ ...prev, [selectedIndex]: fixedCode }));
        setRuntimeError(null);
        setReloadKey((k) => k + 1);
        setStudioFeedback({
          type: 'success',
          text: 'تم إصلاح الخطأ البرمجي تلقائياً وتحديث المعاينة الحية.',
        });
      }
    } catch (err) {
      setStudioFeedback({ type: 'error', text: err.message });
    } finally {
      setIsAutoFixingError(false);
    }
  };

  // فتح أي ملف من قائمة الملفات في الاستوديو
  const handleOpenWorkspaceFile = async (filePath) => {
    const existingIdx = resolvedArtifacts.findIndex((a) => a.filePath === filePath);
    if (existingIdx !== -1) {
      setSelectedIndex(existingIdx);
      setActiveTab(canOpenVisualTab(resolvedArtifacts[existingIdx]) ? 'preview' : 'code');
      return;
    }

    setOpeningFilePath(filePath);
    setStudioFeedback(null);
    try {
      const fileName = filePath.split(/[/\\]/).pop() || 'file.txt';
      const ext = fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : 'txt';
      const isBinaryDoc = ext === 'pdf' || ext === 'docx' || ext === 'doc';

      let loadedContent = '';
      if (!isBinaryDoc) {
        const res = await readWorkspaceFileText(filePath);
        loadedContent = res && res.content ? res.content : '';
      }

      const newArtifact = {
        title: fileName,
        language: ext,
        filePath,
        code: loadedContent,
      };

      const nextIndex = resolvedArtifacts.length;
      setExtraArtifacts((prev) => [...prev, newArtifact]);
      setSelectedIndex(nextIndex);
      setActiveTab(canOpenVisualTab(newArtifact) ? 'preview' : 'code');
    } catch (err) {
      setStudioFeedback({ type: 'error', text: err.message });
    } finally {
      setOpeningFilePath('');
    }
  };

  const toggleSplitView = () => {
    if (activeTab === 'split') {
      setActiveTab('preview');
    } else {
      setIsExpanded(true);
      setIsEditingCode(true);
      setActiveTab('split');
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
    ? Boolean(currentArtifact.code)
      ? true
      : isDocumentFile
    : false;

  return (
    <aside
      className={`h-full border-s border-obsidian-800 bg-obsidian-950 flex flex-col shrink-0 transition-all duration-300 z-20 ${
        isExpanded ? 'w-[78vw] max-w-6xl' : 'w-[460px] xl:w-[560px] max-w-full'
      }`}
    >
      {/* 1. الشريط العلوي */}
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
            <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
              <span>{isDocumentFile ? 'استوديو المستندات والمعاينة' : 'استوديو الأكواد والمعاينة الحية'}</span>
              {hasUnsavedChanges && (
                <span
                  className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
                  title="توجد تعديلات غير محفوظة"
                />
              )}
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

      {/* 2. شريط اختيار الملفات/المخرجات */}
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
                  setStudioFeedback(null);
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

          {isWebPreview && (
            <button
              type="button"
              onClick={toggleSplitView}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'split'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="عرض الكود والمعاينة الحية جنباً إلى جنب"
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>مزدوج</span>
            </button>
          )}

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

        {/* أدوات المعاينة والتحرير */}
        <div className="flex items-center gap-1.5">
          {(activeTab === 'preview' || activeTab === 'split') && isWebPreview && (
            <>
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

              <button
                type="button"
                onClick={() => setShowConsole(!showConsole)}
                className={`px-2 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1 transition ${
                  showConsole
                    ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                    : 'bg-obsidian-900 border-obsidian-800 text-slate-400 hover:text-white'
                }`}
                title="سجل Console للمعاينة"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>{consoleLogs.length}</span>
              </button>
            </>
          )}

          {(activeTab === 'code' || activeTab === 'split') && currentArtifact && (
            <button
              type="button"
              onClick={() => setIsEditingCode(!isEditingCode)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 transition ${
                isEditingCode
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                  : 'bg-obsidian-900 border-obsidian-800 text-slate-300 hover:text-white'
              }`}
              title="تفعيل التحرير المباشر"
            >
              <Pencil className="w-3 h-3" />
              <span>{isEditingCode ? 'قراءة فقط' : 'تعديل'}</span>
            </button>
          )}

          {currentArtifact && hasUnsavedChanges && (
            <button
              type="button"
              onClick={handleDiscardChanges}
              className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-rose-500/15 border border-obsidian-800 text-slate-400 hover:text-rose-300 transition"
              title="تراجع عن التعديلات غير المحفوظة"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          {currentArtifact && (isEditingCode || hasUnsavedChanges) && (
            <button
              type="button"
              disabled={isSavingFile}
              onClick={handlePersistChanges}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-sm transition"
              title="حفظ التعديلات على القرص (Ctrl + S)"
            >
              {isSavingFile ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Save className="w-3 h-3" />
              )}
              <span>
                {isDocumentFile
                  ? `حفظ وتحديث ${isPdf ? 'PDF' : 'DOCX'}`
                  : currentArtifact.filePath
                  ? 'حفظ الملف'
                  : 'اعتماد'}
              </span>
            </button>
          )}

          {(isWebPreview || isDocumentFile) && activeTab !== 'files' && (
            <button
              type="button"
              onClick={handleReloadPreview}
              className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-800 text-slate-300 transition"
              title="تحديث ومزامنة من القرص"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          )}

          {(isWebPreview || isPdf) && activeTab !== 'files' && (
            <button
              type="button"
              onClick={handleOpenExternalTab}
              className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-800 text-cyan-300 transition"
              title="فتح في تبويب متصفح مستقل"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}

          {currentArtifact && activeTab !== 'files' && (
            <>
              <button
                type="button"
                onClick={handleCopyCode}
                className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-800 text-slate-300 transition"
                title="نسخ المحتوى"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={handleDownloadArtifact}
                className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-800 text-emerald-300 transition"
                title="تحميل الملف"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* إشعار حالة الحفظ أو التعديل الذكي */}
      {studioFeedback && (
        <div
          className={`px-3.5 py-2 text-xs flex items-center justify-between border-b ${
            studioFeedback.type === 'error'
              ? 'bg-rose-950/80 border-rose-700/50 text-rose-200'
              : 'bg-emerald-950/80 border-emerald-700/50 text-emerald-200'
          }`}
        >
          <span>{studioFeedback.text}</span>
          <button
            type="button"
            onClick={() => setStudioFeedback(null)}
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
              اطلب من الوكيل بناء واجهة ويب أو إنشاء تقرير PDF أو مستند Word وسيظهر هنا فوراً.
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
        ) : activeTab === 'files' ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>مسار العمل النشط:</span>
              <code dir="ltr" className="font-mono text-[11px] text-cyan-300">
                {workspacePath}
              </code>
            </div>

            <div className="space-y-2">
              {modifiedFiles.map((filePath, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-obsidian-900 border border-obsidian-800 flex items-center justify-between gap-2"
                >
                  <div dir="ltr" className="font-mono text-xs text-slate-200 truncate">
                    {filePath}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={openingFilePath === filePath}
                      onClick={() => handleOpenWorkspaceFile(filePath)}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-[11px] font-semibold flex items-center gap-1 transition"
                    >
                      {openingFilePath === filePath ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : null}
                      <span>فتح وتحرير</span>
                    </button>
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
              ))}
            </div>
          </div>
        ) : (
          /* منطقة تجمع بين الكود والمعاينة الحية (تبويب منفرد أو عرض مزدوج Split) */
          <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
            {/* القسم الأيمن/الأول: المحرر البرمجي أو النصي */}
            {(activeTab === 'code' || activeTab === 'split') && (
              <div
                className={`flex flex-col overflow-hidden ${
                  activeTab === 'split'
                    ? 'w-full lg:w-1/2 h-1/2 lg:h-full border-b lg:border-b-0 lg:border-e border-obsidian-800'
                    : 'flex-1 h-full'
                }`}
              >
                {/* شريط التعديل الذكي بالذكاء الاصطناعي + أدوات التنسيق */}
                {isEditingCode && (
                  <div className="p-2.5 border-b border-obsidian-800 bg-obsidian-900/90 space-y-2">
                    {isDocumentFile && (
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
                          Markdown → {isPdf ? 'PDF' : 'Word'}
                        </span>
                      </div>
                    )}

                    <form onSubmit={handleAiEditSubmit} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        dir="auto"
                        value={aiEditPrompt}
                        onChange={(e) => setAiEditPrompt(e.target.value)}
                        placeholder={
                          isDocumentFile
                            ? 'اطلب تعديلاً ذكياً على النص (مثلاً: أضف خاتمة أو وسّع الجدول)...'
                            : 'اطلب تعديلاً برمجياً ذكياً (مثلاً: أضف رسم بياني أو حسّن الألوان)...'
                        }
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
                    placeholder={
                      isDocumentFile
                        ? 'اكتب أو عدّل محتوى المستند بصيغة Markdown هنا...'
                        : 'اكتب أو عدّل الكود البرمجي هنا (Ctrl + S للحفظ)...'
                    }
                    className={`flex-1 w-full p-4 bg-[#080b12] text-slate-100 focus:outline-none resize-none leading-[1.7] ${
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

            {/* القسم الثاني: المعاينة الحية للويب + وحدة Console + الإصلاح الذاتي */}
            {(activeTab === 'preview' || activeTab === 'split') && isWebPreview && (
              <div
                className={`flex flex-col overflow-hidden ${
                  activeTab === 'split' ? 'w-full lg:w-1/2 h-1/2 lg:h-full' : 'flex-1 h-full'
                }`}
              >
                <div className="flex-1 overflow-auto flex justify-center bg-[#060911]">
                  <iframe
                    key={`${selectedIndex}-${reloadKey}`}
                    title={currentArtifact.title ? currentArtifact.title : 'Live Sandbox Preview'}
                    srcDoc={sandboxHtml}
                    sandbox="allow-scripts allow-forms allow-modals allow-popups"
                    className={`h-full bg-white transition-all duration-200 ${viewportWidths[viewport]}`}
                  />
                </div>

                {/* وحدة تحكم Console المدمجة */}
                {showConsole && (
                  <div
                    dir="ltr"
                    className="h-36 border-t border-obsidian-800 bg-[#070a10] flex flex-col font-mono text-[11px]"
                  >
                    <div className="px-3 py-1 bg-obsidian-900 border-b border-obsidian-800 flex items-center justify-between text-slate-400">
                      <span>Sandbox Console ({consoleLogs.length})</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConsoleLogs([])}
                          className="hover:text-white flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Clear</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowConsole(false)}
                          className="hover:text-white"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                    <div className="flex-1 overflow-y-auto p-2 space-y-1">
                      {consoleLogs.length === 0 ? (
                        <div className="text-slate-600">No console output yet...</div>
                      ) : (
                        consoleLogs.map((entry, idx) => (
                          <div
                            key={idx}
                            className={
                              entry.level === 'error'
                                ? 'text-rose-400'
                                : entry.level === 'warn'
                                ? 'text-amber-300'
                                : 'text-slate-300'
                            }
                          >
                            <span className="text-slate-600 me-2">[{entry.time}]</span>
                            <span>{entry.message}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* شريط الخطأ البرمجي مع زر الإصلاح الذاتي بالذكاء الاصطناعي */}
                {runtimeError && (
                  <div
                    dir="ltr"
                    className="px-3.5 py-2 bg-rose-950/95 border-t border-rose-500/40 text-rose-200 text-xs font-mono flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                      <span className="truncate">{runtimeError}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isAutoFixingError}
                        onClick={handleAutoFixRuntimeError}
                        dir="rtl"
                        className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white font-sans text-[11px] font-semibold flex items-center gap-1 transition"
                      >
                        {isAutoFixingError ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Wrench className="w-3 h-3" />
                        )}
                        <span>إصلاح تلقائي</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRuntimeError(null)}
                        className="text-rose-300 hover:text-white"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}