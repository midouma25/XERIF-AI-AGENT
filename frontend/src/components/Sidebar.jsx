'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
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
  Link2,
  Search,
  X,
  MoreVertical,
  Pin,
  Pencil,
  Download,
  Trash2,
  Settings,
  PanelRightClose,
  Check,
  Loader2,
} from 'lucide-react';

export default function Sidebar({
  isOpen,
  onToggleCollapse,
  conversations = [],
  activeSessionId,
  onSelectSession,
  onNewChat,
  onImportSharedChat,
  onPinSession,
  onRenameSession,
  onExportSession,
  onDeleteSession,
  health,
  onOpenSystemDrawer,
  onOpenSettings,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editTitleValue, setEditTitleValue] = useState('');
  const [isSubmittingRename, setIsSubmittingRename] = useState(false);

  const menuContainerRef = useRef(null);

  useEffect(() => {
    if (!menuOpenId) return;

    const handleOutside = (e) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target)) {
        setMenuOpenId(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setMenuOpenId(null);
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpenId]);

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const q = searchQuery.toLowerCase();
    return conversations.filter(
      (c) =>
        (c.title || '').toLowerCase().includes(q) ||
        (c.sessionId || '').toLowerCase().includes(q) ||
        (c.snippet || '').toLowerCase().includes(q)
    );
  }, [conversations, searchQuery]);

  const { pinnedList, recentList } = useMemo(() => {
    const pinned = [];
    const recent = [];
    for (const c of filtered) {
      if (c.isPinned) pinned.push(c);
      else recent.push(c);
    }
    return { pinnedList: pinned, recentList: recent };
  }, [filtered]);

  if (!isOpen) return null;

  const ollamaOnline = health?.router?.tier1_local?.online ?? false;
  const geminiKeys = health?.router?.tier2_heavyCloud?.totalKeys || 0;
  const groqKeys = health?.router?.tier3a_fastCloud?.totalKeys || 0;
  const openRouterKeys = health?.router?.tier3b_backupCloud?.totalKeys || 0;
  const zaiKeys = health?.router?.tier3c_zaiCloud?.totalKeys || 0;
  const cloudflareAccs = health?.router?.tier3d_cloudflareCloud?.totalKeys || 0;
  const cohereKeys = health?.router?.tier4_semanticMemory?.totalKeys || 0;
  const vectorChunks = health?.vectorStore?.totalChunks || 0;

  const startRename = (conv) => {
    setMenuOpenId(null);
    setEditingId(conv.sessionId);
    setEditTitleValue(conv.title || '');
  };

  const commitRename = async (sessionId) => {
    if (!editTitleValue.trim() || isSubmittingRename) {
      if (!editTitleValue.trim()) setEditingId(null);
      return;
    }
    setIsSubmittingRename(true);
    try {
      await onRenameSession(sessionId, editTitleValue.trim());
      setEditingId(null);
    } finally {
      setIsSubmittingRename(false);
    }
  };

  const renderSessionItem = (conv) => {
    const isActive = conv.sessionId === activeSessionId;
    const isEditing = editingId === conv.sessionId;
    const isMenuOpen = menuOpenId === conv.sessionId;

    return (
      <div
        key={conv.sessionId}
        className={`group relative rounded-xl text-xs flex items-center justify-between px-2.5 py-2 transition ${
          isActive
            ? 'bg-blue-600/20 text-blue-200 border border-blue-500/40'
            : 'text-slate-400 hover:bg-obsidian-850 hover:text-slate-200 border border-transparent'
        }`}
      >
        {isEditing ? (
          <div className="flex items-center gap-1 w-full">
            <input
              type="text"
              autoFocus
              disabled={isSubmittingRename}
              value={editTitleValue}
              onChange={(e) => setEditTitleValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename(conv.sessionId);
                if (e.key === 'Escape') setEditingId(null);
              }}
              className="flex-1 bg-obsidian-950 border border-blue-500 rounded px-2 py-1 text-slate-100 focus:outline-none disabled:opacity-50"
            />
            <button
              type="button"
              disabled={isSubmittingRename}
              onClick={() => commitRename(conv.sessionId)}
              className="p-1 text-emerald-400 hover:bg-obsidian-800 rounded disabled:opacity-40"
              title="حفظ"
            >
              {isSubmittingRename ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onSelectSession(conv.sessionId)}
              className="flex-1 flex items-center gap-2 text-right min-w-0 py-0.5"
            >
              {conv.isPinned ? (
                <Pin className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              ) : (
                <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-75" />
              )}
              <span className="truncate">{conv.title || 'محادثة جديدة'}</span>
            </button>

            <div className="relative" ref={isMenuOpen ? menuContainerRef : null}>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setMenuOpenId(isMenuOpen ? null : conv.sessionId);
                }}
                className="p-1 rounded-lg opacity-60 group-hover:opacity-100 hover:bg-obsidian-800 text-slate-300 transition"
                title="خيارات السجل"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>

              {isMenuOpen && (
                <div className="absolute left-0 top-7 z-40 w-44 rounded-xl bg-obsidian-900 border border-obsidian-700 shadow-2xl py-1 text-xs space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpenId(null);
                      onPinSession(conv.sessionId, !conv.isPinned);
                    }}
                    className="w-full px-3 py-1.5 text-right hover:bg-obsidian-800 flex items-center gap-2 text-slate-200"
                  >
                    <Pin className="w-3.5 h-3.5 text-amber-400" />
                    <span>{conv.isPinned ? 'إلغاء التثبيت' : 'تثبيت في الأعلى'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => startRename(conv)}
                    className="w-full px-3 py-1.5 text-right hover:bg-obsidian-800 flex items-center gap-2 text-slate-200"
                  >
                    <Pencil className="w-3.5 h-3.5 text-blue-400" />
                    <span>إعادة تسمية</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpenId(null);
                      onExportSession(conv.sessionId, 'md');
                    }}
                    className="w-full px-3 py-1.5 text-right hover:bg-obsidian-800 flex items-center gap-2 text-slate-200"
                  >
                    <Download className="w-3.5 h-3.5 text-cyan-400" />
                    <span>تصدير (Markdown)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpenId(null);
                      onExportSession(conv.sessionId, 'json');
                    }}
                    className="w-full px-3 py-1.5 text-right hover:bg-obsidian-800 flex items-center gap-2 text-slate-200"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                    <span>تصدير (JSON)</span>
                  </button>

                  <div className="border-t border-obsidian-800 my-1" />

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpenId(null);
                      onDeleteSession(conv.sessionId);
                    }}
                    className="w-full px-3 py-1.5 text-right hover:bg-rose-500/20 flex items-center gap-2 text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف السجل</span>
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <aside className="w-72 max-w-[300px] bg-obsidian-900 border-l border-obsidian-700/70 flex flex-col h-screen shrink-0">
      {/* رأس القائمة الجانبية + زر الطي */}
      <div className="p-3.5 border-b border-obsidian-700/70 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-600/20">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-wide text-white">XERIF-AI AGENT</h1>
            <p className="text-[10px] text-cyan-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> استوديو الذكاء المستقل
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          className="p-2 rounded-lg hover:bg-obsidian-800 text-slate-400 hover:text-white transition"
          title="طي القائمة الجانبية"
        >
          <PanelRightClose className="w-4 h-4" />
        </button>
      </div>

      {/* زر محادثة جديدة + البحث الحي + استيراد رابط */}
      <div className="p-3 space-y-2">
        <button
          type="button"
          onClick={onNewChat}
          className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center justify-center gap-2 transition shadow-md shadow-blue-600/20"
        >
          <Plus className="w-4 h-4" />
          جلسة عمل جديدة
        </button>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث في السجلات والمحادثات..."
            className="w-full pr-8 pl-7 py-2 rounded-xl bg-obsidian-950 border border-obsidian-700/80 focus:border-blue-500 focus:outline-none text-xs text-slate-200 placeholder-slate-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute left-2.5 top-2 text-slate-400 hover:text-white"
              title="مسح البحث"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onImportSharedChat}
          className="w-full py-2 px-3 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-cyan-500/30 text-cyan-300 font-medium text-xs flex items-center justify-center gap-2 transition"
        >
          <Link2 className="w-3.5 h-3.5" />
          استيراد رابط محادثة (Gemini / GPT)
        </button>
      </div>

      {/* أزرار الأدوات الثلاث: الفهرسة، الذاكرة، الجدولة */}
      <div className="px-3 pb-2.5 grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => onOpenSystemDrawer('indexer')}
          className="flex flex-col items-center justify-center p-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
        >
          <FolderSearch className="w-4 h-4 text-cyan-400" />
          <span>الفهرسة</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenSystemDrawer('memory')}
          className="flex flex-col items-center justify-center p-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
        >
          <Database className="w-4 h-4 text-emerald-400" />
          <span>الذاكرة</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenSystemDrawer('cron')}
          className="flex flex-col items-center justify-center p-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 gap-1 transition"
        >
          <Clock className="w-4 h-4 text-amber-400" />
          <span>الجدولة</span>
        </button>
      </div>

      {/* قائمة الجلسات (المثبتة + الأخيرة) */}
      <div className="flex-1 overflow-y-auto px-3 space-y-3">
        {pinnedList.length > 0 && (
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-amber-400/90 px-2 pt-1">
              المثبتة ({pinnedList.length})
            </div>
            {pinnedList.map(renderSessionItem)}
          </div>
        )}

        <div className="space-y-1">
          <div className="text-[11px] font-semibold text-slate-500 px-2 pt-1">
            الأخيرة ({recentList.length})
          </div>
          {filtered.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-6">لا توجد سجلات مطابقة</div>
          ) : (
            recentList.map(renderSessionItem)
          )}
        </div>
      </div>

      {/* بطاقة حالة الطبقات الهجينة + زر الإعدادات ومفاتيح API */}
      <div className="p-3 m-3 rounded-xl bg-obsidian-950 border border-obsidian-700/70 space-y-2 text-xs">
        <div className="font-semibold text-slate-300 flex items-center justify-between">
          <span>حالة البنية الهجينة</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            {vectorChunks} متجه
          </span>
        </div>

        <div className="flex items-center justify-between text-slate-400">
          <span className="flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-purple-400" /> RTX 2060 Ollama
          </span>
          <span className={ollamaOnline ? 'text-emerald-400 font-medium' : 'text-rose-400'}>
            {ollamaOnline ? 'متصل ●' : 'غير متصل'}
          </span>
        </div>

        <div className="flex items-center justify-between text-slate-400">
          <span className="flex items-center gap-1.5">
            <Cloud className="w-3.5 h-3.5 text-blue-400" /> Cloud Pool
          </span>
          <span className="text-slate-200 font-mono text-[11px]" dir="ltr">
            {geminiKeys}G·{groqKeys}Q·{cloudflareAccs}CF·{openRouterKeys}R·{cohereKeys}CH
            {zaiKeys > 0 ? `·${zaiKeys}Z` : ''}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full mt-1 py-1.5 px-3 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-obsidian-700 text-slate-300 hover:text-white flex items-center justify-center gap-1.5 transition"
        >
          <Settings className="w-3.5 h-3.5 text-cyan-400" />
          <span>الإعدادات ومفاتيح API</span>
        </button>
      </div>
    </aside>
  );
}