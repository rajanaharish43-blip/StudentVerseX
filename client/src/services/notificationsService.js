import { supabase } from '../lib/supabase';
import { getLocalDateString, isTaskDueSoon, isTaskOverdue } from '../utils/dateTime';

function assertClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listNotifications(userId) {
  assertClient();
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function markNotificationRead(userId, notificationId, isRead = true) {
  assertClient();
  const { data, error } = await supabase
    .from('notifications')
    .update({ is_read: isRead })
    .eq('id', notificationId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function markAllNotificationsRead(userId) {
  assertClient();
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) throw error;
}

export async function deleteNotification(userId, notificationId) {
  assertClient();
  const { error } = await supabase
    .from('notifications')
    .delete()
    .eq('id', notificationId)
    .eq('user_id', userId);
  if (error) throw error;
}

/**
 * Generates idempotent DB notifications from real upcoming/overdue tasks and today's sessions
 * respecting the user's notification preferences.
 */
export async function syncAcademicNotifications(userId, settings) {
  if (!supabase || !userId) return;

  const reminderHours = settings?.reminder_hours_before || 24;
  const allowDeadlines = settings?.deadline_reminders !== false;
  const allowStudy = settings?.study_reminders !== false;
  const today = getLocalDateString();

  const candidates = [];

  if (allowDeadlines) {
    const { data: tasks } = await supabase
      .from('tasks')
      .select('id, title, due_date, status')
      .eq('user_id', userId)
      .neq('status', 'completed');

    for (const t of tasks || []) {
      if (isTaskOverdue(t)) {
        candidates.push({
          user_id: userId,
          title: `Overdue: ${t.title}`,
          message: 'This assignment passed its due date. Update or complete it in Assignments & Tasks.',
          type: 'deadline',
          action_url: '/app/tasks',
          related_key: `task-overdue-${t.id}-${today}`,
        });
      } else if (isTaskDueSoon(t, reminderHours)) {
        candidates.push({
          user_id: userId,
          title: `Upcoming deadline: ${t.title}`,
          message: `Due within ${reminderHours} hours. Review your checklist to finish on time.`,
          type: 'deadline',
          action_url: '/app/tasks',
          related_key: `task-soon-${t.id}-${today}`,
        });
      }
    }
  }

  if (allowStudy) {
    const { data: sessions } = await supabase
      .from('study_sessions')
      .select('id, subject, start_time, is_completed')
      .eq('user_id', userId)
      .eq('session_date', today)
      .eq('is_completed', false);

    for (const s of sessions || []) {
      candidates.push({
        user_id: userId,
        title: `Study session today: ${s.subject}`,
        message: `Scheduled at ${String(s.start_time).slice(0, 5)} in your Study Planner.`,
        type: 'study_reminder',
        action_url: '/app/planner',
        related_key: `study-${s.id}-${today}`,
      });
    }
  }

  if (candidates.length > 0) {
    await supabase
      .from('notifications')
      .upsert(candidates, { onConflict: 'user_id,related_key', ignoreDuplicates: true });
  }
}
