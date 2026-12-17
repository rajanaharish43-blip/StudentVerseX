import { supabase } from '../lib/supabase';

function assertClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listTasks(userId) {
  assertClient();
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', userId)
    .order('due_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function createTask(userId, payload) {
  assertClient();
  const status = payload.status || 'pending';
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: userId,
      title: payload.title.trim(),
      description: payload.description || '',
      subject: (payload.subject || 'General').trim(),
      due_date: payload.due_date || null,
      priority: payload.priority || 'medium',
      status,
      completed_at: status === 'completed' ? new Date().toISOString() : null,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateTask(userId, taskId, payload) {
  assertClient();
  const status = payload.status || 'pending';
  const { data, error } = await supabase
    .from('tasks')
    .update({
      title: payload.title.trim(),
      description: payload.description || '',
      subject: (payload.subject || 'General').trim(),
      due_date: payload.due_date || null,
      priority: payload.priority || 'medium',
      status,
      completed_at: status === 'completed' ? new Date().toISOString() : null,
    })
    .eq('id', taskId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function setTaskStatus(userId, taskId, status) {
  assertClient();
  const { data, error } = await supabase
    .from('tasks')
    .update({
      status,
      completed_at: status === 'completed' ? new Date().toISOString() : null,
    })
    .eq('id', taskId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteTask(userId, taskId) {
  assertClient();
  const { error } = await supabase.from('tasks').delete().eq('id', taskId).eq('user_id', userId);
  if (error) throw error;
}
