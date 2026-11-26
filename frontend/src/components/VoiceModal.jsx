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