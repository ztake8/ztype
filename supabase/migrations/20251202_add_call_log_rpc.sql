-- Create RPC function to insert call logs (bypasses RLS)
CREATE OR REPLACE FUNCTION log_call_messages(
    caller_id UUID,
    receiver_id UUID,
    call_type TEXT,
    caller_status TEXT,
    receiver_status TEXT,
    duration INTEGER DEFAULT 0
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER  -- This allows the function to bypass RLS
AS $$
BEGIN
    -- Insert both messages in a single transaction
    INSERT INTO messages (sender_id, receiver_id, type, content, call_info)
    VALUES 
        -- Message in CALLER'S chat
        (caller_id, receiver_id, 'call', '', 
         jsonb_build_object('status', caller_status, 'duration', duration, 'type', call_type)),
        -- Message in RECEIVER'S chat
        (receiver_id, caller_id, 'call', '',
         jsonb_build_object('status', receiver_status, 'duration', duration, 'type', call_type));
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION log_call_messages TO authenticated;
