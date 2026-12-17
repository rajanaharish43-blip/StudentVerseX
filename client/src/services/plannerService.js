import { supabase } from '../lib/supabase';
import { calculateDurationMinutes } from '../utils/dateTime';

function assertClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listStudySessions(userId) {
  assertClient();
  const { data, error } = await supabase
    .from('study_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('session_date', { ascending: true })
    .order('start_time', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function createStudySession(userId, payload) {
  assertClient();
  const durationMinutes = calculateDurationMinutes(payload.start_time, payload.end_time);
  if (durationMinutes <= 0) {
    throw new Error('End time must be after start time.');
  }

  const { data, error } = await supabase
    .from('study_sessions')
    .insert({
      user_id: userId,
      subject: payload.subject.trim(),
      topic: (payload.topic || '').trim(),
      session_date: payload.session_date,
      start_time: payload.start_time,
      end_time: payload.end_time,
      duration_minutes: durationMinutes,
      is_completed: Boolean(payload.is_completed),
      notes: payload.notes || '',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateStudySession(userId, sessionId, payload) {
  assertClient();
  const durationMinutes = calculateDurationMinutes(payload.start_time, payload.end_time);
  if (durationMinutes <= 0) {
    throw new Error('End time must be after start time.');
  }

  const { data, error } = await supabase
    .from('study_sessions')
    .update({
      subject: payload.subject.trim(),
      topic: (payload.topic || '').trim(),
      session_date: payload.session_date,
      start_time: payload.start_time,
      end_time: payload.end_time,
      duration_minutes: durationMinutes,
      is_completed: Boolean(payload.is_completed),
      notes: payload.notes || '',
    })
    .eq('id', sessionId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function toggleStudySessionCompleted(userId, sessionId, currentCompleted) {
  assertClient();
  const { data, error } = await supabase
    .from('study_sessions')
    .update({ is_completed: !currentCompleted })
    .eq('id', sessionId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteStudySession(userId, sessionId) {
  assertClient();
  const { error } = await supabase
    .from('study_sessions')
    .delete()
    .eq('id', sessionId)
    .eq('user_id', userId);
  if (error) throw error;
}
