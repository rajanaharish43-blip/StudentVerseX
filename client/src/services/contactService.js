import { supabase } from '../lib/supabase';

export async function submitContactMessage({ name, email, subject, message, userId = null }) {
  if (!supabase) {
    throw new Error('Supabase is not configured. Use the direct email option instead.');
  }

  const { error } = await supabase.from('contact_messages').insert({
    user_id: userId || null,
    name: name.trim(),
    email: email.trim(),
    subject: (subject || 'General Inquiry').trim(),
    message: message.trim(),
  });

  if (error) {
    if (error.code === 'PGRST205') {
      throw new Error(
        'The contact_messages table is not created yet. Run database/migrations/003_contact_messages.sql in your Supabase SQL Editor.'
      );
    }
    throw error;
  }
}
