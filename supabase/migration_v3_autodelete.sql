-- =====================================================
-- Z-Vault by ZTAKE - Auto-Delete Inactive Conversations
-- Version: 3.0
-- =====================================================

-- Function to delete conversations that have been inactive for 120 days
CREATE OR REPLACE FUNCTION public.delete_inactive_conversations()
RETURNS JSONB AS $$
DECLARE
  cutoff_date TIMESTAMP WITH TIME ZONE;
  deleted_count INT;
BEGIN
  cutoff_date := NOW() - INTERVAL '120 days';

  -- CTE to identify inactive conversation pairs
  -- A conversation is inactive if the MOST RECENT message between the pair is older than 120 days.
  WITH inactive_pairs AS (
    SELECT 
      LEAST(sender_id, receiver_id) as user1,
      GREATEST(sender_id, receiver_id) as user2
    FROM public.messages
    GROUP BY 
      LEAST(sender_id, receiver_id),
      GREATEST(sender_id, receiver_id)
    HAVING MAX(created_at) < cutoff_date
  ),
  deleted_rows AS (
    DELETE FROM public.messages m
    WHERE EXISTS (
      SELECT 1 FROM inactive_pairs ip
      WHERE 
        LEAST(m.sender_id, m.receiver_id) = ip.user1 AND
        GREATEST(m.sender_id, m.receiver_id) = ip.user2
    )
    RETURNING 1
  )
  SELECT COUNT(*) INTO deleted_count FROM deleted_rows;

  RETURN jsonb_build_object(
    'success', true,
    'deleted_messages', deleted_count,
    'cutoff_date', cutoff_date
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comment
COMMENT ON FUNCTION public.delete_inactive_conversations IS 'Deletes all messages for conversations where the last activity was more than 120 days ago';
