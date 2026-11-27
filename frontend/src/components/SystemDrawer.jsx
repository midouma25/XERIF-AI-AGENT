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