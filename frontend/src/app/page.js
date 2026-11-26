'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Mic,
  ImagePlus,
  Volume2,
  Code2,
  Cpu,
  Cloud,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import ExecutionTimeline from '../components/ExecutionTimeline';
import ArtifactsPanel from '../components/ArtifactsPanel';
import VoiceModal from '../components/VoiceModal';
import SystemDrawer from '../components/SystemDrawer';
import {
  API_BASE,
  fetchSystemHealth,
  switchRouterMode,
  fetchConversations,
  fetchConversationById,
  streamAgentChat,
  approveAgentAction,
  synthesizeSpeech,
} from '../lib/api';

function extractCodeBlocksFromText(text) {
  if (!text) return [];
  const blocks = [];
  const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    blocks.push({
      language: match[1] || 'plaintext',
      code: match[2].trim(),
    });
  }
  return blocks;
}

export default function XerifCommandCenter() {
  const [sessionId, setSessionId] = useState('xerif-main-session');
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [routerMode, setRouterMode] = useState('auto');
  const [autoApprove, setAutoApprove] = useState(false);
  const [health, setHealth] = useState(null);

  const [isRunning, setIsRunning] = useState(false);
  const [liveEvents, setLiveEvents] = useState([]);
  const [pendingApproval, setPendingApproval] = useState(null);

  const [attachedImages, setAttachedImages] = useState([]);
  const [artifacts, setArtifacts] = useState([]);
  const [showArtifacts, setShowArtifacts] = useState(false);

  const [voiceOpen, setVoiceOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState(null);

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const refreshHealthAndSessions = async () => {
    try {
      const [h, c] = await Promise.all([fetchSystemHealth(), fetchConversations()]);
      setHealth(h);
      if (h?.router?.activeMode) setRouterMode(h.router.activeMode);
      if (c?.conversations) setConversations(c.conversations);
    } catch {
      // الخادم غير متصل حالياً
    }
  };

  useEffect(() => {
    refreshHealthAndSessions();
    loadSession('xerif-main-session');
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, liveEvents]);

  const loadSession = async (id) => {
    setSessionId(id);
    setPendingApproval(null);
    try {
      const res = await fetchConversationById(id);
      const loadedMsgs = res?.conversation?.messages || [];
      setMessages(loadedMsgs);
      const lastAssistant = [...loadedMsgs].reverse().find((m) => m.role === 'assistant');
      if (lastAssistant) {
        const blocks = extractCodeBlocksFromText(lastAssistant.content);
        if (blocks.length > 0) setArtifacts(blocks);
      }
    } catch {
      setMessages([]);
    }
  };

  const handleNewChat = () => {
    const newId = `session-${Date.now()}`;
    setSessionId(newId);
    setMessages([]);
    setLiveEvents([]);
    setPendingApproval(null);
    setArtifacts([]);
    setShowArtifacts(false);
  };

  const handleModeChange = async (newMode) => {
    setRouterMode(newMode);
    await switchRouterMode(newMode);
    await refreshHealthAndSessions();
  };

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result);
        const base64 = result.split(',')[1];
        setAttachedImages((prev) => [
          ...prev,
          { name: file.name, mimeType: file.type || 'image/png', base64, previewUrl: result },
        ]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if ((!input.trim() && attachedImages.length === 0) || isRunning) return;

    const userText = input.trim() || 'حلل الصورة المرفقة بدقة.';
    const currentImages = attachedImages.map(({ base64, mimeType }) => ({ base64, mimeType }));

    setMessages((prev) => [...prev, { role: 'user', content: userText }]);
    setInput('');
    setAttachedImages([]);
    setIsRunning(true);
    setLiveEvents([]);
    setPendingApproval(null);

    try {
      await streamAgentChat(
        {
          sessionId,
          message: userText,
          taskType: currentImages.length > 0 ? 'vision' : 'reasoning',
          modeOverride: routerMode,
          autoApproveDestructive: autoApprove,
          images: currentImages,
        },
        (evt) => {
          if (evt.type === 'done') {
            setIsRunning(false);
            setLiveEvents([]);
            setMessages((prev) => [
              ...prev,
              {
                role: 'assistant',
                content: evt.response,
                executionSteps: evt.executionSteps || [],
                meta: evt.meta,
              },
            ]);
            const extracted = extractCodeBlocksFromText(evt.response);
            if (extracted.length > 0) {
              setArtifacts(extracted);
              setShowArtifacts(true);
            }
            refreshHealthAndSessions();
          } else if (evt.type === 'approval_required') {
            setIsRunning(false);
            setPendingApproval(evt);
          } else if (evt.type === 'error') {
            setIsRunning(false);
            setMessages((prev) => [
              ...prev,
              { role: 'assistant', content: `⚠️ حدث خطأ أثناء التنفيذ: ${evt.error}` },
            ]);
          } else {
            setLiveEvents((prev) => [...prev.slice(-8), evt]);
          }
        }
      );
    } catch (err) {
      setIsRunning(false);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `⚠️ تعذر الاتصال بالخادم: ${err.message}` },
      ]);
    }
  };

  const handleApprovalDecision = async (approvalId, approved) => {
    setPendingApproval(null);
    setIsRunning(true);
    try {
      const res = await approveAgentAction(approvalId, approved);
      setIsRunning(false);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.response,
          executionSteps: res.executionSteps || [],
          meta: res.meta,
        },
      ]);
      refreshHealthAndSessions();
    } catch (err) {
      setIsRunning(false);
      setMessages((prev) => [...prev, { role: 'assistant', content: `⚠️ خطأ: ${err.message}` }]);
    }
  };

  const handleSpeakMessage = async (text) => {
    const res = await synthesizeSpeech(text);
    if (res?.audioUrl) {
      const audio = new Audio(`${API_BASE}${res.audioUrl}`);
      audio.play();
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-obsidian-950">
      {/* 1. الشريط الجانبي */}
      <Sidebar
        conversations={conversations}
        activeSessionId={sessionId}
        onSelectSession={loadSession}
        onNewChat={handleNewChat}
        health={health}
        onOpenSystemDrawer={(t) => setDrawerTab(t)}
      />

      {/* 2. منطقة العمل الرئيسية */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* الشريط العلوي: مبدّل وضع الموجه الهجين */}
        <header className="h-16 px-5 border-b border-obsidian-700/70 bg-obsidian-900/70 backdrop-blur flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-obsidian-950 p-1 rounded-xl border border-obsidian-700/70">
            <button
              onClick={() => handleModeChange('auto')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                routerMode === 'auto' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> هجين ذكي (Auto)
            </button>
            <button
              onClick={() => handleModeChange('local')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                routerMode === 'local' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" /> محلي RTX 2060
            </button>
            <button
              onClick={() => handleModeChange('cloud')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                routerMode === 'cloud' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" /> سحابي فائق
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* مفتاح الموافقة التلقائية على التيرمينال */}
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer bg-obsidian-850 px-3 py-1.5 rounded-xl border border-obsidian-700/60">
              <input
                type="checkbox"
                checked={autoApprove}
                onChange={(e) => setAutoApprove(e.target.checked)}
                className="accent-emerald-500"
              />
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>تنفيذ تلقائي للأوامر</span>
            </label>

            {artifacts.length > 0 && (
              <button
                onClick={() => setShowArtifacts(!showArtifacts)}
                className="px-3 py-1.5 rounded-xl bg-cyan-600/20 text-cyan-300 border border-cyan-500/40 text-xs font-semibold flex items-center gap-1.5 hover:bg-cyan-600/30 transition"
              >
                <Code2 className="w-4 h-4" />
                <span>الأكواد ({artifacts.length})</span>
              </button>
            )}
          </div>
        </header>

        {/* ساحة المحادثة */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {messages.length === 0 && !isRunning && (
            <div className="max-w-2xl mx-auto text-center py-16 space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-xl shadow-blue-600/20">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-white">أهلاً بك في XERIF-AI AGENT</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                وكيلك البرمجي والشخصي المستقل. اطلب كتابة أو تعديل ملفات مشاريعك، تشغيل السكربتات، البحث في الويب،
                تحليل لقطات الشاشة، أو التحدث صوتياً مباشرة.
              </p>
            </div>
          )}

          {messages.map((msg, index) => (
            <div
              key={index}
              className={`max-w-4xl mx-auto flex flex-col ${
                msg.role === 'user' ? 'items-start' : 'items-end'
              }`}
            >
              <div
                className={`w-full rounded-2xl p-4 ${
                  msg.role === 'user'
                    ? 'bg-obsidian-850 border border-obsidian-700/80 text-slate-100'
                    : 'bg-obsidian-900 border border-blue-500/20 text-slate-100 shadow-lg'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-cyan-400">
                    {msg.role === 'user' ? 'أنت' : 'XERIF-AI AGENT'}
                  </span>

                  {msg.role === 'assistant' && (
                    <div className="flex items-center gap-2">
                      {msg.meta?.model && (
                        <span
                          dir="ltr"
                          className="text-[11px] font-mono px-2 py-0.5 rounded bg-obsidian-950 text-slate-400 border border-obsidian-800"
                        >
                          {msg.meta.model}
                        </span>
                      )}
                      <button
                        onClick={() => handleSpeakMessage(msg.content)}
                        className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400 hover:text-cyan-300 transition"
                        title="استماع للرد صوتياً"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* عرض خطوات الأدوات المنفذة إن وجدت */}
                {msg.executionSteps && msg.executionSteps.length > 0 && (
                  <ExecutionTimeline steps={msg.executionSteps} />
                )}

                <div className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</div>
              </div>
            </div>
          ))}

          {/* خط الزمن الحي أثناء التفكير أو انتظار الموافقة */}
          {(isRunning || pendingApproval) && (
            <div className="max-w-4xl mx-auto">
              <ExecutionTimeline
                liveEvents={liveEvents}
                pendingApproval={pendingApproval}
                onApproveAction={handleApprovalDecision}
                isRunning={isRunning}
              />
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* شريط الإدخال السفلي */}
        <div className="p-4 border-t border-obsidian-700/70 bg-obsidian-900/90">
          <form onSubmit={handleSend} className="max-w-4xl mx-auto space-y-2">
            {attachedImages.length > 0 && (
              <div className="flex items-center gap-2 pb-1">
                {attachedImages.map((img, i) => (
                  <div key={i} className="relative group">
                    <img
                      src={img.previewUrl}
                      alt={img.name}
                      className="w-16 h-16 object-cover rounded-lg border border-cyan-500/50"
                    />
                    <button
                      type="button"
                      onClick={() => setAttachedImages((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white text-xs flex items-center justify-center"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-end gap-2 bg-obsidian-950 border border-obsidian-700 focus-within:border-blue-500 rounded-2xl p-2 transition">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                onChange={handleImageSelect}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-cyan-400 transition"
                title="إرفاق لقطة شاشة للتحليل البصري"
              >
                <ImagePlus className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => setVoiceOpen(true)}
                className="p-2.5 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-emerald-400 transition"
                title="بدء محادثة صوتية"
              >
                <Mic className="w-5 h-5" />
              </button>

              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="اكتب أمرك هنا... (مثال: أنشئ سكربت بايثون، ابحث في وثائق API، أو افحص مجلد مشروعك)"
                className="flex-1 bg-transparent border-0 focus:outline-none text-sm text-slate-100 placeholder-slate-500 py-2 px-2 resize-none max-h-36"
              />

              <button
                type="submit"
                disabled={isRunning || (!input.trim() && attachedImages.length === 0)}
                className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white transition shadow-md shadow-blue-600/20"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>
      </main>

      {/* 3. لوحة الأكواد والمعاينة الحية */}
      {showArtifacts && (
        <ArtifactsPanel artifacts={artifacts} onClose={() => setShowArtifacts(false)} />
      )}

      {/* نافذة المحادثة الصوتية */}
      <VoiceModal
        isOpen={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        sessionId={sessionId}
        onVoiceTurnComplete={({ userText, assistantText, executionSteps }) => {
          setMessages((prev) => [
            ...prev,
            { role: 'user', content: `🎤 ${userText}` },
            { role: 'assistant', content: assistantText, executionSteps },
          ]);
        }}
      />

      {/* نافذة الفهرسة والذاكرة والمهام المجدولة */}
      <SystemDrawer
        activeTab={drawerTab}
        onClose={() => setDrawerTab(null)}
        onRefreshHealth={refreshHealthAndSessions}
      />
    </div>
  );
}