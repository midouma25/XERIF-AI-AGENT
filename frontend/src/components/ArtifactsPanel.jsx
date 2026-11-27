'use client';

import React, { useState } from 'react';
import { Code2, Eye, Copy, Check, Download, X, Save, FolderCheck } from 'lucide-react';
import { writeArtifactToDisk } from '../lib/api';

export default function ArtifactsPanel({
  artifacts = [],
  modifiedFiles = [],
  workspacePath = 'E:\\XERIF-AI AGENT',
  onClose,
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [viewMode, setViewMode] = useState('code'); // 'code' | 'preview' | 'files'
  const [copied, setCopied] = useState(false);
  const [panelWidth, setPanelWidth] = useState(500);
  const [savePath, setSavePath] = useState('');
  const [showSaveBar, setShowSaveBar] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');

  if ((!artifacts || artifacts.length === 0) && modifiedFiles.length === 0) return null;

  const active = artifacts[Math.min(selectedIdx, Math.max(0, artifacts.length - 1))] || {
    language: 'plaintext',
    code: '',
  };
  const isHtml = active.language === 'html' || active.code.trim().startsWith('<!DOCTYPE html');

  const startResize = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = panelWidth;
    const onMove = (moveEvent) => {
      // في واجهة RTL، السحب لليمين أو اليسار يعدّل العرض بسلاسة
      const delta = moveEvent.clientX - startX;
      setPanelWidth(Math.min(820, Math.max(360, startW + delta)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(active.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const extMap = {
      javascript: 'js',
      js: 'js',
      jsx: 'jsx',
      typescript: 'ts',
      python: 'py',
      py: 'py',
      html: 'html',
      css: 'css',
      json: 'json',
      bash: 'sh',
      powershell: 'ps1',
    };
    const ext = extMap[active.language?.toLowerCase()] || 'txt';
    const blob = new Blob([active.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xerif_artifact_${selectedIdx + 1}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToDisk = async (e) => {
    e.preventDefault();
    if (!savePath.trim()) return;
    setSaveStatus('جاري الحفظ...');
    try {
      const res = await writeArtifactToDisk(savePath.trim(), active.code);
      if (res.success) {
        setSaveStatus('✅ تم الحفظ على القرص بنجاح');
        setTimeout(() => {
          setShowSaveBar(false);
          setSaveStatus('');
        }, 1800);
      } else {
        setSaveStatus(`⚠️ ${res.error}`);
      }
    } catch (err) {
      setSaveStatus(`⚠️ ${err.message}`);
    }
  };

  const codeLines = (active.code || '').split('\n');

  return (
    <section
      style={{ width: `${panelWidth}px` }}
      className="relative bg-obsidian-900 border-r border-obsidian-700/70 flex flex-col h-screen shrink-0"
    >
      {/* مقبض تغيير العرض */}
      <div
        onMouseDown={startResize}
        title="اسحب لتغيير عرض لوحة الأكواد"
        className="absolute top-0 right-0 w-1.5 h-full cursor-ew-resize hover:bg-cyan-500/50 transition z-20"
      />

      {/* رأس اللوحة */}
      <div className="p-3.5 border-b border-obsidian-700/70 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Code2 className="w-5 h-5 text-cyan-400" />
          <span className="font-bold text-sm text-white">استوديو الأكواد والمخرجات</span>
        </div>

        <div className="flex items-center gap-2">
          {artifacts.length > 1 && (
            <select
              dir="ltr"
              value={selectedIdx}
              onChange={(e) => {
                setSelectedIdx(Number(e.target.value));
                setViewMode('code');
              }}
              className="bg-obsidian-950 border border-obsidian-700 rounded-lg px-2 py-1 text-xs text-slate-200 font-mono"
            >
              {artifacts.map((art, idx) => (
                <option key={idx} value={idx}>
                  Snippet #{idx + 1} ({art.language || 'code'})
                </option>
              ))}
            </select>
          )}
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400 hover:text-white"
            title="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ألسنة العرض الثلاثة + أزرار الأدوات */}
      <div className="px-3 py-2 bg-obsidian-950 border-b border-obsidian-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setViewMode('code')}
            className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 ${
              viewMode === 'code' ? 'bg-obsidian-800 text-cyan-300 font-semibold' : 'text-slate-400'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" /> الكود المصدري
          </button>
          {isHtml && (
            <button
              onClick={() => setViewMode('preview')}
              className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 ${
                viewMode === 'preview' ? 'bg-obsidian-800 text-emerald-300 font-semibold' : 'text-slate-400'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> معاينة حية
            </button>
          )}
          <button
            onClick={() => setViewMode('files')}
            className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 ${
              viewMode === 'files' ? 'bg-obsidian-800 text-amber-300 font-semibold' : 'text-slate-400'
            }`}
          >
            <FolderCheck className="w-3.5 h-3.5" /> ملفات المشروع المعدّلة ({modifiedFiles.length})
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleCopy}
            className="px-2.5 py-1 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-xs text-slate-300 flex items-center gap-1"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'تم النسخ' : 'نسخ الكود'}</span>
          </button>
          <button
            onClick={handleDownload}
            className="px-2.5 py-1 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-xs text-slate-300 flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تحميل الملف</span>
          </button>
          <button
            onClick={() => {
              setSavePath(`${workspacePath}\\generated_${selectedIdx + 1}.js`);
              setShowSaveBar(!showSaveBar);
            }}
            className="px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-xs text-blue-300 flex items-center gap-1"
          >
            <Save className="w-3.5 h-3.5" />
            <span>حفظ في القرص</span>
          </button>
        </div>
      </div>

      {/* شريط الحفظ المباشر على القرص */}
      {showSaveBar && (
        <form onSubmit={handleSaveToDisk} className="p-2.5 bg-obsidian-900 border-b border-obsidian-800 flex items-center gap-2 text-xs">
          <input
            type="text"
            dir="ltr"
            value={savePath}
            onChange={(e) => setSavePath(e.target.value)}
            className="flex-1 px-2.5 py-1.5 rounded-lg bg-obsidian-950 border border-obsidian-700 text-slate-200 font-mono"
            placeholder="E:\XERIF-AI AGENT\file.js"
          />
          <button type="submit" className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold">
            حفظ
          </button>
          {saveStatus && <span className="text-emerald-300">{saveStatus}</span>}
        </form>
      )}

      {/* محتوى اللوحة */}
      <div className="flex-1 overflow-auto bg-obsidian-950">
        {viewMode === 'preview' && isHtml ? (
          <iframe
            title="Live HTML Preview"
            srcDoc={active.code}
            className="w-full h-full bg-white border-0"
            sandbox="allow-scripts"
          />
        ) : viewMode === 'files' ? (
          <div className="p-4 space-y-2 text-xs">
            {modifiedFiles.length === 0 ? (
              <div className="text-slate-500 text-center py-10">لم يتم تعديل أي ملفات على القرص في هذه الجلسة بعد</div>
            ) : (
              modifiedFiles.map((filePath, i) => (
                <div
                  key={i}
                  dir="ltr"
                  className="p-3 rounded-xl bg-obsidian-900 border border-obsidian-800 font-mono text-emerald-300 flex items-center gap-2"
                >
                  <FolderCheck className="w-4 h-4 shrink-0" />
                  <span className="truncate">{filePath}</span>
                </div>
              ))
            )}
          </div>
        ) : (
          <div dir="ltr" className="p-4 text-xs font-mono text-slate-200 leading-relaxed overflow-x-auto">
            {codeLines.map((line, i) => (
              <div key={i} className="table-row hover:bg-obsidian-900/60">
                <span className="table-cell pr-4 text-right select-none text-slate-600 w-10">
                  {i + 1}
                </span>
                <span className="table-cell whitespace-pre">{line}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}