'use client';

import { useEffect, useRef, useState } from 'react';
import { renderAsync } from 'docx-preview';
import { Loader2, AlertTriangle, Download } from 'lucide-react';

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF]/;

function applyArabicRtlLayout(rootEl) {
  if (!rootEl) return;

  const textBlocks = rootEl.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6, td, th');
  textBlocks.forEach((el) => {
    const text = el.textContent || '';
    if (ARABIC_CHAR_REGEX.test(text)) {
      el.setAttribute('dir', 'rtl');
      el.style.direction = 'rtl';
      if (el.style.textAlign !== 'center') {
        el.style.textAlign = 'right';
      }
    }
  });

  const tables = rootEl.querySelectorAll('table');
  tables.forEach((table) => {
    if (ARABIC_CHAR_REGEX.test(table.textContent || '')) {
      table.setAttribute('dir', 'rtl');
      table.style.direction = 'rtl';
    }
  });
}

export default function DocxViewer({ previewUrl, fileName = 'document.docx', onDownload }) {
  const containerRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!previewUrl || !containerRef.current) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    async function loadAndRenderDocx() {
      try {
        const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/$/, '');
        const fullUrl = previewUrl.startsWith('http') ? previewUrl : `${apiBase}${previewUrl}`;

        const response = await fetch(fullUrl);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: تعذّر جلب ملف Word للمعاينة`);
        }

        const arrayBuffer = await response.arrayBuffer();
        if (cancelled || !containerRef.current) return;

        containerRef.current.innerHTML = '';
        await renderAsync(arrayBuffer, containerRef.current, null, {
          className: 'xerif-docx',
          inWrapper: true,
          ignoreWidth: false,
          ignoreHeight: false,
          breakPages: true,
          renderHeaders: true,
          renderFooters: true,
        });

        applyArabicRtlLayout(containerRef.current);
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'فشل عرض مستند Word');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAndRenderDocx();
    return () => {
      cancelled = true;
    };
  }, [previewUrl]);

  return (
    <div className="relative w-full h-full overflow-auto bg-[#131824]">
      <style jsx global>{`
        .xerif-docx-wrapper {
          background: transparent !important;
          padding: 18px 12px !important;
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
        }
        .xerif-docx-wrapper > section.xerif-docx {
          box-shadow: 0 12px 34px rgba(0, 0, 0, 0.5) !important;
          border-radius: 4px !important;
          margin-bottom: 18px !important;
          max-width: 100% !important;
        }
      `}</style>

      {loading && (
        <div className="flex flex-col items-center justify-center h-64 gap-2.5 text-xs text-slate-300">
          <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
          <span>جاري تحميل معاينة مستند Word...</span>
        </div>
      )}

      {error && (
        <div className="p-4 m-4 text-xs text-rose-200 bg-rose-950/50 border border-rose-700/60 rounded-xl space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
          {onDownload && (
            <button
              type="button"
              onClick={onDownload}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تحميل {fileName}</span>
            </button>
          )}
        </div>
      )}

      <div
        ref={containerRef}
        className={loading || error ? 'hidden' : 'w-full min-h-full p-2'}
      />
    </div>
  );
}