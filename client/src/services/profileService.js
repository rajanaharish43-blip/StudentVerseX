import { supabase } from '../lib/supabase';

function assertClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function updateProfile(userId, payload) {
  assertClient();
  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: payload.full_name.trim(),
      university: (payload.university || '').trim(),
      degree: (payload.degree || '').trim(),
      academic_year: (payload.academic_year || '').trim(),
      bio: (payload.bio || '').trim(),
    })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function uploadAvatar(userId, file) {
  assertClient();
  const ext = file.name.split('.').pop() || 'png';
  const filePath = `${userId}/avatar-${Date.now()}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from('avatars')
    .upload(filePath, file, { upsert: true, contentType: file.type || 'image/png' });
  if (uploadErr) throw uploadErr;

  const { data: pub } = supabase.storage.from('avatars').getPublicUrl(filePath);
  const avatarUrl = pub.publicUrl;

  const { data, error } = await supabase
    .from('profiles')
    .update({ avatar_url: avatarUrl })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateUserSettings(userId, payload) {
  assertClient();
  const { data, error } = await supabase
    .from('user_settings')
    .upsert({
      user_id: userId,
      theme: payload.theme,
      email_notifications: Boolean(payload.email_notifications),
      deadline_reminders: Boolean(payload.deadline_reminders),
      study_reminders: Boolean(payload.study_reminders),
      group_updates: Boolean(payload.group_updates),
      reminder_hours_before: Number(payload.reminder_hours_before) || 24,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}
