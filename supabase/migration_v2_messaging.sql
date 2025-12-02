-- =====================================================
-- ZTYPE by ZTYPE - Database Migration Script
-- Version: 2.0 - Messaging + Username Support
-- =====================================================

-- Add username and status fields to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS username TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS avatar_url TEXT,
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'offline',
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Create index on username for fast lookups
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);

-- Update RLS policies for profiles to allow username search
DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
DROP POLICY IF EXISTS "Authenticated users can view all profiles" ON public.profiles;
CREATE POLICY "Authenticated users can view all profiles" ON public.profiles
  FOR SELECT USING (auth.role() = 'authenticated');

-- =====================================================
-- Messages Table
-- =====================================================
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  receiver_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('text', 'file', 'image')),
  content TEXT,
  encrypted_file_path TEXT,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on messages
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_messages_sender ON public.messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver ON public.messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages(created_at DESC);

-- RLS Policies for messages
DROP POLICY IF EXISTS "Users can view their own messages" ON public.messages;
CREATE POLICY "Users can view their own messages" ON public.messages
  FOR SELECT USING (
    auth.uid() = sender_id OR auth.uid() = receiver_id
  );

DROP POLICY IF EXISTS "Users can insert their own messages" ON public.messages;
CREATE POLICY "Users can insert their own messages" ON public.messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "Users can update read status" ON public.messages;
CREATE POLICY "Users can update read status" ON public.messages
  FOR UPDATE USING (
    auth.uid() = receiver_id
  );

-- =====================================================
-- Update Documents Table for Chat Integration
-- =====================================================
ALTER TABLE public.documents 
ADD COLUMN IF NOT EXISTS sender_id UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS receiver_id UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS message_id UUID REFERENCES public.messages(id),
ADD COLUMN IF NOT EXISTS shared_in_chat BOOLEAN DEFAULT FALSE;

-- =====================================================
-- Enhanced Document Views Log
-- =====================================================
ALTER TABLE public.document_views_log
ADD COLUMN IF NOT EXISTS action TEXT DEFAULT 'viewed',
ADD COLUMN IF NOT EXISTS screenshot_attempt BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS devtools_detected BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS suspicious_activity TEXT;

-- Create index for security monitoring
CREATE INDEX IF NOT EXISTS idx_logs_suspicious ON public.document_views_log(screenshot_attempt, devtools_detected);
CREATE INDEX IF NOT EXISTS idx_logs_viewed_at ON public.document_views_log(viewed_at DESC);

-- =====================================================
-- Conversations View (for easy querying)
-- =====================================================
CREATE OR REPLACE VIEW public.conversations AS
SELECT DISTINCT
  CASE 
    WHEN sender_id < receiver_id THEN sender_id
    ELSE receiver_id
  END AS user1_id,
  CASE 
    WHEN sender_id < receiver_id THEN receiver_id
    ELSE sender_id
  END AS user2_id,
  MAX(created_at) AS last_message_at,
  COUNT(*) FILTER (WHERE read_at IS NULL AND receiver_id = auth.uid()) AS unread_count
FROM public.messages
WHERE sender_id = auth.uid() OR receiver_id = auth.uid()
GROUP BY user1_id, user2_id;

-- =====================================================
-- Function to update updated_at timestamp
-- =====================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for messages
DROP TRIGGER IF EXISTS update_messages_updated_at ON public.messages;
CREATE TRIGGER update_messages_updated_at
  BEFORE UPDATE ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- =====================================================
-- Function: Mark messages as read
-- =====================================================
CREATE OR REPLACE FUNCTION public.mark_messages_read(
  conversation_user_id UUID
)
RETURNS VOID AS $$
BEGIN
  UPDATE public.messages
  SET read_at = NOW()
  WHERE receiver_id = auth.uid()
    AND sender_id = conversation_user_id
    AND read_at IS NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Realtime Publication (for live updates)
-- =====================================================
-- Note: You may need to enable this manually in Supabase Dashboard
-- ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

-- =====================================================
-- Comments
-- =====================================================
COMMENT ON TABLE public.messages IS 'Stores encrypted messages between users';
COMMENT ON TABLE public.document_views_log IS 'Enhanced security logging for document access and suspicious activity';
COMMENT ON COLUMN public.profiles.username IS 'Unique username for user discovery and messaging';
COMMENT ON COLUMN public.profiles.status IS 'User online/offline status';
COMMENT ON COLUMN public.messages.content IS 'Encrypted message content or JSON metadata for file attachments';
