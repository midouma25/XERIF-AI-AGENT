'use client';

import React, { useState } from 'react';
import { Code2, Eye, Copy, Check, Download, X } from 'lucide-react';

export default function ArtifactsPanel({ artifacts = [], onClose }) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [viewMode, setViewMode] = useState('code'); // 'code' | 'preview'
  const [copied, setCopied] = useState(false);

  if (!artifacts || artifacts.length === 0) return null;

  const active = artifacts[Math.min(selectedIdx, artifacts.length - 1)];
  const isHtml = active.language === 'html' || active.code.trim().startsWith('<!DOCTYPE html');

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

  return (
    <section className="w-[460px] xl:w-[540px] bg-obsidian-900 border-r border-obsidian-700/70 flex flex-col h-screen shrink-0">
      {/* رأس اللوحة */}
      <div className="p-3.5 border-b border-obsidian-700/70 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Code2 className="w-5 h-5 text-cyan-400" />
          <span className="font-bold text-sm text-white">استوديو الأكواد والمخرجات الحية</span>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* ألسنة الأكواد المستخرجة */}
      {artifacts.length > 1 && (
        <div className="px-3 py-2 border-b border-obsidian-800 flex items-center gap-1.5 overflow-x-auto">
          {artifacts.map((art, idx) => (
            <button
              key={idx}
              onClick={() => {
                setSelectedIdx(idx);
                setViewMode('code');
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-mono transition ${
                idx === selectedIdx
                  ? 'bg-blue-600 text-white'
                  : 'bg-obsidian-850 text-slate-400 hover:text-slate-200'
              }`}
            >
              #{idx + 1} ({art.language || 'code'})
            </button>
          ))}
        </div>
      )}

      {/* شريط الأدوات */}
      <div className="px-3.5 py-2 bg-obsidian-950 border-b border-obsidian-800 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setViewMode('code')}
            className={`px-2.5 py-1 rounded text-xs flex items-center gap-1 ${
              viewMode === 'code' ? 'bg-obsidian-800 text-cyan-300' : 'text-slate-400'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" /> الكود
          </button>
          {isHtml && (
            <button
              onClick={() => setViewMode('preview')}
              className={`px-2.5 py-1 rounded text-xs flex items-center gap-1 ${
                viewMode === 'preview' ? 'bg-obsidian-800 text-emerald-300' : 'text-slate-400'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> معاينة حية
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="px-2.5 py-1 rounded bg-obsidian-850 hover:bg-obsidian-800 text-xs text-slate-300 flex items-center gap-1"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
          </button>
          <button
            onClick={handleDownload}
            className="px-2.5 py-1 rounded bg-obsidian-850 hover:bg-obsidian-800 text-xs text-slate-300 flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تحميل</span>
          </button>
        </div>
      </div>

      {/* محتوى الكود أو المعاينة */}
      <div className="flex-1 overflow-auto bg-obsidian-950">
        {viewMode === 'preview' && isHtml ? (
          <iframe
            title="Live HTML Preview"
            srcDoc={active.code}
            className="w-full h-full bg-white border-0"
            sandbox="allow-scripts"
          />
        ) : (
          <pre dir="ltr" className="p-4 text-xs font-mono text-slate-200 leading-relaxed whitespace-pre">
            {active.code}
          </pre>
        )}
      </div>
    </section>
  );
}