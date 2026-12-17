import { API_BASE_URL, supabase } from '../lib/supabase';

function apiUrl(path) {
  return API_BASE_URL ? `${API_BASE_URL.replace(/\/$/, '')}${path}` : path;
}

export async function fetchAiStatus() {
  try {
    const res = await fetch(apiUrl('/api/ai/status'));
    if (!res.ok) {
      return { reachable: false, configured: false, provider: 'gemini', model: null };
    }
    const data = await res.json();
    return { reachable: true, ...data };
  } catch {
    return { reachable: false, configured: false, provider: 'gemini', model: null };
  }
}

export async function sendAiPrompt({ prompt, mode, subject, history, accessToken }) {
  const res = await fetch(apiUrl('/api/ai/chat'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ prompt, mode, subject, history }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `AI request failed (${res.status})`);
    err.code = data.code || 'AI_ERROR';
    throw err;
  }
  return data;
}

export async function listAiHistory(userId) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('ai_chat_history')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function saveAiMessage(userId, { sessionId, role, mode, subject, content }) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('ai_chat_history')
    .insert({
      user_id: userId,
      session_id: sessionId,
      role,
      mode,
      subject: subject || 'General',
      content,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteAiSession(userId, sessionId) {
  if (!supabase) return;
  const { error } = await supabase
    .from('ai_chat_history')
    .delete()
    .eq('user_id', userId)
    .eq('session_id', sessionId);
  if (error) throw error;
}
