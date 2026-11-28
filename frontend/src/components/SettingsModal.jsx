'use client';

import React, { useState, useEffect } from 'react';
import { X, KeyRound, Save, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { fetchAgentSettings, saveAgentSettings } from '../lib/api';

export default function SettingsModal({ isOpen, onClose, onSaved }) {
  const [current, setCurrent] = useState(null);
  const [geminiInput, setGeminiInput] = useState('');
  const [groqInput, setGroqInput] = useState('');
  const [openRouterInput, setOpenRouterInput] = useState('');
  const [cloudflareInput, setCloudflareInput] = useState('');
  const [cohereInput, setCohereInput] = useState('');
  const [zaiInput, setZaiInput] = useState('');
  const [ollamaModel, setOllamaModel] = useState('qwen2.5-coder:7b');
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSavedBanner(false);
    setErrorBanner('');
    fetchAgentSettings()
      .then((res) => {
        if (res.success && res.settings) {
          setCurrent(res.settings);
          setOllamaModel(res.settings.ollamaCoderModel || 'qwen2.5-coder:7b');
        }
      })
      .catch((err) => setErrorBanner(`تعذر تحميل الإعدادات: ${err.message}`));
  }, [isOpen]);

  if (!isOpen) return null;

  const parseKeyLines = (raw) =>
    raw
      .split(/[\r\n,]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 10);

  const renderKeyBadges = (list) => {
    if (!Array.isArray(list) || list.length === 0) return null;
    return (
      <div dir="ltr" className="flex flex-wrap gap-1.5">
        {list.map((k, idx) => (
          <span
            key={k.id || idx}
            className="px-2 py-0.5 rounded bg-obsidian-950 border border-obsidian-800 font-mono text-[11px] text-slate-400"
          >
            {k.masked}
          </span>
        ))}
      </div>
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    setErrorBanner('');
    try {
      const payload = {
        ollamaCoderModel: ollamaModel.trim() || 'qwen2.5-coder:7b',
        ...(geminiInput.trim() ? { geminiKeys: parseKeyLines(geminiInput) } : {}),
        ...(groqInput.trim() ? { groqKeys: parseKeyLines(groqInput) } : {}),
        ...(openRouterInput.trim() ? { openRouterKeys: parseKeyLines(openRouterInput) } : {}),
        ...(cloudflareInput.trim() ? { cloudflareAccounts: parseKeyLines(cloudflareInput) } : {}),
        ...(cohereInput.trim() ? { cohereKeys: parseKeyLines(cohereInput) } : {}),
        ...(zaiInput.trim() ? { zaiKeys: parseKeyLines(zaiInput) } : {}),
      };
      const res = await saveAgentSettings(payload);
      if (res.success) {
        setCurrent(res.settings);
        setGeminiInput('');
        setGroqInput('');
        setOpenRouterInput('');
        setCloudflareInput('');
        setCohereInput('');
        setZaiInput('');
        setSavedBanner(true);
        if (onSaved) onSaved();
      } else {
        setErrorBanner(res.error || 'فشل حفظ الإعدادات.');
      }
    } catch (err) {
      setErrorBanner(`خطأ في الاتصال: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const cloudflareList = current?.keys?.cloudflare || current?.keys?.cloudflareAccounts || [];
  const cohereList = current?.keys?.cohere || [];
  const zaiList = current?.keys?.zai || [];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-obsidian-900 border border-obsidian-700 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-obsidian-800 pb-3">
          <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
            <KeyRound className="w-4 h-4" />
            <span>خزنة الإعدادات ومفاتيح API (Hot-Reload)</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-xs max-h-[75vh] overflow-y-auto pl-1">
          {/* Google Gemini */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Google Gemini API (الحالية: {current?.keys?.gemini?.length || 0})
            </label>
            {renderKeyBadges(current?.keys?.gemini)}
            <textarea
              rows={2}
              dir={geminiInput ? 'ltr' : 'rtl'}
              value={geminiInput}
              onChange={(e) => setGeminiInput(e.target.value)}
              placeholder="ألصق مفاتيح Gemini الجديدة هنا (مفتاح في كل سطر أو مفصولة بفاصلة)..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* Groq */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Groq Fast Cloud API (الحالية: {current?.keys?.groq?.length || 0})
            </label>
            {renderKeyBadges(current?.keys?.groq)}
            <textarea
              rows={2}
              dir={groqInput ? 'ltr' : 'rtl'}
              value={groqInput}
              onChange={(e) => setGroqInput(e.target.value)}
              placeholder="ألصق مفاتيح Groq الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* Cloudflare Workers AI */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              حسابات Cloudflare Workers AI (الحالية: {cloudflareList.length})
            </label>
            {renderKeyBadges(cloudflareList)}
            <textarea
              rows={2}
              dir={cloudflareInput ? 'ltr' : 'rtl'}
              value={cloudflareInput}
              onChange={(e) => setCloudflareInput(e.target.value)}
              placeholder="ألصق الحسابات بصيغة ACCOUNT_ID:API_TOKEN (حساب في كل سطر)..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* Cohere Semantic & Rerank */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Cohere Embed & Rerank v3.5 (الحالية: {cohereList.length})
            </label>
            {renderKeyBadges(cohereList)}
            <textarea
              rows={2}
              dir={cohereInput ? 'ltr' : 'rtl'}
              value={cohereInput}
              onChange={(e) => setCohereInput(e.target.value)}
              placeholder="ألصق مفاتيح Cohere الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* OpenRouter */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح OpenRouter Free Backup API (الحالية: {current?.keys?.openRouter?.length || 0})
            </label>
            {renderKeyBadges(current?.keys?.openRouter)}
            <textarea
              rows={2}
              dir={openRouterInput ? 'ltr' : 'rtl'}
              value={openRouterInput}
              onChange={(e) => setOpenRouterInput(e.target.value)}
              placeholder="ألصق مفاتيح OpenRouter الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* Z.ai GLM */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">
              مفاتيح Z.ai GLM API (الحالية: {zaiList.length})
            </label>
            {renderKeyBadges(zaiList)}
            <textarea
              rows={2}
              dir={zaiInput ? 'ltr' : 'rtl'}
              value={zaiInput}
              onChange={(e) => setZaiInput(e.target.value)}
              placeholder="ألصق مفاتيح Z.ai الجديدة هنا..."
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {/* Ollama Model */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-300">النموذج المحلي في Ollama (RTX 2060)</label>
            <input
              type="text"
              dir="ltr"
              value={ollamaModel}
              onChange={(e) => setOllamaModel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-blue-500 focus:outline-none text-slate-200 font-mono"
            />
          </div>

          {errorBanner && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorBanner}</span>
            </div>
          )}

          {savedBanner && (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>تم حفظ الإعدادات في .env وتحديث جميع المفاتيح في الذاكرة فوراً!</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 transition"
            >
              إغلاق
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold flex items-center gap-2 transition"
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