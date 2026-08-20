-- ==========================================================
-- COMPLETE DATABASE MIGRATION FOR I-TECKNOLOGI PROJECT MANAGEMENT SYSTEM
-- Run this entire file against your PostgreSQL database
-- This includes all changes from Phases 1-20
-- ==========================================================

-- ==========================================================
-- PHASE 1: TASK DEPENDENCIES
-- ==========================================================
CREATE TABLE IF NOT EXISTS task_dependencies (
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

CREATE INDEX IF NOT EXISTS idx_task_dependencies_task_id ON task_dependencies(task_id);
CREATE INDEX IF NOT EXISTS idx_task_dependencies_depends_on_task_id ON task_dependencies(depends_on_task_id);
CREATE INDEX IF NOT EXISTS idx_task_dependencies_type ON task_dependencies(dependency_type);

-- ==========================================================
-- PHASE 2 & 6 & 7: TASK ENHANCEMENTS (SUBTASKS, TIME TRACKING, ESTIMATES)
-- ==========================================================
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS estimated_hours DECIMAL(5,2);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS estimated_minutes DECIMAL(5,2);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS actual_time_minutes INTEGER DEFAULT 0;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_pattern VARCHAR(50);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_end_date DATE;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_occurrences_left INTEGER;

-- ==========================================================
-- TIME TRACKING TABLE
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
    CHECK (field_type IN ('text','number','date','select','checkbox')),
  options TEXT,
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
-- PHASE 9: PROJECT CHECKPOINTS (MILESTONE-LIKE MARKERS)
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
-- PHASE 13: FILE MANAGEMENT IMPROVEMENTS
-- ==========================================================
ALTER TABLE attachments ADD COLUMN IF NOT EXISTS file_size BIGINT;
ALTER TABLE attachments ADD COLUMN IF NOT EXISTS file_type VARCHAR(100);
ALTER TABLE attachments ADD COLUMN IF NOT EXISTS file_mime VARCHAR(150);

-- ==========================================================
-- HELPFUL INDEXES FOR PERFORMANCE
-- ==========================================================
CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_list ON tasks(list_id);
CREATE INDEX IF NOT EXISTS idx_tasks_parent ON tasks(parent_task_id);
CREATE INDEX IF NOT EXISTS idx_comments_task ON comments(task_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_project ON activity_log(project_id);
CREATE INDEX IF NOT EXISTS idx_messages_channel ON messages(channel_id);
CREATE INDEX IF NOT EXISTS idx_message_attachments ON message_attachments(message_id);

-- ==========================================================
-- NOTIFICATION TYPE UPDATE FOR DEPENDENCIES
-- ==========================================================
-- This adds support for dependency notifications in the existing system
-- The notifications table already exists, this just documents the new type
-- Valid types now include: 'assign', 'mention', 'deadline', 'complete', 'status', 'comment', 'project', 'dependency'

-- ==========================================================
-- VERIFICATION QUERIES
-- ==========================================================
-- Run these to verify the migration was successful:

-- Check task dependencies table
-- SELECT COUNT(*) FROM task_dependencies;

-- Check time entries table  
-- SELECT COUNT(*) FROM time_entries;

-- Check custom fields tables
-- SELECT COUNT(*) FROM custom_fields;
-- SELECT COUNT(*) FROM custom_field_values;

-- Check project checkpoints
-- SELECT COUNT(*) FROM project_checkpoints;

-- Check task enhancements
-- SELECT column_name, data_type FROM information_schema.columns 
-- WHERE table_name = 'tasks' AND column_name IN ('start_date', 'estimated_hours', 'actual_time_minutes', 'is_recurring');

-- Check attachment enhancements
-- SELECT column_name, data_type FROM information_schema.columns 
-- WHERE table_name = 'attachments' AND column_name IN ('file_size', 'file_type', 'file_mime');

-- ==========================================================
-- END OF MIGRATION
-- ==========================================================