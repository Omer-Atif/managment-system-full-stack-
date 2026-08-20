-- chat_upgrade.sql — run this ONCE if your database was created before the
-- Discord-style chat rewrite (i.e. you already ran the old schema.sql).
--
--   psql -U iteck_app -d iteck -f chat_upgrade.sql
--
-- If you're setting up a brand new database, skip this file — the updated
-- schema.sql already includes everything below.

ALTER TABLE messages
  ALTER COLUMN content DROP NOT NULL;

ALTER TABLE messages
  ADD COLUMN IF NOT EXISTS message_type VARCHAR(20) NOT NULL DEFAULT 'text';

DO $$ BEGIN
  ALTER TABLE messages
    ADD CONSTRAINT messages_message_type_check CHECK (message_type IN ('text','sticker','gif'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS message_attachments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
  kind       VARCHAR(20) NOT NULL DEFAULT 'file' CHECK (kind IN ('file','image','gif')),
  file_name  VARCHAR(255),
  file_url   TEXT NOT NULL,
  file_type  VARCHAR(100),
  file_size  INTEGER,
  position   SMALLINT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_message_attachments ON message_attachments(message_id);