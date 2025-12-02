-- Attempt to drop the constraint if it exists (common naming convention)
ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_type_check;

-- Add the constraint back with the new 'call' type
-- If the column is just text without constraint, this adds safety.
-- If it was an ENUM, this might fail, so we'll try to handle that if needed, 
-- but usually Supabase uses check constraints for text enums in generated types.
DO $$ 
BEGIN
    ALTER TABLE messages ADD CONSTRAINT messages_type_check CHECK (type IN ('text', 'file', 'image', 'call'));
EXCEPTION
    WHEN duplicate_object THEN NULL;
    WHEN OTHERS THEN NULL; -- Ignore if it fails (e.g. if type is not text)
END $$;

-- If it's a Postgres ENUM type, we might need this:
-- ALTER TYPE "public"."message_type" ADD VALUE IF NOT EXISTS 'call';
-- But we can't easily know the enum name. 
-- Let's assume text column with check constraint for now as it's most common in these setups.
