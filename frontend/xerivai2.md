# Project Structure

```text
frontend/
    ├── .gitkeep
    ├── next.config.mjs
    ├── package.json
    ├── postcss.config.mjs
    ├── tailwind.config.js
    ├── xerivai2.md
├── src/
    ├── app/
        ├── globals.css
        ├── layout.js
        ├── page.js
    ├── components/
        ├── ArtifactsPanel.jsx
        ├── ExecutionTimeline.jsx
        ├── ExportModal.jsx
        ├── SettingsModal.jsx
        ├── Sidebar.jsx
        ├── SystemDrawer.jsx
        ├── VoiceModal.jsx
    ├── lib/
        ├── api.js
```


---

# Source Code

## `package.json`

```json
{
  "name": "xerif-ai-agent-frontend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev -p 3000",
    "build": "next build",
    "start": "next start -p 3000"
  },
  "dependencies": {
    "lucide-react": "^0.469.0",
    "next": "^15.1.6",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.17"
  }
}
```

---

## `tailwind.config.js`

```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#07090e',
          900: '#0d111a',
          850: '#131926',
          800: '#1a2234',
          700: '#26324b',
        },
      },
    },
  },
  plugins: [],
};
```

---

## `xerivai2.md`

```markdown

```

---

## `src\app\globals.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  color-scheme: dark;
}

body {
  background-color: #07090e;
  color: #e2e8f0;
  font-family: system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif;
}

/* شريط تمرير أنيق */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
::-webkit-scrollbar-track {
  background: #0d111a;
}
::-webkit-scrollbar-thumb {
  background: #26324b;
  border-radius: 9999px;
}
::-webkit-scrollbar-thumb:hover {
  background: #3b82f6;
}
```

---

## `src\app\layout.js`

```javascript
import './globals.css';

export const metadata = {
  title: 'XERIF-AI AGENT | مركز القيادة الذكي',
  description: 'Autonomous Multi-Tier Hybrid AI Workstation powered by RTX 2060 & Cloud Intelligence',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className="dark">
      <body className="min-h-screen bg-obsidian-950 text-slate-100 antialiased selection:bg-blue-500/30 selection:text-blue-200">
        {children}
      </body>
    </html>
  );
}
```

---

## `src\app\page.js`

```javascript
'use client';

import React, { useState, useEffect, useRef } from 'react';
import ExportModal from "../components/ExportModal";
import {
  Send,
  Square,
  Mic,
  Paperclip,
  Volume2,
  VolumeX,
  Code2,
  Cpu,
  Cloud,
  Sparkles,
  ShieldCheck,
  Link2,
  X,
  Loader2,
  PanelRightOpen,
  FolderGit2,
  Download,
  Copy,
  Check,
  Pencil,
  RotateCcw,
  ThumbsUp,
  ThumbsDown,
  FileDown,
  Wand2,
  AudioLines,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import ExecutionTimeline from '../components/ExecutionTimeline';
import ArtifactsPanel from '../components/ArtifactsPanel';
import VoiceModal from '../components/VoiceModal';
import SystemDrawer from '../components/SystemDrawer';
import SettingsModal from '../components/SettingsModal';
import {
  API_BASE,
  fetchSystemHealth,
  switchRouterMode,
  fetchConversations,
  fetchConversationById,
  updateConversationMeta,
  deleteConversationById,
  exportConversationFile,
  truncateConversation,
  stopAgentExecution,
  enhanceUserPrompt,
  streamAgentChat,
  approveAgentAction,
  synthesizeSpeech,
  importSharedChatUrl,
  saveMemoryFact,
} from '../lib/api';

function extractArtifactsFromMessage(msg) {
  if (!msg) return [];
  const artifacts = [];


  
  // 1. استخراج الملفات التي كتبها الوكيل عبر أداة fs_manager
if (Array.isArray(msg.executionSteps)) {
    for (const step of msg.executionSteps) {
      const fileContent = step.toolInput?.content || step.toolOutput?.content;
      if (
        step.toolName === 'fs_manager' &&
        (step.toolInput?.operation === 'write_file' || step.toolInput?.operation === 'patch_file') &&
        fileContent
      ) {
        const filePath = step.toolOutput?.path || step.toolInput?.targetPath || 'artifact.txt';
        const fileName = filePath.split(/[\\/]/).pop();
        const ext = (fileName.split('.').pop() || 'plaintext').toLowerCase();
        artifacts.push({
          title: fileName,
          filePath,
          language: ext,
          code: fileContent,
        });
      }
    }
  }


  // 2. استخراج أي مقاطع برمجية داخل النص النهائي إن لم تُستخرج من الأداة
  if (artifacts.length === 0 && msg.content) {
    const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let match;
    let idx = 1;
    while ((match = regex.exec(msg.content)) !== null) {
      const lang = match[1] || 'plaintext';
      artifacts.push({
        title: `snippet_${idx++}.${lang}`,
        language: lang,
        code: match[2].trim(),
      });
    }
  }

  return artifacts;
}

const STARTER_CARDS = [
  {
    title: 'تحليل معماري عميق',
    desc: 'افحص بنية مشروعي الحالي في src/ وقارنها بأفضل الممارسات الهندسية.',
    prompt: 'افحص بنية مشروعي الحالي XERIF-AI AGENT في مجلد src/ وقدّم تحليلاً معمارياً مفصلاً لأبرز نقاط القوة والفرص التحسينية.',
  },
  {
    title: 'بناء ميزة متعددة الملفات',
    desc: 'أنشئ وحدة برمجية متكاملة واختبرها ذاتياً في الطرفية.',
    prompt: 'أنشئ سكريبت Node.js متكامل للتحقق من سلامة جميع ملفات JSON في المشروع واختبر تشغيله في الطرفية.',
  },
  {
    title: 'البحث في الذاكرة الدلالية',
    desc: 'استرجع الخلاصات من المحادثات المستوردة والملفات المفهرسة.',
    prompt: 'ابحث في ذاكرتك الدلالية عن المحادثات المستوردة والقرارات المعمارية السابقة ولخّصها في نقاط واضحة.',
  },
  {
    title: 'أتمتة مهمة مجدولة',
    desc: 'أنشئ مهمة استباقية تعمل تلقائياً في الخلفية بجدول Cron.',
    prompt: 'أنشئ مهمة مجدولة يومية عند الساعة التاسعة صباحاً تقوم بفحص حالة النظام وتحديث فهرس الكود.',
  },
];

export default function XerifCommandCenter() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [sessionId, setSessionId] = useState('xerif-main-session');
  const [sessionTitle, setSessionTitle] = useState('مركز القيادة الذكي');
  const [workspacePath, setWorkspacePath] = useState('E:\\XERIF-AI AGENT\\workspace');
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [routerMode, setRouterMode] = useState('auto');
  const [autoApprove, setAutoApprove] = useState(false);
  const [health, setHealth] = useState(null);

  const [isRunning, setIsRunning] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const [liveEvents, setLiveEvents] = useState([]);
  const [pendingApproval, setPendingApproval] = useState(null);

  const [attachedImages, setAttachedImages] = useState([]);
  const [attachedTextFiles, setAttachedTextFiles] = useState([]);
  const [artifacts, setArtifacts] = useState([]);
  const [modifiedFiles, setModifiedFiles] = useState([]);
  const [showArtifacts, setShowArtifacts] = useState(false);

  const [editingMsgIdx, setEditingMsgIdx] = useState(null);
  const [editingMsgText, setEditingMsgText] = useState('');
  const [copiedMsgIdx, setCopiedMsgIdx] = useState(null);
  const [speakingIdx, setSpeakingIdx] = useState(null);

  const [voiceOpen, setVoiceOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [sharedUrlInput, setSharedUrlInput] = useState('');
  const [importingUrl, setImportingUrl] = useState(false);
  const [importError, setImportError] = useState('');

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const abortControllerRef = useRef(null);
  const activeAudioRef = useRef(null);
  const recognitionRef = useRef(null);

  const refreshHealthAndSessions = async () => {
    try {
      const [h, c] = await Promise.all([fetchSystemHealth(), fetchConversations()]);
      setHealth(h);
      if (h?.router?.activeMode) setRouterMode(h.router.activeMode);
      if (c?.conversations) {
        setConversations(c.conversations);
        const currentMeta = c.conversations.find((item) => item.sessionId === sessionId);
        if (currentMeta?.title) setSessionTitle(currentMeta.title);
      }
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
    setEditingMsgIdx(null);
    try {
      const res = await fetchConversationById(id);
      const conv = res?.conversation || {};
      const loadedMsgs = conv.messages || [];
      setSessionTitle(conv.title || 'محادثة جديدة');
      if (conv.activeWorkspace) setWorkspacePath(conv.activeWorkspace);
      setMessages(loadedMsgs);

      // استرجاع جميع الملفات المعدّلة وآخر الأكواد المكتوبة في الجلسة
      const sessionModified = new Set();
      let latestArtifacts = [];
      for (const m of loadedMsgs) {
        if (m.role === 'assistant') {
          const extracted = extractArtifactsFromMessage(m);
          if (extracted.length > 0) {
            latestArtifacts = extracted;
            extracted.forEach((art) => {
              if (art.filePath) sessionModified.add(art.filePath);
            });
          }
        }
      }
      setArtifacts(latestArtifacts);
      setModifiedFiles(Array.from(sessionModified));
    } catch {
      setMessages([]);
      setArtifacts([]);
      setModifiedFiles([]);
    }
  };

  const handleNewChat = () => {
    const newId = `session-${Date.now()}`;
    setSessionId(newId);
    setSessionTitle('جلسة عمل جديدة');
    setMessages([]);
    setLiveEvents([]);
    setPendingApproval(null);
    setArtifacts([]);
    setModifiedFiles([]);
    setShowArtifacts(false);
  };

  const handleChangeWorkspace = async () => {
    const nextPath = window.prompt('أدخل مسار مجلد العمل الجديد:', workspacePath);
    if (nextPath && nextPath.trim()) {
      setWorkspacePath(nextPath.trim());
      await updateConversationMeta(sessionId, { activeWorkspace: nextPath.trim() });
    }
  };

  const handlePinSession = async (targetId, isPinned) => {
    await updateConversationMeta(targetId, { isPinned });
    await refreshHealthAndSessions();
  };

  const handleRenameSession = async (targetId, title) => {
    await updateConversationMeta(targetId, { title });
    if (targetId === sessionId) setSessionTitle(title);
    await refreshHealthAndSessions();
  };

  const handleDeleteSession = async (targetId) => {
    await deleteConversationById(targetId);
    if (targetId === sessionId) handleNewChat();
    await refreshHealthAndSessions();
  };

  const handleExportSession = async (targetId, format = 'md') => {
    const res = await exportConversationFile(targetId, format);
    if (res?.success && res?.content) {
      const blob = new Blob([res.content], { type: res.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.filename;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    if (!sharedUrlInput.trim() || importingUrl) return;

    setImportingUrl(true);
    setImportError('');
    try {
      const res = await importSharedChatUrl(sharedUrlInput.trim());
      if (!res.success || !res.importedSessionId) {
        throw new Error(res.error || 'فشل استيراد المحادثة من الرابط.');
      }
      setImportModalOpen(false);
      setSharedUrlInput('');
      await refreshHealthAndSessions();
      await loadSession(res.importedSessionId);
    } catch (err) {
      setImportError(err.message);
    } finally {
      setImportingUrl(false);
    }
  };

  const handleModeChange = async (newMode) => {
    setRouterMode(newMode);
    await switchRouterMode(newMode);
    await refreshHealthAndSessions();
  };

  const processFiles = (files) => {
    files.forEach((file) => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result);
          const base64 = result.split(',')[1];
          setAttachedImages((prev) => [
            ...prev,
            { name: file.name || 'pasted-image.png', mimeType: file.type || 'image/png', base64, previewUrl: result },
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          setAttachedTextFiles((prev) => [
            ...prev,
            { name: file.name, content: String(reader.result).slice(0, 12000) },
          ]);
        };
        reader.readAsText(file);
      }
    });
  };

  const handleFileSelect = (e) => {
    processFiles(Array.from(e.target.files || []));
    e.target.value = '';
  };

  const handlePaste = (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const files = items
      .filter((item) => item.kind === 'file')
      .map((item) => item.getAsFile())
      .filter(Boolean);
    if (files.length > 0) {
      e.preventDefault();
      processFiles(files);
    }
  };

  const handleEnhancePrompt = async () => {
    if (!input.trim() || isEnhancing) return;
    setIsEnhancing(true);
    try {
      const res = await enhanceUserPrompt(input, sessionId);
      if (res?.success && res?.enhancedPrompt) {
        setInput(res.enhancedPrompt);
      }
    } finally {
      setIsEnhancing(false);
    }
  };

  const toggleLiveDictation = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceOpen(true);
      return;
    }

    if (isDictating && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsDictating(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = /[\u0600-\u06FF]/.test(input) || !input ? 'ar-SA' : 'en-US';
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onend = () => setIsDictating(false);
    recognition.onerror = () => setIsDictating(false);
    recognitionRef.current = recognition;
    setIsDictating(true);
    recognition.start();
  };

  const executePromptStream = async (promptText, imgs = []) => {
    setIsRunning(true);
    setLiveEvents([]);
    setPendingApproval(null);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await streamAgentChat(
        {
          sessionId,
          message: promptText,
          taskType: imgs.length > 0 ? 'vision' : 'reasoning',
          modeOverride: routerMode,
          autoApproveDestructive: autoApprove,
          images: imgs,
        },
        (evt) => {
          if (evt.type === 'done') {
            setIsRunning(false);
            setLiveEvents([]);
            const assistantMsg = {
              role: 'assistant',
              content: evt.response,
              executionSteps: evt.executionSteps || [],
              meta: evt.meta,
            };
            setMessages((prev) => [...prev, assistantMsg]);

            if (Array.isArray(evt.modifiedFiles) && evt.modifiedFiles.length > 0) {
              setModifiedFiles((prev) => Array.from(new Set([...prev, ...evt.modifiedFiles])));
            }

            const extracted = extractArtifactsFromMessage(assistantMsg);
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
        },
        controller.signal
      );
    } catch (err) {
      setIsRunning(false);
      if (err.name !== 'AbortError') {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: `⚠️ تعذر الاتصال بالخادم: ${err.message}` },
        ]);
      }
    }
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if ((!input.trim() && attachedImages.length === 0 && attachedTextFiles.length === 0) || isRunning) return;

    const filesPrefix = attachedTextFiles
      .map((f) => `[مرفق ملف: ${f.name}]\n\`\`\`\n${f.content}\n\`\`\``)
      .join('\n\n');

    const userText = [filesPrefix, input.trim() || 'حلل المرفقات بدقة.'].filter(Boolean).join('\n\n');
    const currentImages = attachedImages.map(({ base64, mimeType }) => ({ base64, mimeType }));
    const previewUrls = attachedImages.map((img) => img.previewUrl);

    setMessages((prev) => [...prev, { role: 'user', content: userText, images: previewUrls }]);
    setInput('');
    setAttachedImages([]);
    setAttachedTextFiles([]);

    await executePromptStream(userText, currentImages);
  };

  const handleStopGeneration = async () => {
    abortControllerRef.current?.abort();
    await stopAgentExecution(sessionId);
    setIsRunning(false);
    setLiveEvents([]);
  };

  const handleEditResend = async (msgIdx) => {
    if (!editingMsgText.trim() || isRunning) return;
    const updatedPrompt = editingMsgText.trim();
    setEditingMsgIdx(null);
    await truncateConversation(sessionId, msgIdx);
    setMessages((prev) => [...prev.slice(0, msgIdx), { role: 'user', content: updatedPrompt }]);
    await executePromptStream(updatedPrompt, []);
  };

  const handleRegenerateResponse = async (assistantIdx, extraCritique = '') => {
    if (isRunning) return;
    const prevUserIdx = assistantIdx - 1;
    const prevUserMsg = messages[prevUserIdx];
    if (!prevUserMsg || prevUserMsg.role !== 'user') return;

    const promptToRun = extraCritique
      ? `${prevUserMsg.content}\n\n[ملاحظة تحسين على الإجابة السابقة]: ${extraCritique}`
      : prevUserMsg.content;

    await truncateConversation(sessionId, prevUserIdx);
    setMessages((prev) => [...prev.slice(0, prevUserIdx), { role: 'user', content: promptToRun }]);
    await executePromptStream(promptToRun, []);
  };

  const handleApprovalDecision = async (approvalId, approved) => {
    setPendingApproval(null);
    setIsRunning(true);
    try {
      const res = await approveAgentAction(approvalId, approved);
      setIsRunning(false);
      const assistantMsg = {
        role: 'assistant',
        content: res.response,
        executionSteps: res.executionSteps || [],
        meta: res.meta,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      const extracted = extractArtifactsFromMessage(assistantMsg);
      if (extracted.length > 0) {
        setArtifacts(extracted);
        setShowArtifacts(true);
      }
      refreshHealthAndSessions();
    } catch (err) {
      setIsRunning(false);
      setMessages((prev) => [...prev, { role: 'assistant', content: `⚠️ خطأ: ${err.message}` }]);
    }
  };

  const handleCopyText = async (text, idx) => {
    await navigator.clipboard.writeText(text);
    setCopiedMsgIdx(idx);
    setTimeout(() => setCopiedMsgIdx(null), 1800);
  };

  const handleSpeakToggle = async (text, idx) => {
    if (speakingIdx === idx) {
      activeAudioRef.current?.pause();
      window.speechSynthesis?.cancel();
      setSpeakingIdx(null);
      return;
    }

    setSpeakingIdx(idx);
    try {
      const res = await synthesizeSpeech(text);
      if (res?.audioUrl) {
        const audio = new Audio(`${API_BASE}${res.audioUrl}`);
        activeAudioRef.current = audio;
        audio.onended = () => setSpeakingIdx(null);
        audio.play();
        return;
      }
    } catch {
      // الاعتماد على نطق المتصفح كبديل فوري
    }

    if ('speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(text.replace(/```[\s\S]*?```/g, ''));
      utter.lang = /[\u0600-\u06FF]/.test(text) ? 'ar-SA' : 'en-US';
      utter.onend = () => setSpeakingIdx(null);
      window.speechSynthesis.speak(utter);
    } else {
      setSpeakingIdx(null);
    }
  };

  const handleDownloadSingleMarkdown = (text, idx) => {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xerif_response_${idx + 1}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-obsidian-950">
      {/* 1. الشريط الجانبي القابل للطي */}
      <Sidebar
        isOpen={sidebarOpen}
        onToggleCollapse={() => setSidebarOpen(false)}
        conversations={conversations}
        activeSessionId={sessionId}
        onSelectSession={loadSession}
        onNewChat={handleNewChat}
        onImportSharedChat={() => {
          setImportError('');
          setImportModalOpen(true);
        }}
        onPinSession={handlePinSession}
        onRenameSession={handleRenameSession}
        onExportSession={handleExportSession}
        onDeleteSession={handleDeleteSession}
        health={health}
        onOpenSystemDrawer={(t) => setDrawerTab(t)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* 2. منطقة العمل الرئيسية */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* الشريط العلوي المتكامل */}
        <header className="h-16 px-4 border-b border-obsidian-700/70 bg-obsidian-900/75 backdrop-blur flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700 text-slate-300"
                title="فتح القائمة الجانبية"
              >
                <PanelRightOpen className="w-4 h-4" />
              </button>
            )}

            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate max-w-[220px]">{sessionTitle}</div>
              <button
                onClick={handleChangeWorkspace}
                dir="ltr"
                className="text-[11px] font-mono text-slate-400 hover:text-cyan-300 flex items-center gap-1 truncate max-w-[220px]"
                title="تغيير مسار مجلد العمل"
              >
                <FolderGit2 className="w-3 h-3 shrink-0" />
                <span className="truncate">{workspacePath}</span>
              </button>
            </div>
          </div>

          {/* أزرار التوجيه الثلاثة */}
          <div className="flex items-center gap-1 bg-obsidian-950 p-1 rounded-xl border border-obsidian-700/70">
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

          {/* أزرار الأمان والتصدير واستوديو الأكواد */}
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer bg-obsidian-850 px-3 py-1.5 rounded-xl border border-obsidian-700/60">
              <input
                type="checkbox"
                checked={autoApprove}
                onChange={(e) => setAutoApprove(e.target.checked)}
                className="accent-emerald-500"
              />
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="hidden xl:inline">تنفيذ تلقائي للأوامر</span>
            </label>

            <button
              onClick={() => handleExportSession(sessionId, 'md')}
              className="px-3 py-1.5 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 border border-obsidian-700/60 text-xs text-slate-300 flex items-center gap-1.5 transition"
              title="تصدير الجلسة"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden md:inline">تصدير الجلسة</span>
            </button>

            <button
              onClick={() => setShowArtifacts(!showArtifacts)}
              className="px-3 py-1.5 rounded-xl bg-cyan-600/20 text-cyan-300 border border-cyan-500/40 text-xs font-semibold flex items-center gap-1.5 hover:bg-cyan-600/30 transition"
            >
              <Code2 className="w-4 h-4" />
              <span>استوديو الأكواد ({artifacts.length})</span>
            </button>
          </div>
        </header>

        {/* ساحة المحادثة */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {messages.length === 0 && !isRunning && (
            <div className="max-w-3xl mx-auto py-10 space-y-8">
              <div className="text-center space-y-3">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-xl shadow-blue-600/20">
                  <Sparkles className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-white">أهلاً بك في XERIF-AI AGENT</h2>
                <p className="text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
                  وكيلك الهندسي المستقل. ابدأ بأحد المسارات السريعة أدناه أو اكتب أمرك مباشرة:
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {STARTER_CARDS.map((card, i) => (
                  <button
                    key={i}
                    onClick={() => setInput(card.prompt)}
                    className="p-4 rounded-2xl bg-obsidian-900/90 hover:bg-obsidian-850 border border-obsidian-700/80 hover:border-blue-500/50 text-right transition space-y-1.5"
                  >
                    <div className="text-sm font-bold text-cyan-300">{card.title}</div>
                    <div className="text-xs text-slate-400 leading-relaxed">{card.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, index) => {
            const msgBlocks = msg.role === 'assistant' ? extractArtifactsFromMessage(msg) : [];

            return (
              <div
                key={index}
                className={`group max-w-4xl mx-auto flex flex-col ${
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
                  {/* شريط المعلومات العلوي */}
                  <div className="flex items-center justify-between mb-2.5 gap-2">
                    <span className="text-xs font-bold text-cyan-400">
                      {msg.role === 'user' ? 'أنت' : 'XERIF-AI AGENT'}
                    </span>

                    {msg.role === 'user' ? (
                      <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition">
                        <button
                          onClick={() => handleCopyText(msg.content, index)}
                          className="px-2 py-1 rounded-lg hover:bg-obsidian-800 text-[11px] text-slate-300 flex items-center gap-1"
                        >
                          {copiedMsgIdx === index ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>نسخ</span>
                        </button>
                        <button
                          onClick={() => {
                            setEditingMsgIdx(index);
                            setEditingMsgText(msg.content);
                          }}
                          className="px-2 py-1 rounded-lg hover:bg-obsidian-800 text-[11px] text-slate-300 flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5 text-blue-400" />
                          <span>تعديل وإعادة إرسال</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        {msg.meta?.model && (
                          <span
                            dir="ltr"
                            className="text-[11px] font-mono px-2 py-0.5 rounded bg-obsidian-950 text-slate-400 border border-obsidian-800"
                          >
                            {msg.meta.model}
                          </span>
                        )}
                        {msg.meta?.durationMs > 0 && (
                          <span dir="ltr" className="text-[11px] font-mono text-slate-500">
                            {(msg.meta.durationMs / 1000).toFixed(1)}s
                          </span>
                        )}
                        {msgBlocks.length > 0 && (
                          <button
                            onClick={() => {
                              setArtifacts(msgBlocks);
                              setShowArtifacts(true);
                            }}
                            className="px-2 py-0.5 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[11px] flex items-center gap-1"
                          >
                            <Code2 className="w-3 h-3" />
                            <span>فتح في استوديو الأكواد ({msgBlocks.length})</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* الصور المرفقة في رسالة المستخدم */}
                  {Array.isArray(msg.images) && msg.images.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2.5">
                      {msg.images.map((src, i) => (
                        <img key={i} src={src} alt="attachment" className="w-24 h-24 object-cover rounded-xl border border-obsidian-700" />
                      ))}
                    </div>
                  )}

                  {/* سجل التنفيذ المستقل */}
                  {msg.executionSteps && msg.executionSteps.length > 0 && (
                    <ExecutionTimeline steps={msg.executionSteps} />
                  )}

                  {/* محتوى الرسالة أو محرر التعديل */}
                  {editingMsgIdx === index ? (
                    <div className="space-y-2">
                      <textarea
                        rows={3}
                        value={editingMsgText}
                        onChange={(e) => setEditingMsgText(e.target.value)}
                        className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-blue-500 text-sm text-slate-100 focus:outline-none"
                      />
                      <div className="flex items-center justify-end gap-2 text-xs">
                        <button
                          onClick={() => setEditingMsgIdx(null)}
                          className="px-3 py-1.5 rounded-lg bg-obsidian-800 text-slate-300"
                        >
                          إلغاء
                        </button>
                        <button
                          onClick={() => handleEditResend(index)}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold"
                        >
                          حفظ وإعادة إرسال
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</div>
                  )}

                  {/* شريط أدوات Gemini السفلي على كل رد للوكيل */}
                  {msg.role === 'assistant' && (
                    <div className="mt-3 pt-2.5 border-t border-obsidian-800/80 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                      <button
                        onClick={() => handleCopyText(msg.content, index)}
                        className="px-2 py-1 rounded-lg hover:bg-obsidian-850 hover:text-white flex items-center gap-1 transition"
                      >
                        {copiedMsgIdx === index ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>نسخ الرد</span>
                      </button>

                      <button
                        onClick={() => handleSpeakToggle(msg.content, index)}
                        className="px-2 py-1 rounded-lg hover:bg-obsidian-850 hover:text-cyan-300 flex items-center gap-1 transition"
                      >
                        {speakingIdx === index ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
                        <span>{speakingIdx === index ? 'إيقاف الصوت' : 'قراءة صوتية'}</span>
                      </button>

                      <button
                        onClick={() => handleRegenerateResponse(index)}
                        className="px-2 py-1 rounded-lg hover:bg-obsidian-850 hover:text-blue-300 flex items-center gap-1 transition"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>إعادة التوليد</span>
                      </button>

                      <button
                        onClick={() =>
                          saveMemoryFact({
                            key: `positive_feedback_${Date.now()}`,
                            content: `أسلوب إجابة مفضل لدى المستخدم: ${msg.content.slice(0, 220)}`,
                            category: 'preference',
                            importance: 7,
                          })
                        }
                        className="px-2 py-1 rounded-lg hover:bg-obsidian-850 hover:text-emerald-400 flex items-center gap-1 transition"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>مفيد</span>
                      </button>

                      <button
                        onClick={() =>
                          handleRegenerateResponse(index, 'الرد السابق غير دقيق أو ناقص، راجع التفاصيل وقدّم إجابة أدق.')
                        }
                        className="px-2 py-1 rounded-lg hover:bg-obsidian-850 hover:text-amber-400 flex items-center gap-1 transition"
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                        <span>غير دقيق</span>
                      </button>

                      <button
                        onClick={() => handleDownloadSingleMarkdown(msg.content, index)}
                        className="px-2 py-1 rounded-lg hover:bg-obsidian-850 hover:text-slate-200 flex items-center gap-1 transition"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>تحميل كملف Markdown</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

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

        {/* شريط الإدخال العائم بمستوى Gemini */}
        <div className="p-4 border-t border-obsidian-700/70 bg-obsidian-900/90">
          <form onSubmit={handleSend} className="max-w-4xl mx-auto space-y-2">
            {(attachedImages.length > 0 || attachedTextFiles.length > 0) && (
              <div className="flex flex-wrap items-center gap-2 pb-1">
                {attachedImages.map((img, i) => (
                  <div key={`img-${i}`} className="relative">
                    <img
                      src={img.previewUrl}
                      alt={img.name}
                      className="w-16 h-16 object-cover rounded-xl border border-cyan-500/50"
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
                {attachedTextFiles.map((file, i) => (
                  <div
                    key={`file-${i}`}
                    className="px-2.5 py-1.5 rounded-xl bg-obsidian-850 border border-obsidian-700 text-xs text-cyan-300 flex items-center gap-2"
                  >
                    <span dir="ltr" className="font-mono">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachedTextFiles((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-rose-400 hover:text-rose-300"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-end gap-1.5 bg-obsidian-950 border border-obsidian-700 focus-within:border-blue-500 rounded-2xl p-2 transition">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,.js,.jsx,.ts,.tsx,.py,.json,.md,.txt,.css,.html"
                multiple
                onChange={handleFileSelect}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-cyan-400 transition"
                title="إرفاق صورة أو ملف"
              >
                <Paperclip className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={handleEnhancePrompt}
                disabled={!input.trim() || isEnhancing}
                className="p-2.5 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-amber-400 disabled:opacity-40 transition"
                title="تحسين البرومبت"
              >
                {isEnhancing ? <Loader2 className="w-5 h-5 animate-spin text-amber-400" /> : <Wand2 className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={toggleLiveDictation}
                className={`p-2.5 rounded-xl transition ${
                  isDictating
                    ? 'bg-rose-600/20 text-rose-400 animate-pulse'
                    : 'hover:bg-obsidian-850 text-slate-400 hover:text-emerald-400'
                }`}
                title="إدخال صوتي مباشر"
              >
                <Mic className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => setVoiceOpen(true)}
                className="p-2.5 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-purple-400 transition"
                title="جلسة حوار صوتية كاملة (Whisper + EdgeTTS)"
              >
                <AudioLines className="w-5 h-5" />
              </button>

              <textarea
                rows={1}
                dir="auto"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onPaste={handlePaste}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="اكتب أمرك هنا... (Enter للإرسال، Shift+Enter لسطر جديد، Ctrl+V للصق صورة)"
                className="flex-1 bg-transparent border-0 focus:outline-none text-sm text-slate-100 placeholder-slate-500 py-2 px-2 resize-none max-h-40"
              />

              {isRunning ? (
                <button
                  type="button"
                  onClick={handleStopGeneration}
                  className="px-3.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 transition shadow-md shadow-rose-600/20"
                  title="إيقاف التوليد"
                >
                  <Square className="w-4 h-4" />
                  <span>إيقاف التوليد</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim() && attachedImages.length === 0 && attachedTextFiles.length === 0}
                  className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white transition shadow-md shadow-blue-600/20"
                  title="إرسال"
                >
                  <Send className="w-5 h-5" />
                </button>
              )}
            </div>
          </form>
        </div>
      </main>

      {/* 3. لوحة الأكواد القابلة لتغيير الحجم */}
      {showArtifacts && (
        <ArtifactsPanel
          artifacts={artifacts}
          modifiedFiles={modifiedFiles}
          workspacePath={workspacePath}
          onClose={() => setShowArtifacts(false)}
        />
      )}

      {/* نافذة استيراد رابط محادثة */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-obsidian-900 border border-obsidian-700 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
                <Link2 className="w-4 h-4" />
                <span>استيراد محادثة مُشاركة (Gemini / ChatGPT)</span>
              </div>
              <button
                onClick={() => !importingUrl && setImportModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-3 text-xs">
              <p className="text-slate-400 leading-relaxed">
                الصق رابط المشاركة العام وسيستخرج المتصفح الخفي المحادثة ويعطيها عنواناً عربياً ذكياً ويفهرسها في الذاكرة:
              </p>
              <input
                type="url"
                dir="ltr"
                required
                value={sharedUrlInput}
                onChange={(e) => setSharedUrlInput(e.target.value)}
                placeholder="https://share.gemini.google/..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-cyan-500 focus:outline-none text-slate-100 font-mono"
              />

              {importError && (
                <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/40 text-rose-300">
                  ⚠️ {importError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={importingUrl}
                  onClick={() => setImportModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={importingUrl || !sharedUrlInput.trim()}
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-semibold flex items-center gap-2"
                >
                  {importingUrl && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{importingUrl ? 'جاري الاستيراد...' : 'استيراد وفتح الجلسة'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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

      <SystemDrawer
        activeTab={drawerTab}
        onClose={() => setDrawerTab(null)}
        onRefreshHealth={refreshHealthAndSessions}
      />

      <ExportModal isOpen={exportModalOpen} onClose={() => setExportModalOpen(false)} sessionId={sessionId} />
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={refreshHealthAndSessions}
      />
    </div>
  );
}
```

---

## `src\components\ArtifactsPanel.jsx`

```javascript
'use client';

import React, { useState } from 'react';
import { Code2, Eye, Copy, Check, Download, X, Save, FolderCheck } from 'lucide-react';
import { writeArtifactToDisk } from '../lib/api';

const EXT_MAP = {
  javascript: 'js',
  js: 'js',
  jsx: 'jsx',
  typescript: 'ts',
  tsx: 'tsx',
  python: 'py',
  py: 'py',
  html: 'html',
  css: 'css',
  json: 'json',
  bash: 'sh',
  powershell: 'ps1',
  markdown: 'md',
  md: 'md',
};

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
  const [isResizing, setIsResizing] = useState(false);
  const [savePath, setSavePath] = useState('');
  const [showSaveBar, setShowSaveBar] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');

  if ((!artifacts || artifacts.length === 0) && modifiedFiles.length === 0) return null;

  const active = artifacts[Math.min(selectedIdx, Math.max(0, artifacts.length - 1))] || {
    language: 'plaintext',
    code: '',
  };
  const isHtml = active.language === 'html' || active.code.trim().startsWith('<!DOCTYPE html');
  const resolvedExt = EXT_MAP[active.language?.toLowerCase()] || 'txt';

  const startResize = (e) => {
    e.preventDefault();
    setIsResizing(true);
    const startX = e.clientX;
    const startW = panelWidth;
    const onMove = (moveEvent) => {
      const delta = moveEvent.clientX - startX;
      setPanelWidth(Math.min(820, Math.max(360, startW + delta)));
    };
    const onUp = () => {
      setIsResizing(false);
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
    const filename = active.title || `xerif_artifact_${selectedIdx + 1}.${resolvedExt}`;
    const blob = new Blob([active.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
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
                  {art.title || `Snippet #${idx + 1}`} ({art.language || 'code'})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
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
            type="button"
            onClick={() => setViewMode('code')}
            className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 ${
              viewMode === 'code' ? 'bg-obsidian-800 text-cyan-300 font-semibold' : 'text-slate-400'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" /> الكود المصدري
          </button>
          {isHtml && (
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 ${
                viewMode === 'preview' ? 'bg-obsidian-800 text-emerald-300 font-semibold' : 'text-slate-400'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> معاينة حية
            </button>
          )}
          <button
            type="button"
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
            type="button"
            onClick={handleCopy}
            className="px-2.5 py-1 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-xs text-slate-300 flex items-center gap-1"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'تم النسخ' : 'نسخ الكود'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="px-2.5 py-1 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-xs text-slate-300 flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تحميل الملف</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const defaultName = active.title || `generated_${selectedIdx + 1}.${resolvedExt}`;
              setSavePath(`${workspacePath}\\${defaultName}`);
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
            className={`w-full h-full bg-white border-0 ${isResizing ? 'pointer-events-none' : ''}`}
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
```

---

## `src\components\ExecutionTimeline.jsx`

```javascript
'use client';

import React, { useState, memo } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  Loader2,
  ShieldAlert,
  BrainCircuit,
  Copy,
  Check,
} from 'lucide-react';

const SENSITIVE_KEY_PATTERN = /api[-_]?key|password|passwd|token|secret|authorization|credential/i;

function maskSensitiveData(data) {
  if (!data || typeof data !== 'object') return data;
  try {
    return JSON.parse(
      JSON.stringify(data, (key, value) => {
        if (key && SENSITIVE_KEY_PATTERN.test(key) && typeof value === 'string') {
          return value.length > 8 ? `${value.slice(0, 4)}...${value.slice(-4)}` : '********';
        }
        return value;
      })
    );
  } catch {
    return data;
  }
}

const ExecutionTimeline = memo(function ExecutionTimeline({
  steps = [],
  liveEvents = [],
  pendingApproval = null,
  onApproveAction,
  isRunning = false,
}) {
  const [expanded, setExpanded] = useState(true);
  const [copiedStepIdx, setCopiedStepIdx] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);

  if (steps.length === 0 && liveEvents.length === 0 && !pendingApproval && !isRunning) {
    return null;
  }

  const visibleLiveEvents = liveEvents.slice(-10);

  const handleCopyPayload = async (payload, idx) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(maskSensitiveData(payload), null, 2));
      setCopiedStepIdx(idx);
      setTimeout(() => setCopiedStepIdx(null), 1800);
    } catch {
      // تجاهل أخطاء الحافظة في البيئات المقيدة
    }
  };

  const handleApprovalClick = async (approvalId, approved) => {
    if (!onApproveAction || submittingId === approvalId) return;
    setSubmittingId(approvalId);
    try {
      await onApproveAction(approvalId, approved);
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="my-2 rounded-xl bg-obsidian-950/90 border border-obsidian-700/80 overflow-hidden text-xs">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full px-3.5 py-2 bg-obsidian-900/90 flex items-center justify-between text-slate-300 hover:text-white transition"
      >
        <div className="flex items-center gap-2">
          {isRunning ? (
            <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
          ) : (
            <BrainCircuit className="w-4 h-4 text-cyan-400" />
          )}
          <span className="font-semibold">
            {isRunning
              ? 'الوكيل يفكر وينفذ الخطوات الآن...'
              : `سجل التنفيذ المستقل (${steps.length} خطوات)`}
          </span>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {expanded && (
        <div className="p-3 space-y-2.5">
          {/* عرض آخر 10 أحداث حية أثناء التنفيذ */}
          {isRunning && visibleLiveEvents.length > 0 && (
            <div className="space-y-1.5 border-r-2 border-cyan-500/50 pr-3">
              {visibleLiveEvents.map((ev, i) => (
                <div
                  key={ev.id || `${ev.type}-${ev.timestamp || i}`}
                  className="text-slate-300 flex items-start gap-2"
                >
                  <span className="text-cyan-400 font-mono shrink-0">[{ev.type}]</span>
                  <span className="break-words">
                    {ev.message || ev.thought || (ev.toolName ? `تشغيل الأداة: ${ev.toolName}` : '')}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* عرض الخطوات المكتملة */}
          {steps.map((step, idx) => {
            const safeInput = step.toolInput ? maskSensitiveData(step.toolInput) : null;

            return (
              <div
                key={step.id || `${step.toolName}-${step.durationMs || 0}-${idx}`}
                className="p-2.5 rounded-lg bg-obsidian-900 border border-obsidian-800 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-slate-200">
                    {step.status === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : step.status === 'error' ? (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                    <span className="font-mono text-cyan-300">{step.toolName}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {safeInput && (
                      <button
                        type="button"
                        onClick={() => handleCopyPayload(safeInput, idx)}
                        className="px-1.5 py-0.5 rounded bg-obsidian-950 hover:bg-obsidian-800 text-[10px] text-slate-400 hover:text-slate-200 flex items-center gap-1 transition"
                        title="نسخ معاملات الأداة"
                      >
                        {copiedStepIdx === idx ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedStepIdx === idx ? 'نُسخ' : 'نسخ'}</span>
                      </button>
                    )}
                    {step.durationMs > 0 && (
                      <span className="text-[11px] text-slate-500 font-mono" dir="ltr">
                        {step.durationMs}ms
                      </span>
                    )}
                  </div>
                </div>

                {step.thought && (
                  <p className="text-slate-400 leading-relaxed break-words">{step.thought}</p>
                )}

                {safeInput && (
                  <pre
                    dir="ltr"
                    className="p-2 rounded bg-obsidian-950 text-[11px] text-slate-300 overflow-x-auto max-h-56 font-mono"
                  >
                    {JSON.stringify(safeInput, null, 2)}
                  </pre>
                )}
              </div>
            );
          })}

          {/* بطاقة طلب الموافقة البشرية للأدوات الخطرة (Human-in-the-Loop) */}
          {pendingApproval && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-300 font-bold">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>تأكيد أمني مطلوب قبل تنفيذ: {pendingApproval.toolName}</span>
              </div>
              <pre
                dir="ltr"
                className="p-2 rounded bg-obsidian-950 text-[11px] text-amber-200 overflow-x-auto max-h-56 font-mono"
              >
                {JSON.stringify(
                  maskSensitiveData(pendingApproval.arguments || pendingApproval.toolArgs),
                  null,
                  2
                )}
              </pre>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={submittingId === pendingApproval.approvalId}
                  onClick={() => handleApprovalClick(pendingApproval.approvalId, true)}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5 transition"
                >
                  {submittingId === pendingApproval.approvalId && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>موافقة وتنفيذ الآن</span>
                </button>
                <button
                  type="button"
                  disabled={submittingId === pendingApproval.approvalId}
                  onClick={() => handleApprovalClick(pendingApproval.approvalId, false)}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-600 disabled:opacity-50 text-white font-semibold transition"
                >
                  رفض وإلغاء
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

export default ExecutionTimeline;
```

---

## `src\components\ExportModal.jsx`

```javascript
﻿'use client';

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
```

---

## `src\components\SettingsModal.jsx`

```javascript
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
```

---

## `src\components\Sidebar.jsx`

```javascript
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
```

---

## `src\components\SystemDrawer.jsx`

```javascript
'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  FolderSearch,
  Database,
  Clock,
  Play,
  Trash2,
  Plus,
  Loader2,
  Search,
  Power,
} from 'lucide-react';
import {
  indexCodebaseDirectory,
  fetchMemoryFacts,
  saveMemoryFact,
  fetchMemoryVectors,
  deleteMemoryVector,
  fetchCronTasks,
  createCronTask,
  toggleCronTask,
  runCronTaskNow,
  deleteCronTask,
} from '../lib/api';

export default function SystemDrawer({ activeTab, onClose, onRefreshHealth }) {
  const [tab, setTab] = useState(activeTab || 'indexer');

  // حالة الفهرسة
  const [dirPath, setDirPath] = useState('E:\\XERIF-AI AGENT\\backend\\src');
  const [indexing, setIndexing] = useState(false);
  const [indexResult, setIndexResult] = useState(null);

  // حالة الذاكرة والمتجهات
  const [facts, setFacts] = useState([]);
  const [vectors, setVectors] = useState([]);
  const [vectorQuery, setVectorQuery] = useState('');
  const [factKey, setFactKey] = useState('');
  const [factContent, setFactContent] = useState('');

  // حالة الجدولة
  const [tasks, setTasks] = useState([]);
  const [taskName, setTaskName] = useState('');
  const [taskCron, setTaskCron] = useState('0 9 * * *');
  const [taskPrompt, setTaskPrompt] = useState('');

  useEffect(() => {
    if (activeTab) setTab(activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (!activeTab) return;
    if (tab === 'memory') {
      loadFacts();
      loadVectors('');
    }
    if (tab === 'cron') loadTasks();
  }, [tab, activeTab]);

  if (!activeTab) return null;

  const loadFacts = async () => {
    const res = await fetchMemoryFacts();
    if (res.success) setFacts(res.facts || []);
  };

  const loadVectors = async (q = '') => {
    const res = await fetchMemoryVectors(q);
    if (res.success) setVectors(res.chunks || []);
  };

  const loadTasks = async () => {
    const res = await fetchCronTasks();
    if (res.success) setTasks(res.tasks || []);
  };

  const handleIndex = async (e) => {
    e.preventDefault();
    setIndexing(true);
    setIndexResult(null);
    try {
      const res = await indexCodebaseDirectory(dirPath);
      setIndexResult(res.stats || res);
      if (onRefreshHealth) onRefreshHealth();
    } finally {
      setIndexing(false);
    }
  };

  const handleAddFact = async (e) => {
    e.preventDefault();
    if (!factKey.trim() || !factContent.trim()) return;
    await saveMemoryFact({ key: factKey, content: factContent, category: 'project', importance: 8 });
    setFactKey('');
    setFactContent('');
    await loadFacts();
    await loadVectors(vectorQuery);
    if (onRefreshHealth) onRefreshHealth();
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskName.trim() || !taskPrompt.trim()) return;
    await createCronTask({
      name: taskName,
      cronExpression: taskCron,
      prompt: taskPrompt,
      autoApproveDestructive: true,
    });
    setTaskName('');
    setTaskPrompt('');
    await loadTasks();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl rounded-2xl bg-obsidian-900 border border-obsidian-700 overflow-hidden shadow-2xl">
        <div className="px-4 py-3 bg-obsidian-950 border-b border-obsidian-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab('indexer')}
              className={`px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 ${
                tab === 'indexer' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-obsidian-800'
              }`}
            >
              <FolderSearch className="w-4 h-4" /> الفهرسة
            </button>
            <button
              onClick={() => setTab('memory')}
              className={`px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 ${
                tab === 'memory' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-obsidian-800'
              }`}
            >
              <Database className="w-4 h-4" /> خزنة الذاكرة الدلالية
            </button>
            <button
              onClick={() => setTab('cron')}
              className={`px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 ${
                tab === 'cron' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-obsidian-800'
              }`}
            >
              <Clock className="w-4 h-4" /> المهام الاستباقية
            </button>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-obsidian-800 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[78vh] overflow-y-auto text-xs space-y-5">
          {tab === 'indexer' && (
            <form onSubmit={handleIndex} className="space-y-3">
              <p className="text-slate-300 leading-relaxed">
                حدد مسار مجلد المشروع ليقوم نموذج <code className="text-cyan-400">nomic-embed-text</code>{' '}
                على كرت RTX 2060 بفهرسة جميع الملفات البرمجية محلياً:
              </p>
              <input
                type="text"
                dir="ltr"
                value={dirPath}
                onChange={(e) => setDirPath(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 text-slate-200 font-mono"
                placeholder="E:\XERIF-AI AGENT\backend\src"
              />
              <button
                type="submit"
                disabled={indexing}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-2"
              >
                {indexing && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{indexing ? 'جاري الفهرسة المحلية...' : 'بدء الفهرسة الشاملة الآن'}</span>
              </button>
              {indexResult && (
                <pre dir="ltr" className="p-3 rounded-xl bg-obsidian-950 text-emerald-300 font-mono overflow-x-auto">
                  {JSON.stringify(indexResult, null, 2)}
                </pre>
              )}
            </form>
          )}

          {tab === 'memory' && (
            <div className="space-y-5">
              {/* إضافة قاعدة جديدة للذاكرة */}
              <form onSubmit={handleAddFact} className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={factKey}
                  onChange={(e) => setFactKey(e.target.value)}
                  placeholder="مفتاح (مثال: preferred_stack)"
                  className="px-3 py-2 rounded-lg bg-obsidian-950 border border-obsidian-700 text-slate-200"
                />
                <input
                  type="text"
                  value={factContent}
                  onChange={(e) => setFactContent(e.target.value)}
                  placeholder="القاعدة أو المعلومة الدائمة..."
                  className="px-3 py-2 rounded-lg bg-obsidian-950 border border-obsidian-700 text-slate-200"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center justify-center gap-1"
                >
                  <Plus className="w-4 h-4" /> إضافة قاعدة ذاكرة
                </button>
              </form>

              {/* الحقائق المحفوظة */}
              <div className="space-y-2">
                <div className="font-bold text-slate-300">القواعد والحقائق الدائمة ({facts.length})</div>
                {facts.map((f, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-800">
                    <div className="font-mono text-cyan-400 font-bold">{f.key}</div>
                    <div className="text-slate-300 mt-1">{f.content}</div>
                  </div>
                ))}
              </div>

              {/* البحث وحذف القطع المتجهة */}
              <div className="space-y-2 border-t border-obsidian-800 pt-4">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-2.5" />
                    <input
                      type="text"
                      value={vectorQuery}
                      onChange={(e) => setVectorQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && loadVectors(vectorQuery)}
                      placeholder="ابحث داخل المتجهات المفهرسة..."
                      className="w-full pr-8 pl-3 py-2 rounded-lg bg-obsidian-950 border border-obsidian-700 text-slate-200"
                    />
                  </div>
                  <button
                    onClick={() => loadVectors(vectorQuery)}
                    className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold"
                  >
                    بحث دلالي
                  </button>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {vectors.map((v) => (
                    <div
                      key={v.id}
                      className="p-2.5 rounded-xl bg-obsidian-950 border border-obsidian-800 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div dir="ltr" className="text-[11px] font-mono text-cyan-400 truncate">
                          {v.source}
                        </div>
                        <p className="text-slate-300 mt-1 line-clamp-2">{v.content}</p>
                      </div>
                      <button
                        onClick={async () => {
                          await deleteMemoryVector(v.id);
                          await loadVectors(vectorQuery);
                          if (onRefreshHealth) onRefreshHealth();
                        }}
                        className="p-1.5 rounded-lg bg-rose-600/20 text-rose-400 hover:bg-rose-600/30 shrink-0"
                        title="حذف المتجه"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'cron' && (
            <div className="space-y-4">
              <form onSubmit={handleCreateTask} className="space-y-2.5 bg-obsidian-950 p-3.5 rounded-xl border border-obsidian-800">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={taskName}
                    onChange={(e) => setTaskName(e.target.value)}
                    placeholder="اسم المهمة الدورية"
                    className="px-3 py-2 rounded-lg bg-obsidian-900 border border-obsidian-700 text-slate-200"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={taskCron}
                    onChange={(e) => setTaskCron(e.target.value)}
                    placeholder="0 9 * * *"
                    className="px-3 py-2 rounded-lg bg-obsidian-900 border border-obsidian-700 text-slate-200 font-mono"
                  />
                </div>
                <textarea
                  rows={2}
                  value={taskPrompt}
                  onChange={(e) => setTaskPrompt(e.target.value)}
                  placeholder="الأمر الذي سينفذه الوكيل تلقائياً في الموعد المحدد..."
                  className="w-full px-3 py-2 rounded-lg bg-obsidian-900 border border-obsidian-700 text-slate-200"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold"
                >
                  إضافة مهمة مجدولة
                </button>
              </form>

              <div className="space-y-2">
                {tasks.map((t) => (
                  <div
                    key={t.taskId}
                    className="p-3 rounded-xl bg-obsidian-950 border border-obsidian-800 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-slate-200 flex items-center gap-2">
                        <span>{t.name}</span>
                        <span dir="ltr" className="text-amber-400 font-mono text-[11px]">
                          ({t.cronExpression})
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded ${
                            t.enabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700 text-slate-400'
                          }`}
                        >
                          {t.enabled ? 'مفعّلة' : 'متوقفة'}
                        </span>
                      </div>
                      <div className="text-slate-400 mt-0.5">{t.prompt}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={async () => {
                          await toggleCronTask(t.taskId);
                          await loadTasks();
                        }}
                        className="p-2 rounded-lg bg-blue-600/20 text-blue-300 hover:bg-blue-600/30"
                        title="تفعيل / إيقاف"
                      >
                        <Power className="w-4 h-4" />
                      </button>
                      <button
                        onClick={async () => {
                          await runCronTaskNow(t.taskId);
                          await loadTasks();
                        }}
                        className="p-2 rounded-lg bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30"
                        title="تشغيل الآن"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                      <button
                        onClick={async () => {
                          await deleteCronTask(t.taskId);
                          await loadTasks();
                        }}
                        className="p-2 rounded-lg bg-rose-600/20 text-rose-300 hover:bg-rose-600/30"
                        title="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

---

## `src\components\VoiceModal.jsx`

```javascript
'use client';

import React, { useState, useRef } from 'react';
import { Mic, Square, X, Volume2, Loader2 } from 'lucide-react';
import { sendVoiceChat, API_BASE } from '../lib/api';

export default function VoiceModal({ isOpen, onClose, sessionId, onVoiceTurnComplete }) {
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [statusText, setStatusText] = useState('اضغط على الميكروفون وتحدث مع XERIF-AI AGENT');
  const [transcript, setTranscript] = useState('');
  const [replyText, setReplyText] = useState('');

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  if (!isOpen) return null;

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await processAudio(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setStatusText('جاري الاستماع إليك... اضغط إيقاف عند الانتهاء');
    } catch (err) {
      setStatusText(`تعذر الوصول للميكروفون: ${err.message}`);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const processAudio = async (audioBlob) => {
    setProcessing(true);
    setStatusText('جاري تفريغ الصوت محلياً على RTX 2060 وتحليل الطلب...');
    try {
      const res = await sendVoiceChat(audioBlob, sessionId);
      if (!res.success) throw new Error(res.error || 'Voice chat failed');

      setTranscript(res.userTranscript);
      setReplyText(res.agentResponse);
      setStatusText('يرد XERIF-AI AGENT صوتياً الآن...');

      if (res.audioUrl) {
        const audio = new Audio(`${API_BASE}${res.audioUrl}`);
        audio.play();
      }

      if (onVoiceTurnComplete) {
        onVoiceTurnComplete({
          userText: res.userTranscript,
          assistantText: res.agentResponse,
          executionSteps: res.executionSteps || [],
        });
      }
    } catch (err) {
      setStatusText(`خطأ: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-obsidian-900 border border-obsidian-700 p-6 shadow-2xl space-y-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 rounded-lg hover:bg-obsidian-800 text-slate-400"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 text-xs border border-cyan-500/30">
            <Volume2 className="w-3.5 h-3.5" /> وضع المحادثة الصوتية المباشرة
          </div>
          <h2 className="text-xl font-bold text-white">XERIF-AI Voice Companion</h2>
          <p className="text-xs text-slate-400">{statusText}</p>
        </div>

        {/* زر الميكروفون التفاعلي */}
        <div className="flex justify-center py-4">
          {processing ? (
            <div className="w-24 h-24 rounded-full bg-blue-600/20 border-2 border-blue-500 flex items-center justify-center">
              <Loader2 className="w-10 h-10 text-blue-400 animate-spin" />
            </div>
          ) : recording ? (
            <button
              onClick={stopRecording}
              className="w-24 h-24 rounded-full bg-rose-600 hover:bg-rose-500 flex items-center justify-center shadow-lg shadow-rose-600/40 animate-pulse transition"
            >
              <Square className="w-9 h-9 text-white" />
            </button>
          ) : (
            <button
              onClick={startRecording}
              className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 hover:scale-105 flex items-center justify-center shadow-lg shadow-blue-600/30 transition"
            >
              <Mic className="w-10 h-10 text-white" />
            </button>
          )}
        </div>

        {(transcript || replyText) && (
          <div className="space-y-3 text-xs bg-obsidian-950 p-4 rounded-xl border border-obsidian-800 max-h-56 overflow-y-auto">
            {transcript && (
              <div>
                <span className="text-cyan-400 font-bold">أنت: </span>
                <span className="text-slate-200">{transcript}</span>
              </div>
            )}
            {replyText && (
              <div className="pt-2 border-t border-obsidian-800">
                <span className="text-emerald-400 font-bold">XERIF-AI: </span>
                <span className="text-slate-200 leading-relaxed">{replyText}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
```

---

## `src\lib\api.js`

```javascript
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050';


export async function exportConversationFile(
  sessionId,
  format = 'gemini_zip',
  includeSteps = true,
  scope = 'single'
) {
  const params = new URLSearchParams({
    format,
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

  if (format === 'pdf' || format === 'gemini_zip') {
    const blob = await res.blob();
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    const fallbackExt = format === 'pdf' ? 'pdf' : 'zip';
    const filename = match ? decodeURIComponent(match[1]) : `${sessionId}.${fallbackExt}`;
    return { success: true, isBinary: true, blob, filename };
  }

  return res.json();
}

export async function importConversationFromFile(filename, content) {
  const res = await fetch(`${API_BASE}/api/agent/conversations/import-file`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, content }),
  });
  return res.json();
}




export async function fetchSystemHealth() {
  const res = await fetch(`${API_BASE}/api/health`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Backend offline');
  return res.json();
}

export async function switchRouterMode(mode) {
  const res = await fetch(`${API_BASE}/api/router/mode`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode }),
  });
  return res.json();
}

export async function fetchConversations() {
  const res = await fetch(`${API_BASE}/api/agent/conversations`, { cache: 'no-store' });
  return res.json();
}

export async function fetchConversationById(sessionId) {
  const res = await fetch(`${API_BASE}/api/agent/conversations/${encodeURIComponent(sessionId)}`, {
    cache: 'no-store',
  });
  return res.json();
}

export async function updateConversationMeta(sessionId, payload) {
  const res = await fetch(`${API_BASE}/api/agent/conversations/${encodeURIComponent(sessionId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function deleteConversationById(sessionId) {
  const res = await fetch(`${API_BASE}/api/agent/conversations/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
  });
  return res.json();
}



export async function truncateConversation(sessionId, fromIndex) {
  const res = await fetch(
    `${API_BASE}/api/agent/conversations/${encodeURIComponent(sessionId)}/truncate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromIndex }),
    }
  );
  return res.json();
}

export async function stopAgentExecution(sessionId) {
  const res = await fetch(`${API_BASE}/api/agent/stop`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId }),
  });
  return res.json();
}

export async function enhanceUserPrompt(draft, sessionId = null) {
  const res = await fetch(`${API_BASE}/api/agent/prompt-enhance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ draft, sessionId }),
  });
  return res.json();
}

export async function approveAgentAction(approvalId, approved) {
  const res = await fetch(`${API_BASE}/api/agent/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approvalId, approved }),
  });
  return res.json();
}

export async function streamAgentChat(payload, onEvent, signal = null) {
  const response = await fetch(`${API_BASE}/api/agent/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    ...(signal ? { signal } : {}),
  });

  if (!response.ok || !response.body) {
    throw new Error(`HTTP Error ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n\n');
    buffer = parts.pop() || '';

    for (const part of parts) {
      const line = part.trim();
      if (line.startsWith('data: ')) {
        try {
          const parsed = JSON.parse(line.slice(6));
          onEvent(parsed);
        } catch {
          // تجاهل أي حزمة جزئية
        }
      }
    }
  }
}

export async function synthesizeSpeech(text) {
  const res = await fetch(`${API_BASE}/api/voice/speak`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  return res.json();
}

export async function sendVoiceChat(audioBlob, sessionId) {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'recording.webm');
  formData.append('sessionId', sessionId);

  const res = await fetch(`${API_BASE}/api/voice/chat`, {
    method: 'POST',
    body: formData,
  });
  return res.json();
}

export async function indexCodebaseDirectory(directoryPath) {
  const res = await fetch(`${API_BASE}/api/agent/memory/index-codebase`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ directoryPath }),
  });
  return res.json();
}

export async function fetchMemoryFacts() {
  const res = await fetch(`${API_BASE}/api/agent/memory/facts`, { cache: 'no-store' });
  return res.json();
}

export async function saveMemoryFact(factPayload) {
  const res = await fetch(`${API_BASE}/api/agent/memory/fact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(factPayload),
  });
  return res.json();
}

export async function fetchMemoryVectors(q = '') {
  const res = await fetch(`${API_BASE}/api/agent/memory/vectors?q=${encodeURIComponent(q)}`, {
    cache: 'no-store',
  });
  return res.json();
}

export async function deleteMemoryVector(id) {
  const res = await fetch(`${API_BASE}/api/agent/memory/vectors/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return res.json();
}

export async function fetchCronTasks() {
  const res = await fetch(`${API_BASE}/api/cron/tasks`, { cache: 'no-store' });
  return res.json();
}

export async function createCronTask(taskPayload) {
  const res = await fetch(`${API_BASE}/api/cron/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(taskPayload),
  });
  return res.json();
}

export async function toggleCronTask(taskId) {
  const res = await fetch(`${API_BASE}/api/cron/tasks/${encodeURIComponent(taskId)}/toggle`, {
    method: 'PATCH',
  });
  return res.json();
}

export async function runCronTaskNow(taskId) {
  const res = await fetch(`${API_BASE}/api/cron/tasks/${encodeURIComponent(taskId)}/run`, {
    method: 'POST',
  });
  return res.json();
}

export async function deleteCronTask(taskId) {
  const res = await fetch(`${API_BASE}/api/cron/tasks/${encodeURIComponent(taskId)}`, {
    method: 'DELETE',
  });
  return res.json();
}

export async function importSharedChatUrl(url) {
  const res = await fetch(`${API_BASE}/api/agent/import-shared-chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  return res.json();
}

export async function writeArtifactToDisk(targetPath, content) {
  const res = await fetch(`${API_BASE}/api/agent/write-artifact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetPath, content }),
  });
  return res.json();
}

export async function fetchAgentSettings() {
  const res = await fetch(`${API_BASE}/api/agent/settings`, { cache: 'no-store' });
  return res.json();
}

export async function saveAgentSettings(payload) {
  const res = await fetch(`${API_BASE}/api/agent/settings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}
```

---

