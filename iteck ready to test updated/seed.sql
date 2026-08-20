-- Optional starter data — run after schema.sql
-- psql -U iteck_app -d iteck -f seed.sql

INSERT INTO users (name, username, password_hash, role, department)
VALUES ('Admin', 'admin', crypt('admin123', gen_salt('bf')), 'Admin', 'Management');

-- Log in with username "admin" and password "admin123".
-- This is the ONLY account that should have role = 'Admin' — the frontend
-- hides the Admin Panel nav item for anyone whose role isn't 'Admin', and
-- the backend (people.php) rejects admin-only actions from anyone else.
-- The `role` column is what actually gates access, not the username.
--
-- Note: the crypt()/gen_salt() functions need the pgcrypto extension,
-- which schema.sql already enables. This is just a quick way to seed
-- a hashed password from SQL — your real signup flow will use PHP's
-- password_hash() instead (see api/people.php).
--
-- ALREADY RAN THE OLD VERSION OF THIS FILE (admin/changeme)? Don't re-run
-- this INSERT — it'll fail on the unique username constraint. Instead just
-- update the existing row's password:
--   UPDATE users SET password_hash = crypt('admin123', gen_salt('bf'))
--   WHERE username = 'admin';