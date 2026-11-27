'use client';

import React, { useState, useEffect } from 'react';
import { X, KeyRound, Save, Loader2, CheckCircle2 } from 'lucide-react';
import { fetchAgentSettings, saveAgentSettings } from '../lib/api';

export default function SettingsModal({ isOpen, onClose, onSaved }) {
  const [current, setCurrent] = useState(null);
  const [geminiInput, setGeminiInput] = useState('');
  const [groqInput, setGroqInput] = useState('');
  const [openRouterInput, setOpenRouterInput] = useState('');
  const [ollamaModel, setOllamaModel] = useState('qwen2.5-coder:7b');
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    fetchAgentSettings().then((res) => {
      if (res.success && res.settings) {
        setCurrent(res.settings);
        setOllamaModel(res.settings.ollamaCoderModel || 'qwen2.5-coder:7b');
      }
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const parseKeyLines = (raw) =>
    raw
      .split(/[\r\n,]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 15);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    try {
      const payload = {
        ollamaCoderModel: ollamaModel,
        ...(geminiInput.trim() ? { geminiKeys: parseKeyLines(geminiInput) } : {}),
        ...(groqInput.trim() ? { groqKeys: parseKeyLines(groqInput) } : {}),
        ...(openRouterInput.trim() ? { openRouterKeys: parseKeyLines(openRouterInput) } : {}),
      };
      const res = await saveAgentSettings(payload);
      if (res.success) {
        setCurrent(res.settings);
        setGeminiInput('');
        setGroqInput('');
        setOpenRouterInput('');
        setSavedBanner(true);
        if (onSaved) onSaved();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-obsidian-900 border border-obsidian-700 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-obsidian-800 pb-3">
          <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
            <KeyRound className="w-4 h-4" />
            <span>خزنة الإعدادات ومفاتيح API (Hot-Reload)</span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-xs max-h-[75vh] overflow-y-auto">
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Google Gemini API (الحالية: {current?.keys?.gemini?.length || 0})
            </label>
            {current?.keys?.gemini?.length > 0 && (
              <div dir="ltr" className="flex flex-wrap gap-1.5">
                {current.keys.gemini.map((k) => (
                  <span key={k.id} className="px-2 py-0.5 rounded bg-obsidian-950 border border-obsidian-800 font-mono text-slate-400">
                    {k.masked}
                  </span>
                ))}
              </div>
            )}
            <textarea
              rows={2}
              dir="ltr"
              value={geminiInput}
              onChange={(e) => setGeminiInput(e.target.value)}
              placeholder="ألصق مفاتيح Gemini الجديدة هنا (مفتاح في كل سطر أو مفصولة بفاصلة)..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 text-slate-200 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Groq Fast Cloud API (الحالية: {current?.keys?.groq?.length || 0})
            </label>
            <textarea
              rows={2}
              dir="ltr"
              value={groqInput}
              onChange={(e) => setGroqInput(e.target.value)}
              placeholder="ألصق مفاتيح Groq الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 text-slate-200 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح OpenRouter Free Backup API (الحالية: {current?.keys?.openRouter?.length || 0})
            </label>
            <textarea
              rows={2}
              dir="ltr"
              value={openRouterInput}
              onChange={(e) => setOpenRouterInput(e.target.value)}
              placeholder="ألصق مفاتيح OpenRouter الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 text-slate-200 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">النموذج المحلي في Ollama (RTX 2060)</label>
            <input
              type="text"
              dir="ltr"
              value={ollamaModel}
              onChange={(e) => setOllamaModel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-obsidian-700 text-slate-200 font-mono"
            />
          </div>

          {savedBanner && (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>تم حفظ الإعدادات في .env وتحديث المفاتيح في الذاكرة فوراً!</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-300"
            >
              إغلاق
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>حفظ وتطبيق فوراً</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}