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