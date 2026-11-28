'use client';

import React, { useState } from 'react';
import {
  X, Archive, BrainCircuit, Code2, MessageSquareShare,
  FileText, FileJson, Download, Copy, Check, Loader2,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050';

const EXPORT_OPTIONS = [
  {
    id: 'pdf',
    platform: 'طباعة وأرشفة',
    title: 'تقرير PDF احترافي منظم (RTL)',
    desc: 'ملف PDF عربي منسق مع صناديق الأكواد الملوّنة وبيانات الجلسة وترقيم الصفحات.',
    howToUse: 'اضغط "تحميل الملف" بالأسفل ليتم توليد ملف PDF وتنزيله مباشرة.',
    icon: FileText,
    accent: 'text-rose-400 border-rose-500/40 bg-rose-500/10',
    supportsCopy: false,
    supportsScope: false,
  },
  {
    id: 'gemini_zip',
    platform: 'Google Gemini',
    title: 'أرشيف المحادثات الرسمي لـ Gemini (.zip)',
    desc: 'متوافق مباشرة مع زر (+ Add) في قسم Import chats في Gemini لاستيراد المحادثة كاملة.',
    howToUse: 'افتح Gemini > Settings > Import memory to Gemini > اضغط + Add وارفع ملف الـ .zip.',
    icon: Archive,
    accent: 'text-blue-400 border-blue-500/40 bg-blue-500/10',
    supportsCopy: false,
    supportsScope: true,
  },
  {
    id: 'gemini_memory',
    platform: 'Google Gemini',
    title: 'ملخص الذاكرة الدائمة لـ Gemini (Memory)',
    desc: 'مكتوب بصيغة الغائب (The user...) وخالٍ تماماً من ضمائر I / you كما يشترط Gemini.',
    howToUse: 'انسخ النص والصقه في خانة "Paste your info here" ثم اضغط + Add memory.',
    icon: BrainCircuit,
    accent: 'text-cyan-400 border-cyan-500/40 bg-cyan-500/10',
    supportsCopy: true,
    supportsScope: false,
  },
  {
    id: 'claude_memory',
    platform: 'Anthropic Claude',
    title: 'استيراد الذاكرة إلى Claude (Memory Import)',
    desc: 'مهيكل بأقسام واضحة ليتعرف عليها Claude ويحوّلها تلقائياً إلى عناصر ذاكرة دائمة.',
    howToUse: 'افتح Claude > Settings > Memory > Start import > الصق النص واضغط Add to memory.',
    icon: BrainCircuit,
    accent: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
    supportsCopy: true,
    supportsScope: false,
  },
  {
    id: 'claude_xml',
    platform: 'Anthropic Claude',
    title: 'حزمة استكمال الجلسة لـ Claude (.xml)',
    desc: 'تغليف XML احترافي للسياق والملفات المعدّلة وسجل المحادثة لمشاريع Claude.',
    howToUse: 'انسخه في بداية محادثة جديدة في Claude أو ارفعه كملف داخل Claude Project.',
    icon: Code2,
    accent: 'text-orange-400 border-orange-500/40 bg-orange-500/10',
    supportsCopy: true,
    supportsScope: false,
  },
  {
    id: 'chatgpt_handoff',
    platform: 'OpenAI ChatGPT',
    title: 'حزمة نقل السياق والذاكرة لـ ChatGPT (.md)',
    desc: 'تتضمن توجيهاً لحفظ التفضيلات في Saved Memory واستكمال الجلسة البرمجية فوراً.',
    howToUse: 'انسخ المحتوى أو ارفع الملف في محادثة ChatGPT جديدة أو داخل مجلد Project.',
    icon: MessageSquareShare,
    accent: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
    supportsCopy: true,
    supportsScope: false,
  },
  {
    id: 'json',
    platform: 'XERIF-AI AGENT',
    title: 'حزمة تبادل كاملة (.xerif.json)',
    desc: 'تحفظ كامل الرسائل وبصمات الملفات لإعادة استيرادها لاحقاً داخل XERIF-AI AGENT.',
    howToUse: 'تُستخدم للنسخ الاحتياطي وإعادة الاستيراد في النظام.',
    icon: FileJson,
    accent: 'text-purple-400 border-purple-500/40 bg-purple-500/10',
    supportsCopy: false,
    supportsScope: false,
  },
];

export default function ExportModal({ isOpen, onClose, sessionId, sessionTitle }) {
  const [selectedFormat, setSelectedFormat] = useState('pdf');
  const [includeSteps, setIncludeSteps] = useState(true);
  const [scope, setScope] = useState('single');
  const [loadingAction, setLoadingAction] = useState(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const activeOption = EXPORT_OPTIONS.find((o) => o.id === selectedFormat);

  const handleAction = async (mode) => {
    setLoadingAction(mode);
    setError('');
    try {
      const params = new URLSearchParams({
        format: selectedFormat,
        includeSteps: String(includeSteps),
        scope,
      });
      const res = await fetch(
        `${API_BASE}/api/agent/conversations/${encodeURIComponent(sessionId)}/export?${params}`
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'فشل تصدير المحادثة');
      }

      if (selectedFormat === 'pdf' || selectedFormat === 'gemini_zip') {
        const blob = await res.blob();
        const disposition = res.headers.get('Content-Disposition') || '';
        const match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
        const fallbackExt = selectedFormat === 'pdf' ? 'pdf' : 'zip';
        const filename = match ? decodeURIComponent(match[1]) : `${sessionId}.${fallbackExt}`;

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
        onClose();
        return;
      }

      const data = await res.json();
      if (mode === 'copy' && data.content) {
        await navigator.clipboard.writeText(data.content);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
        return;
      }

      const blob = new Blob([data.content], { type: data.mimeType || 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = data.filename;
      a.click();
      URL.revokeObjectURL(url);
      if (!activeOption?.supportsCopy) onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
          <div>
            <h3 className="text-sm font-bold text-white">تصدير ونقل السياق والذاكرة</h3>
            <p className="text-xs text-slate-400 truncate max-w-lg mt-0.5">{sessionTitle || sessionId}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto space-y-2 pr-1">
          {EXPORT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isSelected = selectedFormat === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedFormat(opt.id)}
                className={`w-full p-3 rounded-xl border text-right transition flex items-start gap-3 ${
                  isSelected
                    ? 'bg-slate-800 border-blue-500 shadow-md'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className={`p-2 rounded-lg border shrink-0 mt-0.5 ${opt.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-100">{opt.title}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                      {opt.platform}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-relaxed">{opt.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        {activeOption && (
          <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-[11px] text-blue-200 shrink-0">
            <strong>طريقة الاستخدام:</strong> {activeOption.howToUse}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 px-3.5 py-2.5 rounded-xl border border-slate-800 shrink-0">
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeSteps}
              onChange={(e) => setIncludeSteps(e.target.checked)}
              className="accent-blue-500"
            />
            <span>تضمين خطوات تنفيذ الأدوات</span>
          </label>

          {activeOption?.supportsScope && (
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span>نطاق الأرشيف:</span>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
              >
                <option value="single">الجلسة الحالية فقط</option>
                <option value="all">جميع جلسات XERIF-AI دفعة واحدة</option>
              </select>
            </div>
          )}
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-300 shrink-0">
            ⚠️ {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800 shrink-0">
          {activeOption?.supportsCopy && (
            <button
              type="button"
              disabled={Boolean(loadingAction)}
              onClick={() => handleAction('copy')}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-cyan-300 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              {loadingAction === 'copy' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : copied ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              <span>{copied ? 'تم النسخ للحافظة!' : 'نسخ النص للحافظة'}</span>
            </button>
          )}

          <button
            type="button"
            disabled={Boolean(loadingAction)}
            onClick={() => handleAction('download')}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition shadow-md shadow-blue-600/20"
          >
            {loadingAction === 'download' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>تحميل الملف</span>
          </button>
        </div>
      </div>
    </div>
  );
}