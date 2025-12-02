-- Add call_info column if it doesn't exist
ALTER TABLE messages ADD COLUMN IF NOT EXISTS call_info JSONB;

-- Enable RLS on messages if not already enabled
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts/duplicates
DROP POLICY IF EXISTS "Users can read messages they are involved in" ON messages;
DROP POLICY IF EXISTS "Users can insert messages they send" ON messages;
DROP POLICY IF EXISTS "Users can update messages they are involved in" ON messages;

-- Create comprehensive RLS policies

-- 1. READ: Users can read messages where they are the sender OR receiver
CREATE POLICY "Users can read messages they are involved in"
ON messages FOR SELECT
USING (
    auth.uid() = sender_id OR auth.uid() = receiver_id
);

-- 2. INSERT: Users can insert messages where they are the sender
CREATE POLICY "Users can insert messages they send"
ON messages FOR INSERT
WITH CHECK (
    auth.uid() = sender_id
);

-- 3. UPDATE: Users can update messages (e.g., mark as read) if they are the receiver
--    Also allow sender to update (e.g. for editing, though not implemented yet, good for future)
CREATE POLICY "Users can update messages they are involved in"
ON messages FOR UPDATE
USING (
    auth.uid() = sender_id OR auth.uid() = receiver_id
);

-- Fix message type constraint to allow 'call'
ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_type_check;
ALTER TABLE messages ADD CONSTRAINT messages_type_check 
    CHECK (type IN ('text', 'file', 'image', 'call'));
