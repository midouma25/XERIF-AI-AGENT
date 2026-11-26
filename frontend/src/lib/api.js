export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050';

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

export async function approveAgentAction(approvalId, approved) {
  const res = await fetch(`${API_BASE}/api/agent/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approvalId, approved }),
  });
  return res.json();
}

/**
 * إرسال رسالة واستقبال خطوات التفكير والأدوات لحظة بلحظة عبر Server-Sent Events (SSE)
 */
export async function streamAgentChat(payload, onEvent) {
  const response = await fetch(`${API_BASE}/api/agent/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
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