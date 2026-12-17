import { supabase } from '../lib/supabase';

const BUCKET = 'note-documents';

function assertClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listNotes(userId) {
  assertClient();
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .eq('user_id', userId)
    .order('is_bookmarked', { ascending: false })
    .order('updated_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function uploadNoteAttachment(userId, file) {
  assertClient();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = `${userId}/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage.from(BUCKET).upload(filePath, file, {
    upsert: false,
    contentType: file.type || 'application/octet-stream',
  });
  if (error) throw error;

  return {
    file_path: filePath,
    file_name: file.name,
    file_type: file.type || 'application/octet-stream',
    file_size: file.size,
  };
}

export async function removeNoteAttachment(filePath) {
  if (!supabase || !filePath) return;
  await supabase.storage.from(BUCKET).remove([filePath]);
}

export async function getNoteAttachmentUrl(filePath) {
  assertClient();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(filePath, 3600);
  if (error) throw error;
  return data.signedUrl;
}

export async function createNote(userId, payload, attachmentFile = null) {
  assertClient();
  let attachment = {};
  if (attachmentFile) {
    attachment = await uploadNoteAttachment(userId, attachmentFile);
  }

  const { data, error } = await supabase
    .from('notes')
    .insert({
      user_id: userId,
      title: payload.title.trim(),
      subject: (payload.subject || 'General').trim(),
      content: payload.content || '',
      is_bookmarked: Boolean(payload.is_bookmarked),
      ...attachment,
    })
    .select()
    .single();

  if (error) {
    if (attachment.file_path) await removeNoteAttachment(attachment.file_path);
    throw error;
  }
  return data;
}

export async function updateNote(userId, noteId, payload, attachmentFile = null, removeExistingFile = false, existingFilePath = null) {
  assertClient();
  const updates = {
    title: payload.title.trim(),
    subject: (payload.subject || 'General').trim(),
    content: payload.content || '',
    is_bookmarked: Boolean(payload.is_bookmarked),
  };

  if (removeExistingFile && existingFilePath) {
    await removeNoteAttachment(existingFilePath);
    updates.file_path = null;
    updates.file_name = null;
    updates.file_type = null;
    updates.file_size = null;
  }

  if (attachmentFile) {
    if (existingFilePath && !removeExistingFile) {
      await removeNoteAttachment(existingFilePath);
    }
    const attachment = await uploadNoteAttachment(userId, attachmentFile);
    Object.assign(updates, attachment);
  }

  const { data, error } = await supabase
    .from('notes')
    .update(updates)
    .eq('id', noteId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function toggleNoteBookmark(userId, noteId, isBookmarked) {
  assertClient();
  const { data, error } = await supabase
    .from('notes')
    .update({ is_bookmarked: !isBookmarked })
    .eq('id', noteId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteNote(userId, note) {
  assertClient();
  if (note.file_path) {
    await removeNoteAttachment(note.file_path);
  }
  const { error } = await supabase.from('notes').delete().eq('id', note.id).eq('user_id', userId);
  if (error) throw error;
}
