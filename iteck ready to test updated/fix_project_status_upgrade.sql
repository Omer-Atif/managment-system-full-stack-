-- ==========================================================
-- FIX: projects.status CHECK constraint rejects 'Planning'
-- The frontend (project filter pill, new-project form default,
-- and the Planning->"To Do" status-mapping helper) has always
-- treated 'Planning' as a real project status, but the DB
-- constraint never allowed it. Any project created without the
-- Status dropdown being manually changed away from its default
-- fails with an uncaught DB error.
-- Safe to run once against an existing database.
-- ==========================================================

ALTER TABLE projects DROP CONSTRAINT IF EXISTS projects_status_check;
ALTER TABLE projects ADD CONSTRAINT projects_status_check
  CHECK (status IN ('Planning','Active','On Hold','Completed','Archived'));

ALTER TABLE projects ALTER COLUMN status SET DEFAULT 'Planning';
