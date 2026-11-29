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

export async function rebuildWorkspaceDocument({ filePath, content, format }) {
  const base = API_BASE ? String(API_BASE).replace(/\/$/, '') : 'http://localhost:5050';
  const res = await fetch(`${base}/api/workspace/document/rebuild`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filePath, content, format }),
  });

  const rawText = await res.text();
  let data = {};
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error(`خطأ من الخادم (${res.status}): تأكد من تحديث server.js وإعادة تشغيله.`);
  }

  if (!res.ok) {
    throw new Error(data.error ? data.error : 'فشل إعادة بناء المستند');
  }
  return data;
}

export async function extractWorkspaceDocumentText(filePath) {
  const base = API_BASE ? String(API_BASE).replace(/\/$/, '') : 'http://localhost:5050';
  const res = await fetch(
    `${base}/api/workspace/document/extract?path=${encodeURIComponent(filePath)}`
  );

  const rawText = await res.text();
  let data = {};
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error(`خطأ من الخادم (${res.status}): تعذر قراءة استجابة الاستخراج.`);
  }

  if (!res.ok) {
    throw new Error(data.error ? data.error : 'تعذر استخراج النص من المستند');
  }
  return data;
}

export async function saveWorkspaceFile({ filePath, content }) {
  const base = API_BASE ? String(API_BASE).replace(/\/$/, '') : 'http://localhost:5050';
  let res;
  try {
    res = await fetch(`${base}/api/workspace/file/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filePath, content }),
    });
  } catch {
    throw new Error('تعذر الاتصال بالخادم الخلفي على المنفذ 5050. تأكد من تشغيل npm run dev في مجلد backend.');
  }

  const rawText = await res.text();
  let data = {};
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error(`خطأ من الخادم (${res.status}): تعذر حفظ الملف.`);
  }

  if (!res.ok) {
    throw new Error(data.error ? data.error : 'فشل حفظ الملف على القرص');
  }
  return data;
}

export async function readWorkspaceFileText(filePath) {
  const base = API_BASE ? String(API_BASE).replace(/\/$/, '') : 'http://localhost:5050';
  const res = await fetch(
    `${base}/api/workspace/file/read?path=${encodeURIComponent(filePath)}`
  );

  const rawText = await res.text();
  let data = {};
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error(`خطأ من الخادم (${res.status}): تعذر قراءة الملف.`);
  }

  if (!res.ok) {
    throw new Error(data.error ? data.error : 'تعذر فتح الملف');
  }
  return data;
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