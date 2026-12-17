-- StudentVerse X — Contact Form Submissions Table
-- Run this in Supabase SQL Editor to store Contact Page messages securely.

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  email TEXT NOT NULL CHECK (char_length(trim(email)) > 3),
  subject TEXT NOT NULL DEFAULT 'General Inquiry',
  message TEXT NOT NULL CHECK (char_length(trim(message)) > 0),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at
  ON public.contact_messages(created_at DESC);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- Anyone visiting the public Contact page (anon or signed-in) can submit a message.
-- No public SELECT/UPDATE/DELETE policies exist, so only the project owner
-- (via Supabase Dashboard / service role) can read submitted messages.
DROP POLICY IF EXISTS "contact_messages_insert_public" ON public.contact_messages;
CREATE POLICY "contact_messages_insert_public"
  ON public.contact_messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(name)) > 0
    AND char_length(trim(email)) > 3
    AND char_length(trim(message)) > 0
    AND (user_id IS NULL OR user_id = auth.uid())
  );
