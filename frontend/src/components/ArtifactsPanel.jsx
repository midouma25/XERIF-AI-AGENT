'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
  FolderOpen,
  AlertTriangle,
  Pencil,
} from 'lucide-react';

const PREVIEWABLE_LANGS = new Set(['html', 'htm', 'svg', 'jsx', 'tsx', 'react']);

function detectPreviewable(artifact) {
  if (!artifact) return false;
  const lang = (artifact.language || '').toLowerCase();
  const title = (artifact.title || '').toLowerCase();
  const code = (artifact.code || '').trim();

  if (PREVIEWABLE_LANGS.has(lang)) return true;
  if (title.endsWith('.html') || title.endsWith('.htm') || title.endsWith('.svg')) return true;
  if (code.startsWith('<!DOCTYPE html') || code.startsWith('<html') || code.startsWith('<svg')) return true;
  return false;
}

/**
 * بناء وثيقة HTML معزولة مع حقن CSS/JS المرافق وجسر التقاط أخطاء التشغيل
 */
function buildSandboxDocument(activeArtifact, allArtifacts = []) {
  if (!activeArtifact) return '';

  const lang = (activeArtifact.language || '').toLowerCase();
  const title = (activeArtifact.title || '').toLowerCase();
  const rawCode = activeArtifact.code || '';

  // سكريبت خفيف لالتقاط الأخطاء البرمجية داخل المعاينة وإرسالها للواجهة الأم
  const errorBridgeScript = `
    <script>
      window.onerror = function(msg, url, line, col) {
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
          message: 'Unhandled Promise Rejection: ' + (e.reason?.message || e.reason || 'Unknown')
        }, '*');
      });
    </script>
  `;

  // 1. معاينة SVG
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

  // 2. معاينة مكونات React / JSX أحادية الملف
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

  // 3. معاينة HTML مع دمج ملفات CSS و JS الشقيقة في نفس الجلسة تلقائياً
  const siblingCss = allArtifacts
    .filter((a) => a !== activeArtifact && (a.language === 'css' || (a.title || '').endsWith('.css')))
    .map((a) => a.code)
    .join('\n\n');

  const siblingJs = allArtifacts
    .filter(
      (a) =>
        a !== activeArtifact &&
        (['js', 'javascript'].includes((a.language || '').toLowerCase()) || (a.title || '').endsWith('.js'))
    )
    .map((a) => a.code)
    .join('\n\n');

  let htmlDoc = rawCode;
  const hasHtmlWrapper = /<html[\s>]/i.test(htmlDoc) || /<!DOCTYPE/i.test(htmlDoc);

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

  // حقن جسر الأخطاء + CSS المرافق قبل </head>
  const headInjection = `${errorBridgeScript}${siblingCss ? `\n<style id="xerif-bundled-css">\n${siblingCss}\n</style>` : ''}`;
  if (/<\/head>/i.test(htmlDoc)) {
    htmlDoc = htmlDoc.replace(/<\/head>/i, `${headInjection}\n</head>`);
  } else {
    htmlDoc = `${headInjection}\n${htmlDoc}`;
  }

  // حقن JS المرافق قبل </body>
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
  const [activeTab, setActiveTab] = useState('preview'); // 'preview' | 'code' | 'files'
  const [viewport, setViewport] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile'
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditingCode, setIsEditingCode] = useState(false);
  const [editedCodes, setEditedCodes] = useState({});
  const [reloadKey, setReloadKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copiedPath, setCopiedPath] = useState('');
  const [runtimeError, setRuntimeError] = useState(null);

  // دمج التعديلات المحلية الحية مع المخرجات الأصلية
  const resolvedArtifacts = useMemo(() => {
    return artifacts.map((art, idx) => ({
      ...art,
      code: editedCodes[idx] !== undefined ? editedCodes[idx] : art.code,
    }));
  }, [artifacts, editedCodes]);

  // اختيار أفضل مخرج قابل للمعاينة تلقائياً عند وصول مخرجات جديدة
  useEffect(() => {
    setEditedCodes({});
    setIsEditingCode(false);
    setRuntimeError(null);

    if (artifacts.length > 0) {
      const firstPreviewIdx = artifacts.findIndex((a) => detectPreviewable(a));
      const targetIdx = firstPreviewIdx !== -1 ? firstPreviewIdx : 0;
      setSelectedIndex(targetIdx);
      setActiveTab(detectPreviewable(artifacts[targetIdx]) ? 'preview' : 'code');
    } else if (modifiedFiles.length > 0) {
      setActiveTab('files');
    }
  }, [artifacts, modifiedFiles.length]);

  // الاستماع لأخطاء التشغيل القادمة من الـ iframe
  useEffect(() => {
    const handleSandboxMessage = (event) => {
      if (event.data?.source === 'xerif-sandbox' && event.data?.type === 'runtime-error') {
        setRuntimeError(event.data.message);
      }
    };
    window.addEventListener('message', handleSandboxMessage);
    return () => window.removeEventListener('message', handleSandboxMessage);
  }, []);

  if (!isOpen) return null;

  const currentArtifact = resolvedArtifacts[selectedIndex] || null;
  const canPreview = detectPreviewable(currentArtifact);

  const sandboxHtml = useMemo(() => {
    if (!currentArtifact || !canPreview) return '';
    return buildSandboxDocument(currentArtifact, resolvedArtifacts);
  }, [currentArtifact, canPreview, resolvedArtifacts]);

  const handleCopyCode = async () => {
    if (!currentArtifact?.code) return;
    await navigator.clipboard.writeText(currentArtifact.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadArtifact = () => {
    if (!currentArtifact) return;
    const content = canPreview && activeTab === 'preview' ? sandboxHtml : currentArtifact.code;
    const mime = canPreview && activeTab === 'preview' ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentArtifact.title || `artifact_${selectedIndex + 1}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenExternalTab = () => {
    if (!sandboxHtml) return;
    const blob = new Blob([sandboxHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleReloadPreview = () => {
    setRuntimeError(null);
    setReloadKey((k) => k + 1);
  };

  const viewportWidths = {
    desktop: 'w-full',
    tablet: 'w-[768px] max-w-full shadow-2xl border-x border-obsidian-700',
    mobile: 'w-[390px] max-w-full shadow-2xl border-x border-obsidian-700',
  };

  const codeLines = useMemo(() => (currentArtifact?.code || '').split('\n'), [currentArtifact]);

  return (
    <aside
      className={`h-full border-s border-obsidian-800 bg-obsidian-950 flex flex-col shrink-0 transition-all duration-300 z-20 ${
        isExpanded ? 'w-[74vw] max-w-5xl' : 'w-[460px] xl:w-[560px] max-w-full'
      }`}
    >
      {/* 1. الشريط العلوي لاستوديو الأكواد والمعاينة */}
      <div className="h-14 px-4 border-b border-obsidian-800 bg-obsidian-900/90 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
            <Code2 className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">استوديو الأكواد والمعاينة الحية</div>
            {currentArtifact?.filePath && (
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
            const previewBadge = detectPreviewable(art);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSelectedIndex(idx);
                  setRuntimeError(null);
                  setActiveTab(previewBadge ? 'preview' : 'code');
                }}
                dir="ltr"
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono flex items-center gap-1.5 shrink-0 border transition ${
                  isSelected
                    ? 'bg-cyan-500/15 text-cyan-200 border-cyan-500/40 font-semibold'
                    : 'bg-obsidian-900/80 text-slate-400 border-obsidian-800 hover:text-slate-200'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="truncate max-w-[150px]">{art.title || `artifact_${idx + 1}`}</span>
                {previewBadge && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" title="قابل للمعاينة الحية" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* 3. شريط التبويب (معاينة حية / الكود / الملفات المعدلة) + أدوات التحكم */}
      <div className="px-3 py-2 border-b border-obsidian-800 bg-obsidian-950 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-obsidian-900 p-1 rounded-xl border border-obsidian-800">
          <button
            type="button"
            disabled={!canPreview}
            onClick={() => setActiveTab('preview')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'preview' && canPreview
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white disabled:opacity-35 disabled:pointer-events-none'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>معاينة حية</span>
          </button>

          <button
            type="button"
            disabled={!currentArtifact}
            onClick={() => setActiveTab('code')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'code'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white disabled:opacity-35'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>الكود</span>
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

        {/* أدوات السياق حسب التبويب النشط */}
        {activeTab === 'preview' && canPreview && (
          <div className="flex items-center gap-1">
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
              onClick={handleReloadPreview}
              className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-800 text-slate-300 transition"
              title="إعادة تشغيل المعاينة"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleOpenExternalTab}
              className="p-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-800 text-cyan-300 transition"
              title="فتح في تبويب متصفح مستقل"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {activeTab === 'code' && currentArtifact && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsEditingCode(!isEditingCode)}
              className={`px-2 py-1 rounded-lg border text-[11px] flex items-center gap-1 transition ${
                isEditingCode
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                  : 'bg-obsidian-900 border-obsidian-800 text-slate-300 hover:text-white'
              }`}
              title="تعديل الكود مباشرة وتحديث المعاينة"
            >
              <Pencil className="w-3 h-3" />
              <span>{isEditingCode ? 'إنهاء التعديل' : 'تعديل حي'}</span>
            </button>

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

      {/* 4. منطقة العرض الرئيسية */}
      <div className="flex-1 overflow-hidden flex flex-col bg-[#080b12]">
        {!currentArtifact && activeTab !== 'files' ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 space-y-2">
            <Code2 className="w-10 h-10 text-slate-600" />
            <div className="text-sm font-semibold text-slate-300">لا توجد مخرجات برمجية محددة حالياً</div>
            <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
              اطلب من الوكيل بناء لوحة تحكم، صفحة ويب، أو مقطع برمجي وسيتم عرضه ومعاينته هنا تلقائياً.
            </p>
          </div>
        ) : activeTab === 'preview' && canPreview ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-auto flex justify-center bg-[#060911]">
              <iframe
                key={`${selectedIndex}-${reloadKey}`}
                title={currentArtifact.title || 'Live Sandbox Preview'}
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
                            setActiveTab(detectPreviewable(resolvedArtifacts[matchingIdx]) ? 'preview' : 'code');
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
          /* عرض الكود المصدري مع ترقيم الأسطر أو التعديل الحي */
          <div dir="ltr" className="flex-1 overflow-auto font-mono text-[13px] leading-[1.65]">
            {isEditingCode ? (
              <textarea
                value={currentArtifact.code}
                onChange={(e) =>
                  setEditedCodes((prev) => ({
                    ...prev,
                    [selectedIndex]: e.target.value,
                  }))
                }
                spellCheck={false}
                className="w-full h-full p-4 bg-[#080b12] text-slate-100 focus:outline-none resize-none font-mono text-[13px] leading-[1.65]"
              />
            ) : (
              <table className="w-full border-collapse">
                <tbody>
                  {codeLines.map((line, i) => (
                    <tr key={i} className="hover:bg-obsidian-900/60">
                      <td className="select-none px-3 py-0.5 text-end text-[11px] text-slate-600 w-12 align-top">
                        {i + 1}
                      </td>
                      <td className="px-3 py-0.5 text-slate-200 whitespace-pre">{line || ' '}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}