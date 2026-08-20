-- I Teck Management System — PostgreSQL schema
-- Run with:  psql -U iteck_app -d iteck -f schema.sql

CREATE EXTENSION IF NOT EXISTS pgcrypto; -- gives us gen_random_uuid()

-- ==========================================================
-- USERS  (the "PEOPLE" array in script.js)
-- ==========================================================
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(120) NOT NULL,
  username      VARCHAR(60)  UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(60)  DEFAULT 'Member',
  department    VARCHAR(80),
  avatar_url    TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Already have this table without is_active? Run this once:
--   ALTER TABLE users ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;

-- ==========================================================
-- PROJECTS
-- ==========================================================
CREATE TABLE projects (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(160) NOT NULL,
  description TEXT,
  status      VARCHAR(30) NOT NULL DEFAULT 'Planning'
              CHECK (status IN ('Planning','Active','On Hold','Completed','Archived')),
  priority    VARCHAR(20) NOT NULL DEFAULT 'Medium'
              CHECK (priority IN ('Low','Medium','High','Critical')),
  start_date  DATE,
  due_date    DATE,
  progress    SMALLINT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  owner_id    UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE project_members (
  project_id      UUID REFERENCES projects(id) ON DELETE CASCADE,
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  role_in_project VARCHAR(60) DEFAULT 'Member',
  PRIMARY KEY (project_id, user_id)
);

-- ==========================================================
-- LABELS  (task tags/chips)
-- ==========================================================
CREATE TABLE labels (
  id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name  VARCHAR(60) UNIQUE NOT NULL,
  color VARCHAR(20) NOT NULL DEFAULT '#6C63FF'
);

-- ==========================================================
-- TASKS
-- ==========================================================
CREATE TABLE tasks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID REFERENCES projects(id) ON DELETE SET NULL,
  title       VARCHAR(200) NOT NULL,
  description TEXT,
  status      VARCHAR(30) NOT NULL DEFAULT 'To Do'
              CHECK (status IN ('To Do','In Progress','In Review','Blocked','Completed')),
  priority    VARCHAR(20) NOT NULL DEFAULT 'Medium'
              CHECK (priority IN ('Low','Medium','High','Critical')),
  due_date    DATE,
  created_by  UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE task_assignees (
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, user_id)
);

CREATE TABLE task_watchers (
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, user_id)
);

CREATE TABLE task_labels (
  task_id  UUID REFERENCES tasks(id) ON DELETE CASCADE,
  label_id UUID REFERENCES labels(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, label_id)
);

CREATE TABLE checklist_items (
  id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id  UUID REFERENCES tasks(id) ON DELETE CASCADE,
  content  VARCHAR(300) NOT NULL,
  is_done  BOOLEAN NOT NULL DEFAULT false,
  position SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE attachments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id     UUID REFERENCES tasks(id) ON DELETE CASCADE,
  project_id  UUID REFERENCES projects(id) ON DELETE CASCADE,
  file_name   VARCHAR(255) NOT NULL,
  file_url    TEXT,
  file_size   BIGINT,
  file_type   VARCHAR(100),
  file_mime   VARCHAR(150),
  uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (task_id IS NOT NULL OR project_id IS NOT NULL)
);

-- Task comments (the WhatsApp-style thread we built in the UI)
CREATE TABLE comments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id    UUID REFERENCES tasks(id) ON DELETE CASCADE,
  user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==========================================================
-- DISCUSSION CHAT
-- Two kinds of channel, never merged:
--   1. Project channel  (project_id set, task_id NULL)  -> overall project chat
--   2. Task channel     (task_id set, project_id NULL)  -> that task's own chat,
--      whether or not the task belongs to a project (solo tasks get one too)
-- A channel always has exactly one of project_id / task_id set — see the
-- CHECK and the two partial-unique indexes below.
-- ==========================================================
CREATE TABLE channels (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  task_id    UUID REFERENCES tasks(id) ON DELETE CASCADE,
  name       VARCHAR(80) NOT NULL DEFAULT 'general',
  CHECK (
    (project_id IS NOT NULL AND task_id IS NULL) OR
    (project_id IS NULL AND task_id IS NOT NULL)
  )
);

-- One project channel per project, one task channel per task.
CREATE UNIQUE INDEX idx_channels_one_per_project ON channels(project_id) WHERE project_id IS NOT NULL;
CREATE UNIQUE INDEX idx_channels_one_per_task    ON channels(task_id)    WHERE task_id IS NOT NULL;

-- Already have a channels table without task_id? Run this once to migrate:
--   ALTER TABLE channels ADD COLUMN task_id UUID REFERENCES tasks(id) ON DELETE CASCADE;
--   ALTER TABLE channels ADD CONSTRAINT channels_exactly_one_owner CHECK (
--     (project_id IS NOT NULL AND task_id IS NULL) OR
--     (project_id IS NULL AND task_id IS NOT NULL)
--   );
--   CREATE UNIQUE INDEX idx_channels_one_per_project ON channels(project_id) WHERE project_id IS NOT NULL;
--   CREATE UNIQUE INDEX idx_channels_one_per_task    ON channels(task_id)    WHERE task_id IS NOT NULL;

CREATE TABLE messages (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id   UUID REFERENCES channels(id) ON DELETE CASCADE,
  user_id      UUID REFERENCES users(id) ON DELETE SET NULL,
  content      TEXT,
  message_type VARCHAR(20) NOT NULL DEFAULT 'text' CHECK (message_type IN ('text','sticker','gif')),
  reply_to_id  UUID REFERENCES messages(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One row per file/image/GIF attached to a chat message (a message can have
-- several — e.g. drag-dropping 3 photos at once).
CREATE TABLE message_attachments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
  kind       VARCHAR(20) NOT NULL DEFAULT 'file' CHECK (kind IN ('file','image','gif')),
  file_name  VARCHAR(255),
  file_url   TEXT NOT NULL,
  file_type  VARCHAR(100),
  file_size  INTEGER,
  position   SMALLINT NOT NULL DEFAULT 0
);

-- ==========================================================
-- NOTIFICATIONS
-- ==========================================================
CREATE TABLE notifications (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID REFERENCES users(id) ON DELETE CASCADE,
  type               VARCHAR(30) NOT NULL,
  content            TEXT NOT NULL,
  is_read            BOOLEAN NOT NULL DEFAULT false,
  related_task_id    UUID REFERENCES tasks(id) ON DELETE CASCADE,
  related_project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==========================================================
-- ACTIVITY LOG
-- ==========================================================
CREATE TABLE activity_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  project_id  UUID REFERENCES projects(id) ON DELETE SET NULL,
  task_id     UUID REFERENCES tasks(id) ON DELETE SET NULL,
  action_text TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==========================================================
-- TASK DEPENDENCIES
-- ==========================================================
CREATE TABLE task_dependencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  depends_on_task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  dependency_type VARCHAR(20) NOT NULL DEFAULT 'blocks'
    CHECK (dependency_type IN ('blocks', 'blocked_by', 'depends_on', 'related_to')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE(task_id, depends_on_task_id),
  CONSTRAINT no_self_dependency CHECK (task_id != depends_on_task_id)
);

CREATE INDEX idx_task_dependencies_task_id ON task_dependencies(task_id);
CREATE INDEX idx_task_dependencies_depends_on_task_id ON task_dependencies(depends_on_task_id);
CREATE INDEX idx_task_dependencies_type ON task_dependencies(dependency_type);

-- ==========================================================
-- TIME TRACKING
-- ==========================================================
CREATE TABLE IF NOT EXISTS time_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  duration_minutes INTEGER,
  description TEXT,
  date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_time_entries_task ON time_entries(task_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_user ON time_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_date ON time_entries(date);

-- ==========================================================
-- CUSTOM FIELDS
-- ==========================================================
CREATE TABLE IF NOT EXISTS custom_fields (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  field_type VARCHAR(20) NOT NULL DEFAULT 'text'
    CHECK (field_type IN ('text','number','date','dropdown','checkbox')),
  options TEXT, -- JSON array for select field options
  is_required BOOLEAN DEFAULT false,
  position INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS custom_field_values (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  custom_field_id UUID NOT NULL REFERENCES custom_fields(id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  value TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(custom_field_id, task_id)
);

CREATE INDEX IF NOT EXISTS idx_custom_fields_project ON custom_fields(project_id);
CREATE INDEX IF NOT EXISTS idx_custom_field_values_task ON custom_field_values(task_id);

-- ==========================================================
-- PROJECT CHECKPOINTS (milestone-like markers)
-- ==========================================================
CREATE TABLE IF NOT EXISTS project_checkpoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  target_date DATE,
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMPTZ,
  position INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_checkpoints_project ON project_checkpoints(project_id);

-- ==========================================================
-- Helpful indexes
-- ==========================================================
CREATE INDEX idx_tasks_project        ON tasks(project_id);
CREATE INDEX idx_comments_task        ON comments(task_id);
CREATE INDEX idx_notifications_user   ON notifications(user_id);
CREATE INDEX idx_activity_project     ON activity_log(project_id);
CREATE INDEX idx_messages_channel     ON messages(channel_id);
CREATE INDEX idx_message_attachments  ON message_attachments(message_id);

-- ==========================================================
-- CLICKUP-STYLE HIERARCHY UPGRADE
-- Workspace -> Space -> Folder(Project) -> List -> Task -> Subtask
-- Run AFTER the existing schema.sql on an existing database.
-- Safe to run once; guarded where practical.
-- ==========================================================

CREATE TABLE IF NOT EXISTS workspaces (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(160) NOT NULL,
  description TEXT,
  owner_id    UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS workspace_members (
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id      UUID REFERENCES users(id) ON DELETE CASCADE,
  role         VARCHAR(30) NOT NULL DEFAULT 'Member'
               CHECK (role IN ('Owner','Admin','Member','Guest')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, user_id)
);

CREATE TABLE IF NOT EXISTS spaces (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name         VARCHAR(160) NOT NULL,
  description  TEXT,
  icon         VARCHAR(20) DEFAULT '▦',
  position     INTEGER NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS folders (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id   UUID NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  project_id UUID UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  name       VARCHAR(160) NOT NULL,
  position   INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lists (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  folder_id  UUID NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
  name       VARCHAR(160) NOT NULL,
  description TEXT,
  position   INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE projects ADD COLUMN IF NOT EXISTS workspace_id UUID REFERENCES workspaces(id) ON DELETE SET NULL;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS space_id UUID REFERENCES spaces(id) ON DELETE SET NULL;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS folder_id UUID UNIQUE REFERENCES folders(id) ON DELETE SET NULL;

ALTER TABLE tasks ADD COLUMN IF NOT EXISTS list_id UUID REFERENCES lists(id) ON DELETE SET NULL;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS parent_task_id UUID REFERENCES tasks(id) ON DELETE CASCADE;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS estimated_hours DECIMAL(5,2);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS estimated_minutes DECIMAL(5,2);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS actual_time_minutes INTEGER DEFAULT 0;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_pattern VARCHAR(50);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_end_date DATE;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_occurrences_left INTEGER;

CREATE INDEX IF NOT EXISTS idx_workspace_members_user ON workspace_members(user_id);
CREATE INDEX IF NOT EXISTS idx_spaces_workspace ON spaces(workspace_id);
CREATE INDEX IF NOT EXISTS idx_folders_space ON folders(space_id);
CREATE INDEX IF NOT EXISTS idx_lists_folder ON lists(folder_id);
CREATE INDEX IF NOT EXISTS idx_projects_workspace ON projects(workspace_id);
CREATE INDEX IF NOT EXISTS idx_projects_space ON projects(space_id);
CREATE INDEX IF NOT EXISTS idx_tasks_list ON tasks(list_id);
CREATE INDEX IF NOT EXISTS idx_tasks_parent ON tasks(parent_task_id);

-- Create one shared default workspace for existing installations.
DO $$
DECLARE
  ws UUID;
  admin_user UUID;
  general_space UUID;
  p RECORD;
  f UUID;
  l UUID;
BEGIN
  SELECT id INTO ws FROM workspaces ORDER BY created_at LIMIT 1;

  IF ws IS NULL THEN
    SELECT id INTO admin_user FROM users ORDER BY CASE WHEN role='Admin' THEN 0 ELSE 1 END, created_at LIMIT 1;
    INSERT INTO workspaces(name, description, owner_id)
    VALUES ('iTecknologi', 'Default workspace for the existing team', admin_user)
    RETURNING id INTO ws;
  END IF;

  INSERT INTO workspace_members(workspace_id,user_id,role)
  SELECT ws, u.id, CASE WHEN u.id=(SELECT owner_id FROM workspaces WHERE id=ws) THEN 'Owner' ELSE 'Member' END
  FROM users u
  WHERE u.is_active = true
  ON CONFLICT DO NOTHING;

  SELECT id INTO general_space FROM spaces WHERE workspace_id=ws ORDER BY position,created_at LIMIT 1;
  IF general_space IS NULL THEN
    INSERT INTO spaces(workspace_id,name,description,icon,position)
    VALUES(ws,'Software Development','General development space','💻',0)
    RETURNING id INTO general_space;
  END IF;

  FOR p IN SELECT id,name FROM projects WHERE workspace_id IS NULL ORDER BY created_at LOOP
    INSERT INTO folders(space_id,project_id,name,position)
    VALUES(general_space,p.id,p.name,0)
    ON CONFLICT(project_id) DO NOTHING;

    SELECT id INTO f FROM folders WHERE project_id=p.id;
    UPDATE projects SET workspace_id=ws, space_id=general_space, folder_id=f WHERE id=p.id;

    SELECT id INTO l FROM lists WHERE folder_id=f ORDER BY position,created_at LIMIT 1;
    IF l IS NULL THEN
      INSERT INTO lists(folder_id,name,description,position)
      VALUES(f,'General','Migrated list for existing project tasks',0)
      RETURNING id INTO l;
    END IF;

    UPDATE tasks SET list_id=l WHERE project_id=p.id AND list_id IS NULL;
  END LOOP;
END $$;

-- Ensure any workspace with users has its owner as a member.
INSERT INTO workspace_members(workspace_id,user_id,role)
SELECT id, owner_id, 'Owner'
FROM workspaces
WHERE owner_id IS NOT NULL
ON CONFLICT DO NOTHING;

