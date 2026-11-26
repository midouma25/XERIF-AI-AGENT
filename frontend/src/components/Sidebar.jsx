'use client';

import React from 'react';
import {
  Bot,
  Plus,
  MessageSquare,
  Cpu,
  Cloud,
  Database,
  Clock,
  FolderSearch,
  Sparkles,
} from 'lucide-react';

export default function Sidebar({
  conversations,
  activeSessionId,
  onSelectSession,
  onNewChat,
  health,
  onOpenSystemDrawer,
}) {
  const ollamaOnline = health?.router?.tier1_local?.online;
  const geminiKeys = health?.router?.tier2_heavyCloud?.totalKeys || 0;
  const groqKeys = health?.router?.tier3a_fastCloud?.totalKeys || 0;
  const vectorChunks = health?.vectorStore?.totalChunks || 0;

  return (
    <aside className="w-72 bg-obsidian-900 border-l border-obsidian-700/70 flex flex-col h-screen shrink-0">
      {/* الهوية */}
      <div className="p-4 border-b border-obsidian-700/70 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-600/20">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-wide text-white">XERIF-AI AGENT</h1>
            <p className="text-[11px] text-cyan-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> مركز القيادة المستقل
            </p>
          </div>
        </div>
      </div>

      {/* زر محادثة جديدة */}
      <div className="p-3">
        <button
          onClick={onNewChat}
          className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm flex items-center justify-center gap-2 transition shadow-md shadow-blue-600/20"
        >
          <Plus className="w-4 h-4" />
          جلسة عمل جديدة
        </button>
      </div>

      {/* أدوات النظام السريعة */}
      <div className="px-3 pb-3 grid grid-cols-3 gap-1.5">
        <button
          onClick={() => onOpenSystemDrawer('indexer')}
          className="flex flex-col items-center justify-center p-2 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
          title="فهرسة مشروع برمجي"
        >
          <FolderSearch className="w-4 h-4 text-cyan-400" />
          <span>الفهرسة</span>
        </button>
        <button
          onClick={() => onOpenSystemDrawer('memory')}
          className="flex flex-col items-center justify-center p-2 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
          title="الذاكرة طويلة المدى"
        >
          <Database className="w-4 h-4 text-emerald-400" />
          <span>الذاكرة</span>
        </button>
        <button
          onClick={() => onOpenSystemDrawer('cron')}
          className="flex flex-col items-center justify-center p-2 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
          title="المهام الاستباقية المجدولة"
        >
          <Clock className="w-4 h-4 text-amber-400" />
          <span>الجدولة</span>
        </button>
      </div>

      {/* قائمة المحادثات */}
      <div className="flex-1 overflow-y-auto px-3 space-y-1">
        <div className="text-[11px] font-semibold text-slate-500 px-2 py-1.5">
          سجل الجلسات ({conversations.length})
        </div>
        {conversations.length === 0 ? (
          <div className="text-xs text-slate-500 text-center py-6">لا توجد جلسات سابقة بعد</div>
        ) : (
          conversations.map((conv) => {
            const isActive = conv.sessionId === activeSessionId;
            return (
              <button
                key={conv.sessionId}
                onClick={() => onSelectSession(conv.sessionId)}
                className={`w-full text-right px-3 py-2.5 rounded-lg text-xs flex items-center gap-2.5 transition ${
                  isActive
                    ? 'bg-blue-600/20 text-blue-200 border border-blue-500/40'
                    : 'text-slate-400 hover:bg-obsidian-850 hover:text-slate-200'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-75" />
                <span className="truncate">{conv.title || conv.sessionId}</span>
              </button>
            );
          })
        )}
      </div>

      {/* بطاقة مراقبة العتاد والطبقات الثلاث */}
      <div className="p-3 m-3 rounded-xl bg-obsidian-950 border border-obsidian-700/70 space-y-2 text-xs">
        <div className="font-semibold text-slate-300 flex items-center justify-between">
          <span>حالة الطبقات الثلاث</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            {vectorChunks} متجه
          </span>
        </div>

        <div className="flex items-center justify-between text-slate-400">
          <span className="flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-purple-400" /> RTX 2060 Ollama
          </span>
          <span className={ollamaOnline ? 'text-emerald-400 font-medium' : 'text-rose-400'}>
            {ollamaOnline ? 'متصل ●' : 'متوقف ○'}
          </span>
        </div>

        <div className="flex items-center justify-between text-slate-400">
          <span className="flex items-center gap-1.5">
            <Cloud className="w-3.5 h-3.5 text-blue-400" /> Gemini / Groq Pool
          </span>
          <span className="text-slate-200 font-mono" dir="ltr">
            {geminiKeys}G / {groqKeys}Q
          </span>
        </div>
      </div>
    </aside>
  );
}