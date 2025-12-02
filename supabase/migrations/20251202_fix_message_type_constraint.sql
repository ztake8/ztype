-- Explicitly drop the constraint causing the error
ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_type_check;

-- Re-add the constraint with the 'call' type included
ALTER TABLE messages ADD CONSTRAINT messages_type_check 
    CHECK (type IN ('text', 'file', 'image', 'call'));
