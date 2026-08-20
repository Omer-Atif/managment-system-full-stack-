-- ==========================================================
-- I TECK MANAGEMENT SYSTEM — MySQL schema for XAMPP
-- This is the MySQL version of the original PostgreSQL schema
-- ==========================================================

-- ==========================================================
-- USERS
-- ==========================================================
CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  username VARCHAR(60) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(60) DEFAULT 'Member',
  department VARCHAR(80),
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================================
-- PROJECTS
-- ==========================================================
CREATE TABLE IF NOT EXISTS projects (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  description TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'Planning',
  priority VARCHAR(20) NOT NULL DEFAULT 'Medium',
  start_date DATE,
  due_date DATE,
  progress SMALLINT NOT NULL DEFAULT 0,
  owner_id CHAR(36),
  workspace_id CHAR(36),
  space_id CHAR(36),
  folder_id CHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS project_members (
  project_id CHAR(36),
  user_id CHAR(36),
  role_in_project VARCHAR(60) DEFAULT 'Member',
  PRIMARY KEY (project_id, user_id)
);

-- ==========================================================
-- LABELS
-- ==========================================================
CREATE TABLE IF NOT EXISTS labels (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(60) UNIQUE NOT NULL,
  color VARCHAR(20) NOT NULL DEFAULT '#6C63FF'
);

-- ==========================================================
-- TASKS
-- ==========================================================
CREATE TABLE IF NOT EXISTS tasks (
  id CHAR(36) PRIMARY KEY,
  project_id CHAR(36),
  list_id CHAR(36),
  parent_task_id CHAR(36),
  title VARCHAR(200) NOT NULL,
  description TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'To Do',
  priority VARCHAR(20) NOT NULL DEFAULT 'Medium',
  start_date DATE,
  due_date DATE,
  estimated_hours DECIMAL(5,2),
  estimated_minutes DECIMAL(5,2),
  actual_time_minutes INT DEFAULT 0,
  is_recurring BOOLEAN DEFAULT false,
  recurrence_pattern VARCHAR(50),
  recurrence_end_date DATE,
  recurrence_occurrences_left INT,
  created_by CHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS task_assignees (
  task_id CHAR(36),
  user_id CHAR(36),
  PRIMARY KEY (task_id, user_id)
);

CREATE TABLE IF NOT EXISTS task_watchers (
  task_id CHAR(36),
  user_id CHAR(36),
  PRIMARY KEY (task_id, user_id)
);

CREATE TABLE IF NOT EXISTS task_labels (
  task_id CHAR(36),
  label_id CHAR(36),
  PRIMARY KEY (task_id, label_id)
);

CREATE TABLE IF NOT EXISTS checklist_items (
  id CHAR(36) PRIMARY KEY,
  task_id CHAR(36),
  content VARCHAR(300) NOT NULL,
  is_done BOOLEAN NOT NULL DEFAULT false,
  position SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS attachments (
  id CHAR(36) PRIMARY KEY,
  task_id CHAR(36),
  project_id CHAR(36),
  file_name VARCHAR(255) NOT NULL,
  file_url TEXT,
  file_size BIGINT,
  file_type VARCHAR(100),
  file_mime VARCHAR(150),
  uploaded_by CHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS comments (
  id CHAR(36) PRIMARY KEY,
  task_id CHAR(36),
  user_id CHAR(36),
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================================
-- DISCUSSION CHAT
-- ==========================================================
CREATE TABLE IF NOT EXISTS channels (
  id CHAR(36) PRIMARY KEY,
  project_id CHAR(36),
  task_id CHAR(36),
  name VARCHAR(80) NOT NULL DEFAULT 'general'
);

CREATE UNIQUE INDEX idx_channels_one_per_project ON channels(project_id) WHERE project_id IS NOT NULL;
CREATE UNIQUE INDEX idx_channels_one_per_task ON channels(task_id) WHERE task_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS messages (
  id CHAR(36) PRIMARY KEY,
  channel_id CHAR(36),
  user_id CHAR(36),
  content TEXT,
  message_type VARCHAR(20) NOT NULL DEFAULT 'text',
  reply_to_id CHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS message_attachments (
  id CHAR(36) PRIMARY KEY,
  message_id CHAR(36),
  kind VARCHAR(20) NOT NULL DEFAULT 'file',
  file_name VARCHAR(255),
  file_url TEXT NOT NULL,
  file_type VARCHAR(100),
  file_size INT,
  position SMALLINT NOT NULL DEFAULT 0
);

-- ==========================================================
-- NOTIFICATIONS
-- ==========================================================
CREATE TABLE IF NOT EXISTS notifications (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36),
  type VARCHAR(30) NOT NULL,
  content TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  related_task_id CHAR(36),
  related_project_id CHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================================
-- ACTIVITY LOG
-- ==========================================================
CREATE TABLE IF NOT EXISTS activity_log (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36),
  project_id CHAR(36),
  task_id CHAR(36),
  action_text TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================================
-- CLICKUP-STYLE HIERARCHY
-- ==========================================================
CREATE TABLE IF NOT EXISTS workspaces (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  description TEXT,
  owner_id CHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS workspace_members (
  workspace_id CHAR(36),
  user_id CHAR(36),
  role VARCHAR(30) NOT NULL DEFAULT 'Member',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (workspace_id, user_id)
);

CREATE TABLE IF NOT EXISTS spaces (
  id CHAR(36) PRIMARY KEY,
  workspace_id CHAR(36) NOT NULL,
  name VARCHAR(160) NOT NULL,
  description TEXT,
  icon VARCHAR(20) DEFAULT '▦',
  position INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS folders (
  id CHAR(36) PRIMARY KEY,
  space_id CHAR(36) NOT NULL,
  project_id CHAR(36) UNIQUE,
  name VARCHAR(160) NOT NULL,
  position INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lists (
  id CHAR(36) PRIMARY KEY,
  folder_id CHAR(36) NOT NULL,
  name VARCHAR(160) NOT NULL,
  description TEXT,
  position INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================================
-- TASK DEPENDENCIES
-- ==========================================================
CREATE TABLE IF NOT EXISTS task_dependencies (
  id CHAR(36) PRIMARY KEY,
  task_id CHAR(36) NOT NULL,
  depends_on_task_id CHAR(36) NOT NULL,
  dependency_type VARCHAR(20) NOT NULL DEFAULT 'blocks',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by CHAR(36),
  UNIQUE KEY unique_dependency (task_id, depends_on_task_id),
  CONSTRAINT no_self_dependency CHECK (task_id != depends_on_task_id)
);

CREATE INDEX idx_task_dependencies_task_id ON task_dependencies(task_id);
CREATE INDEX idx_task_dependencies_depends_on_task_id ON task_dependencies(depends_on_task_id);
CREATE INDEX idx_task_dependencies_type ON task_dependencies(dependency_type);

-- ==========================================================
-- TIME TRACKING
-- ==========================================================
CREATE TABLE IF NOT EXISTS time_entries (
  id CHAR(36) PRIMARY KEY,
  task_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP,
  duration_minutes INT,
  description TEXT,
  date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_time_entries_task ON time_entries(task_id);
CREATE INDEX idx_time_entries_user ON time_entries(user_id);
CREATE INDEX idx_time_entries_date ON time_entries(date);

-- ==========================================================
-- CUSTOM FIELDS
-- ==========================================================
CREATE TABLE IF NOT EXISTS custom_fields (
  id CHAR(36) PRIMARY KEY,
  project_id CHAR(36),
  name VARCHAR(100) NOT NULL,
  field_type VARCHAR(20) NOT NULL DEFAULT 'text',
  options TEXT,
  is_required BOOLEAN DEFAULT false,
  position INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS custom_field_values (
  id CHAR(36) PRIMARY KEY,
  custom_field_id CHAR(36) NOT NULL,
  task_id CHAR(36) NOT NULL,
  value TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_field_value (custom_field_id, task_id)
);

CREATE INDEX idx_custom_fields_project ON custom_fields(project_id);
CREATE INDEX idx_custom_field_values_task ON custom_field_values(task_id);

-- ==========================================================
-- PROJECT CHECKPOINTS
-- ==========================================================
CREATE TABLE IF NOT EXISTS project_checkpoints (
  id CHAR(36) PRIMARY KEY,
  project_id CHAR(36) NOT NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  target_date DATE,
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP,
  position INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_project_checkpoints_project ON project_checkpoints(project_id);

-- ==========================================================
-- HELPFUL INDEXES
-- ==========================================================
CREATE INDEX idx_tasks_project ON tasks(project_id);
CREATE INDEX idx_comments_task ON comments(task_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_activity_project ON activity_log(project_id);
CREATE INDEX idx_messages_channel ON messages(channel_id);
CREATE INDEX idx_message_attachments ON message_attachments(message_id);
CREATE INDEX idx_tasks_list ON tasks(list_id);
CREATE INDEX idx_tasks_parent ON tasks(parent_task_id);
CREATE INDEX idx_workspace_members_user ON workspace_members(user_id);
CREATE INDEX idx_spaces_workspace ON spaces(workspace_id);
CREATE INDEX idx_folders_space ON folders(space_id);
CREATE INDEX idx_lists_folder ON lists(folder_id);
CREATE INDEX idx_projects_workspace ON projects(workspace_id);
CREATE INDEX idx_projects_space ON projects(space_id);