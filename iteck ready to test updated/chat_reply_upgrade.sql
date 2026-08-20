-- chat_reply_upgrade.sql — run this ONCE if you already ran chat_upgrade.sql
-- before (i.e. your chat was already working, but you don't have replies yet).
--
--   In pgAdmin: Query Tool → paste this → Execute (F5)

ALTER TABLE messages
  ADD COLUMN IF NOT EXISTS reply_to_id UUID REFERENCES messages(id) ON DELETE SET NULL;
