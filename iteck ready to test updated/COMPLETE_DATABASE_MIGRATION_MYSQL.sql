-- ==========================================================
-- COMPLETE DATABASE MIGRATION FOR I-TECKNOLOGI PROJECT MANAGEMENT SYSTEM
-- MYSQL VERSION - For XAMPP
-- ==========================================================

-- PHASE 1: TASK DEPENDENCIES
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

-- TASK ENHANCEMENTS (SUBTASKS, TIME TRACKING, ESTIMATES)
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS estimated_hours DECIMAL(5,2);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS estimated_minutes DECIMAL(5,2);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS actual_time_minutes INT DEFAULT 0;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_pattern VARCHAR(50);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_end_date DATE;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence_occurrences_left INT;

-- TIME TRACKING TABLE
CREATE TABLE IF NOT EXISTS time_entries (
  id CHAR(36) PRIMARY KEY,
  task_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP NULL,
  duration_minutes INT,
  description TEXT,
  date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_time_entries_task ON time_entries(task_id);
CREATE INDEX idx_time_entries_user ON time_entries(user_id);
CREATE INDEX idx_time_entries_date ON time_entries(date);

-- CUSTOM FIELDS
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

-- PROJECT CHECKPOINTS (MILESTONE-LIKE MARKERS)
CREATE TABLE IF NOT EXISTS project_checkpoints (
  id CHAR(36) PRIMARY KEY,
  project_id CHAR(36) NOT NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  target_date DATE,
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP NULL,
  position INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_project_checkpoints_project ON project_checkpoints(project_id);

-- FILE MANAGEMENT IMPROVEMENTS
ALTER TABLE attachments ADD COLUMN IF NOT EXISTS file_size BIGINT;
ALTER TABLE attachments ADD COLUMN IF NOT EXISTS file_type VARCHAR(100);
ALTER TABLE attachments ADD COLUMN IF NOT EXISTS file_mime VARCHAR(150);

-- PERFORMANCE INDEXES
CREATE INDEX idx_tasks_list ON tasks(list_id);
CREATE INDEX idx_tasks_parent ON tasks(parent_task_id);