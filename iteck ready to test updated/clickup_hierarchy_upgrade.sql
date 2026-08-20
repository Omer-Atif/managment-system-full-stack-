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
