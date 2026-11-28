'use client';

import React, { useState, useEffect, useRef } from 'react';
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
  Bot,
  Zap,
  Layers,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import ExecutionTimeline from '../components/ExecutionTimeline';
import ArtifactsPanel from '../components/ArtifactsPanel';
import VoiceModal from '../components/VoiceModal';
import SystemDrawer from '../components/SystemDrawer';
import SettingsModal from '../components/SettingsModal';
import ExportModal from '../components/ExportModal';
import MarkdownRenderer from '../components/MarkdownRenderer';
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

  if (Array.isArray(msg.executionSteps)) {
    for (const step of msg.executionSteps) {
      if (
        (step.toolName === 'create_document' || step.toolName === 'convert_document') &&
        step.toolOutput?.path
      ) {
        const filePath = step.toolOutput.path;
        const fileName = step.toolOutput.fileName || filePath.split(/[\\/]/).pop() || 'document';
        const ext = (step.toolOutput.format || fileName.split('.').pop() || 'pdf').toLowerCase();

        artifacts.push({
          title: fileName,
          filePath,
          language: ext,
          sizeBytes: step.toolOutput.sizeBytes || 0,
          code: step.toolInput?.content || '',
          previewUrl:
            step.toolOutput.previewUrl ||
            `/api/workspace/file?path=${encodeURIComponent(filePath)}`,
          downloadUrl:
            step.toolOutput.downloadUrl ||
            `/api/workspace/file?path=${encodeURIComponent(filePath)}&download=1`,
          isBinaryDocument: ['pdf', 'docx'].includes(ext),
        });
        continue;
      }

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
    title: 'بناء وحدة برمجية متكاملة',
    desc: 'أنشئ ملفاً تنفيذياً واختبره ذاتياً في الطرفية المعزولة.',
    prompt: 'أنشئ سكريبت Node.js متكامل للتحقق من سلامة جميع ملفات JSON في المشروع واختبر تشغيله في الطرفية.',
  },
  {
    title: 'استرجاع الذاكرة الدلالية',
    desc: 'ابحث في المحادثات المستوردة والملفات المفهرسة ولخّص القرارات.',
    prompt: 'ابحث في ذاكرتك الدلالية عن المحادثات المستوردة والقرارات المعمارية السابقة ولخّصها في نقاط واضحة.',
  },
  {
    title: 'أتمتة مهمة استباقية',
    desc: 'أنشئ مهمة مجدولة تعمل تلقائياً في الخلفية بنظام Cron.',
    prompt: 'أنشئ مهمة مجدولة يومية عند الساعة التاسعة صباحاً تقوم بفحص حالة النظام وتحديث فهرس الكود.',
  },
];

const SLASH_COMMANDS = [
  { cmd: '/pdf ', label: 'إنشاء ملف PDF', desc: 'توليد تقرير أو مستند PDF منسق' },
  { cmd: '/docx ', label: 'إنشاء ملف Word', desc: 'توليد مستند DOCX قابل للتعديل' },
  { cmd: '/review ', label: 'تدقيق أمني ومعماري', desc: 'تحليل جراحي للكود واستخراج الثغرات' },
  { cmd: '/build ', label: 'بناء وتنفيذ مستقل', desc: 'إنشاء ملفات وتشغيلها في مساحة العمل' },
  { cmd: '/memory ', label: 'بحث في الذاكرة الدلالية', desc: 'استرجاع القرارات والمحادثات المستوردة' },
  { cmd: '/cron ', label: 'جدولة مهمة استباقية', desc: 'إضافة مهمة تلقائية في الخلفية' },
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
  const [feedbackGiven, setFeedbackGiven] = useState({});

  const [voiceOpen, setVoiceOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [sharedUrlInput, setSharedUrlInput] = useState('');
  const [importingUrl, setImportingUrl] = useState(false);
  const [importError, setImportError] = useState('');

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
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

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [input]);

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
    setFeedbackGiven({});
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

  const normalizeSlashCommand = (rawText) => {
    if (rawText.startsWith('/pdf ')) {
      return `أنشئ مستند PDF احترافي ومنسق باللغة المناسبة باستخدام أداة create_document حول الموضوع التالي:\n\n${rawText.slice(5)}`;
    }
    if (rawText.startsWith('/docx ')) {
      return `أنشئ مستند Word بصيغة DOCX احترافي ومنسق باستخدام أداة create_document حول الموضوع التالي:\n\n${rawText.slice(6)}`;
    }
    if (rawText.startsWith('/review ')) {
      return `قم بمراجعة هذا الكود واستخراج الثغرات الأمنية والمنطقية مع تقديم الحل البديل:\n\n${rawText.slice(8)}`;
    }
    if (rawText.startsWith('/memory ')) {
      return `ابحث في ذاكرتك الدلالية والمحادثات المستوردة عن: ${rawText.slice(8)}`;
    }
    if (rawText.startsWith('/cron ')) {
      return `أنشئ مهمة مجدولة استباقية (Cron): ${rawText.slice(6)}`;
    }
    if (rawText.startsWith('/build ')) {
      return rawText.slice(7);
    }
    return rawText;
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
              setSidebarOpen(false);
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

    const cleanedPrompt = normalizeSlashCommand(input.trim());
    const userText = [filesPrefix, cleanedPrompt || 'حلل المرفقات بدقة.'].filter(Boolean).join('\n\n');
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
    try {
      await stopAgentExecution(sessionId);
    } catch {
      // تجاهل أخطاء الإيقاف إذا كان الطلب قد انتهى بالفعل
    }
    setIsRunning(false);
    setLiveEvents([]);
  };

  const handleEditResend = async (msgIdx) => {
    if (!editingMsgText.trim() || isRunning) return;
    const updatedPrompt = editingMsgText.trim();
    setEditingMsgIdx(null);

    try {
      await truncateConversation(sessionId, msgIdx);
    } catch (err) {
      console.warn('[Truncate Warning]:', err?.message || err);
    }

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

    try {
      await truncateConversation(sessionId, prevUserIdx);
    } catch (err) {
      console.warn('[Truncate Warning]:', err?.message || err);
    }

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
        setSidebarOpen(false);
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

  const handleOpenSnippetInStudio = (snippetObj) => {
    setArtifacts((prev) => {
      const exists = prev.some((a) => a.code === snippetObj.code);
      return exists ? prev : [...prev, snippetObj];
    });
    setShowArtifacts(true);
    setSidebarOpen(false);
  };

  const showSlashMenu = input.startsWith('/') && !input.includes(' ') && input.length <= 12;

  return (
    <div className="flex h-screen overflow-hidden bg-obsidian-950 text-slate-100">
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
      <main className="flex-1 flex flex-col min-w-0 relative">
        {/* الشريط العلوي المتوازن */}
        <header className="h-15 py-2.5 px-5 border-b border-obsidian-800/80 bg-obsidian-950/85 backdrop-blur-md flex items-center justify-between gap-3 z-10">
          <div className="flex items-center gap-3 min-w-0">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-xl bg-obsidian-900 hover:bg-obsidian-850 border border-obsidian-700/70 text-slate-300 transition shrink-0"
                title="فتح القائمة الجانبية"
              >
                <PanelRightOpen className="w-4 h-4" />
              </button>
            )}

            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate max-w-[230px]">{sessionTitle}</div>
              <button
                onClick={handleChangeWorkspace}
                dir="ltr"
                className="text-[11px] font-mono text-slate-400 hover:text-cyan-300 flex items-center gap-1 truncate max-w-[230px] transition"
                title="تغيير مسار مجلد العمل"
              >
                <FolderGit2 className="w-3 h-3 shrink-0 text-cyan-500/80" />
                <span className="truncate">{workspacePath}</span>
              </button>
            </div>
          </div>

          {/* أزرار التوجيه الثلاثة */}
          <div className="flex items-center gap-1 bg-obsidian-900/90 p-1 rounded-xl border border-obsidian-800 shrink-0">
            <button
              onClick={() => handleModeChange('auto')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                routerMode === 'auto'
                  ? 'bg-gradient-to-l from-blue-600 to-cyan-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> هجين ذكي (Auto)
            </button>
            <button
              onClick={() => handleModeChange('local')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                routerMode === 'local'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" /> محلي RTX 2060
            </button>
            <button
              onClick={() => handleModeChange('cloud')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                routerMode === 'cloud'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" /> سحابي فائق
            </button>
          </div>

          {/* أزرار الأمان والتصدير واستوديو الأكواد */}
          <div className="flex items-center gap-2 shrink-0">
            <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer bg-obsidian-900/80 hover:bg-obsidian-850 px-3 py-1.5 rounded-xl border border-obsidian-800 transition">
              <input
                type="checkbox"
                checked={autoApprove}
                onChange={(e) => setAutoApprove(e.target.checked)}
                className="accent-emerald-500 rounded"
              />
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="hidden xl:inline">تنفيذ تلقائي</span>
            </label>

            <button
              onClick={() => setExportModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-obsidian-900/80 hover:bg-obsidian-850 border border-obsidian-800 text-xs text-slate-300 flex items-center gap-1.5 transition"
              title="تصدير ومزامنة الجلسة (Gemini / Claude / PDF)"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden md:inline">تصدير الجلسة</span>
            </button>

            <button
              onClick={() => {
                const nextState = !showArtifacts;
                setShowArtifacts(nextState);
                if (nextState) setSidebarOpen(false);
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                showArtifacts
                  ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/50'
                  : 'bg-cyan-600/15 text-cyan-300 border-cyan-500/30 hover:bg-cyan-600/25'
              }`}
            >
              <Code2 className="w-4 h-4" />
              <span>استوديو الأكواد ({artifacts.length})</span>
            </button>
          </div>
        </header>

        {/* ساحة المحادثة بتصميم تحريري نظيف (Claude / Gemini Style) */}
        <div className="flex-1 overflow-y-auto px-4 md:px-8 py-8">
          <div className="max-w-3xl mx-auto space-y-8">
            {messages.length === 0 && !isRunning && (
              <div className="py-10 space-y-8 animate-message-in">
                <div className="text-center space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-600 via-cyan-500 to-teal-400 p-[1px] shadow-2xl shadow-cyan-500/15">
                    <div className="w-full h-full rounded-2xl bg-obsidian-950 flex items-center justify-center">
                      <Sparkles className="w-8 h-8 text-cyan-400" />
                    </div>
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight text-white">
                    مرحباً بك في <span className="text-transparent bg-clip-text bg-gradient-to-l from-cyan-400 to-blue-400">XERIF-AI AGENT</span>
                  </h2>
                  <p className="text-sm text-slate-400 max-w-lg mx-auto leading-relaxed">
                    وكيلك الهندسي المستقل بمعالجة هجينة وذاكرة دلالية. اختر مساراً سريعاً أو اكتب <code className="text-cyan-300 font-mono">/</code> للأوامر المختصرة:
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {STARTER_CARDS.map((card, i) => (
                    <button
                      key={i}
                      onClick={() => setInput(card.prompt)}
                      className="group p-4 rounded-2xl bg-obsidian-900/60 hover:bg-obsidian-900 border border-obsidian-800 hover:border-cyan-500/40 text-start transition-all duration-200 space-y-1.5"
                    >
                      <div className="text-sm font-bold text-slate-100 group-hover:text-cyan-300 transition-colors flex items-center justify-between">
                        <span>{card.title}</span>
                        <Zap className="w-3.5 h-3.5 text-slate-600 group-hover:text-cyan-400 transition-colors" />
                      </div>
                      <div className="text-xs text-slate-400 leading-relaxed">{card.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              const msgBlocks = !isUser ? extractArtifactsFromMessage(msg) : [];

              if (isUser) {
                return (
                  <div key={index} className="group flex flex-col items-start animate-message-in">
                    <div className="max-w-[85%] md:max-w-[78%] rounded-2xl rounded-tr-sm bg-obsidian-850/95 border border-obsidian-700/70 px-4 py-3.5 shadow-md">
                      {Array.isArray(msg.images) && msg.images.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-2.5">
                          {msg.images.map((src, i) => (
                            <img
                              key={i}
                              src={src}
                              alt="attachment"
                              className="w-24 h-24 object-cover rounded-xl border border-obsidian-700"
                            />
                          ))}
                        </div>
                      )}

                      {editingMsgIdx === index ? (
                        <div className="space-y-2.5 min-w-[280px] sm:min-w-[420px]">
                          <textarea
                            rows={3}
                            dir="auto"
                            value={editingMsgText}
                            onChange={(e) => setEditingMsgText(e.target.value)}
                            className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-cyan-500 text-sm text-slate-100 focus:outline-none leading-relaxed"
                          />
                          <div className="flex items-center justify-end gap-2 text-xs">
                            <button
                              onClick={() => setEditingMsgIdx(null)}
                              className="px-3 py-1.5 rounded-lg bg-obsidian-800 hover:bg-obsidian-700 text-slate-300 transition"
                            >
                              إلغاء
                            </button>
                            <button
                              onClick={() => handleEditResend(index)}
                              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold transition"
                            >
                              حفظ وإعادة إرسال
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div dir="auto" className="text-[15px] leading-[1.75] text-slate-100 whitespace-pre-wrap break-words">
                          {msg.content}
                        </div>
                      )}
                    </div>

                    {editingMsgIdx !== index && (
                      <div className="mt-1.5 px-1 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity text-[11px] text-slate-400">
                        <button
                          onClick={() => handleCopyText(msg.content, index)}
                          className="px-2 py-1 rounded-md hover:bg-obsidian-850 hover:text-slate-200 flex items-center gap-1 transition"
                          title="نسخ الرسالة"
                        >
                          {copiedMsgIdx === index ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>نسخ</span>
                        </button>
                        <button
                          onClick={() => {
                            setEditingMsgIdx(index);
                            setEditingMsgText(msg.content);
                          }}
                          className="px-2 py-1 rounded-md hover:bg-obsidian-850 hover:text-cyan-300 flex items-center gap-1 transition"
                          title="تعديل وإعادة إرسال"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>تعديل</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div key={index} className="group flex items-start gap-3.5 animate-message-in">
                  <div className="mt-1 shrink-0 w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600/20 to-cyan-500/20 border border-cyan-500/35 flex items-center justify-center shadow-sm">
                    <Bot className="w-4 h-4 text-cyan-400" />
                  </div>

                  <div className="flex-1 min-w-0 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold tracking-wide text-slate-200">XERIF-AI</span>
                        {msg.meta?.model && (
                          <span
                            dir="ltr"
                            className="text-[10.5px] font-mono px-2 py-0.5 rounded-full bg-obsidian-900 text-slate-400 border border-obsidian-800 flex items-center gap-1"
                          >
                            <Layers className="w-2.5 h-2.5 text-cyan-500" />
                            {msg.meta.model}
                          </span>
                        )}
                        {msg.meta?.durationMs > 0 && (
                          <span dir="ltr" className="text-[10.5px] font-mono text-slate-500">
                            {(msg.meta.durationMs / 1000).toFixed(1)}s
                          </span>
                        )}
                      </div>

                      {msgBlocks.length > 0 && (
                        <button
                          onClick={() => {
                            setArtifacts(msgBlocks);
                            setShowArtifacts(true);
                            setSidebarOpen(false);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[11px] font-medium flex items-center gap-1.5 transition"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          <span>فتح في استوديو الأكواد ({msgBlocks.length})</span>
                        </button>
                      )}
                    </div>

                    {msg.executionSteps && msg.executionSteps.length > 0 && (
                      <ExecutionTimeline steps={msg.executionSteps} />
                    )}

                    <MarkdownRenderer
                      content={msg.content}
                      onOpenInStudio={handleOpenSnippetInStudio}
                    />

                    <div className="pt-2 flex flex-wrap items-center gap-1 text-slate-400">
                      <button
                        onClick={() => handleCopyText(msg.content, index)}
                        className="p-1.5 rounded-lg hover:bg-obsidian-850 hover:text-white flex items-center gap-1 text-[11px] transition"
                        title="نسخ الرد كاملاً"
                      >
                        {copiedMsgIdx === index ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">تم النسخ</span>
                          </>
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        onClick={() => handleSpeakToggle(msg.content, index)}
                        className={`p-1.5 rounded-lg hover:bg-obsidian-850 transition ${
                          speakingIdx === index ? 'text-rose-400 bg-rose-500/10' : 'hover:text-cyan-300'
                        }`}
                        title={speakingIdx === index ? 'إيقاف القراءة الصوتية' : 'قراءة صوتية'}
                      >
                        {speakingIdx === index ? (
                          <VolumeX className="w-3.5 h-3.5" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        onClick={() => handleRegenerateResponse(index)}
                        className="p-1.5 rounded-lg hover:bg-obsidian-850 hover:text-blue-300 transition"
                        title="إعادة توليد الإجابة"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>

                      <div className="h-3.5 w-[1px] bg-obsidian-800 mx-1" />

                      <button
                        onClick={() => {
                          setFeedbackGiven((prev) => ({ ...prev, [index]: 'up' }));
                          saveMemoryFact({
                            key: `positive_feedback_${Date.now()}`,
                            content: `أسلوب إجابة مفضل لدى المستخدم: ${msg.content.slice(0, 220)}`,
                            category: 'preference',
                            importance: 7,
                          });
                        }}
                        className={`p-1.5 rounded-lg hover:bg-obsidian-850 transition ${
                          feedbackGiven[index] === 'up' ? 'text-emerald-400 bg-emerald-500/10' : 'hover:text-emerald-400'
                        }`}
                        title="إجابة مفيدة (حفظ التفضيل في الذاكرة)"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => {
                          setFeedbackGiven((prev) => ({ ...prev, [index]: 'down' }));
                          handleRegenerateResponse(index, 'الرد السابق غير دقيق أو ناقص، راجع التفاصيل وقدّم إجابة أدق.');
                        }}
                        className={`p-1.5 rounded-lg hover:bg-obsidian-850 transition ${
                          feedbackGiven[index] === 'down' ? 'text-amber-400 bg-amber-500/10' : 'hover:text-amber-400'
                        }`}
                        title="غير دقيق (إعادة التوليد مع تحسين)"
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleDownloadSingleMarkdown(msg.content, index)}
                        className="p-1.5 rounded-lg hover:bg-obsidian-850 hover:text-slate-200 transition"
                        title="تحميل الرد كملف Markdown"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {(isRunning || pendingApproval) && (
              <div className="flex items-start gap-3.5 animate-message-in">
                <div className="mt-1 shrink-0 w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center">
                  <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
                </div>
                <div className="flex-1 min-w-0">
                  <ExecutionTimeline
                    liveEvents={liveEvents}
                    pendingApproval={pendingApproval}
                    onApproveAction={handleApprovalDecision}
                    isRunning={isRunning}
                  />
                </div>
              </div>
            )}

            <div ref={chatEndRef} className="h-4" />
          </div>
        </div>

        {/* شريط الإدخال العائم بمستوى Gemini و Claude */}
        <div className="px-4 pb-4 pt-2 bg-gradient-to-t from-obsidian-950 via-obsidian-950 to-transparent">
          <form onSubmit={handleSend} className="max-w-3xl mx-auto relative">
            {showSlashMenu && (
              <div className="absolute bottom-full mb-2 right-0 left-0 bg-obsidian-900 border border-obsidian-700 rounded-2xl shadow-2xl p-1.5 z-20">
                <div className="px-3 py-1 text-[11px] font-semibold text-slate-400">أوامر سريعة</div>
                {SLASH_COMMANDS.filter((c) => c.cmd.startsWith(input)).map((item) => (
                  <button
                    key={item.cmd}
                    type="button"
                    onClick={() => {
                      setInput(item.cmd);
                      textareaRef.current?.focus();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-obsidian-850 flex items-center justify-between text-start transition"
                  >
                    <div>
                      <span dir="ltr" className="font-mono text-xs font-bold text-cyan-400">
                        {item.cmd.trim()}
                      </span>
                      <span className="mx-2 text-xs font-semibold text-slate-200">{item.label}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">{item.desc}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="bg-obsidian-900/95 border border-obsidian-700/90 focus-within:border-cyan-500/70 focus-within:shadow-lg focus-within:shadow-cyan-500/5 rounded-2xl p-2.5 transition-all">
              {(attachedImages.length > 0 || attachedTextFiles.length > 0) && (
                <div className="flex flex-wrap items-center gap-2 pb-2.5 mb-2 border-b border-obsidian-800">
                  {attachedImages.map((img, i) => (
                    <div key={`img-${i}`} className="relative group">
                      <img
                        src={img.previewUrl}
                        alt={img.name}
                        className="w-14 h-14 object-cover rounded-xl border border-cyan-500/50"
                      />
                      <button
                        type="button"
                        onClick={() => setAttachedImages((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white text-xs flex items-center justify-center shadow"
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
                      <span dir="ltr" className="font-mono">
                        {file.name}
                      </span>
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

              <textarea
                ref={textareaRef}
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
                placeholder="اكتب أمرك الهندسي هنا أو ابدأ بـ / للأوامر السريعة..."
                className="w-full bg-transparent border-0 focus:outline-none text-[15px] leading-relaxed text-slate-100 placeholder-slate-500 px-2 py-1 resize-none max-h-[200px]"
              />

              <div className="flex items-center justify-between pt-1.5 mt-1 border-t border-obsidian-800/60">
                <div className="flex items-center gap-1">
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
                    className="p-2 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-cyan-400 transition"
                    title="إرفاق صورة أو ملف برمجي"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleEnhancePrompt}
                    disabled={!input.trim() || isEnhancing}
                    className="p-2 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-amber-400 disabled:opacity-40 transition"
                    title="تحسين وصياغة البرومبت بالذكاء الاصطناعي"
                  >
                    {isEnhancing ? (
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                    ) : (
                      <Wand2 className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleLiveDictation}
                    className={`p-2 rounded-xl transition ${
                      isDictating
                        ? 'bg-rose-600/20 text-rose-400 animate-pulse'
                        : 'hover:bg-obsidian-850 text-slate-400 hover:text-emerald-400'
                    }`}
                    title="إملاء صوتي مباشر"
                  >
                    <Mic className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setVoiceOpen(true)}
                    className="p-2 rounded-xl hover:bg-obsidian-850 text-slate-400 hover:text-purple-400 transition"
                    title="جلسة حوار صوتية كاملة (Whisper + EdgeTTS)"
                  >
                    <AudioLines className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline text-[11px] text-slate-500">
                    Shift + Enter لسطر جديد
                  </span>

                  {isRunning ? (
                    <button
                      type="button"
                      onClick={handleStopGeneration}
                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 transition shadow-md shadow-rose-600/20"
                      title="إيقاف التوليد"
                    >
                      <Square className="w-3.5 h-3.5" />
                      <span>إيقاف</span>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!input.trim() && attachedImages.length === 0 && attachedTextFiles.length === 0}
                      className="p-2 rounded-xl bg-gradient-to-l from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-35 text-white transition shadow-md shadow-cyan-600/20"
                      title="إرسال"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </form>
        </div>
      </main>

      {/* 3. لوحة استوديو الأكواد والمستندات */}
      {showArtifacts && (
        <ArtifactsPanel
          isOpen={showArtifacts}
          artifacts={artifacts}
          modifiedFiles={modifiedFiles}
          workspacePath={workspacePath}
          onClose={() => setShowArtifacts(false)}
        />
      )}

      {/* 4. النوافذ المنبثقة والأدراج الجانبية */}
      <ExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        sessionId={sessionId}
        sessionTitle={sessionTitle}
      />

      <VoiceModal
        isOpen={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        sessionId={sessionId}
        onComplete={refreshHealthAndSessions}
      />

      <SystemDrawer
        activeTab={drawerTab}
        onClose={() => setDrawerTab(null)}
        health={health}
        onRefresh={refreshHealthAndSessions}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={refreshHealthAndSessions}
      />

      {/* نافذة استيراد رابط محادثة مشتركة */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-obsidian-900 border border-obsidian-700 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
                <Link2 className="w-4 h-4" />
                <span>استيراد محادثة مشتركة (Gemini / ChatGPT)</span>
              </div>
              <button
                onClick={() => setImportModalOpen(false)}
                className="p-1 rounded-lg hover:bg-obsidian-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-3">
              <input
                type="url"
                dir="ltr"
                required
                value={sharedUrlInput}
                onChange={(e) => setSharedUrlInput(e.target.value)}
                placeholder="https://gemini.google.com/share/..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-obsidian-950 border border-obsidian-700 focus:border-cyan-500 text-sm text-slate-100 focus:outline-none font-mono"
              />
              {importError && <p className="text-xs text-rose-400">{importError}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-obsidian-850 text-xs text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={importingUrl}
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white flex items-center gap-1.5"
                >
                  {importingUrl && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>استيراد وفهرسة</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}











//Stop-Process -Name "ollama", "ollama app" -Force -ErrorAction SilentlyContinue
//Start-Process ollama -ArgumentList "serve" -WindowStyle Hidden  