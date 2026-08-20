-- ==========================================================
-- TASK DEPENDENCIES SYSTEM
-- Adds support for task dependency relationships
-- Run this migration on an existing database to add dependency functionality
-- ==========================================================

-- Create task_dependencies table
CREATE TABLE IF NOT EXISTS task_dependencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  depends_on_task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  dependency_type VARCHAR(20) NOT NULL DEFAULT 'blocks'
    CHECK (dependency_type IN ('blocks', 'blocked_by', 'depends_on', 'related_to')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE(task_id, depends_on_task_id)
);

-- Prevent self-dependencies (a task cannot depend on itself)
ALTER TABLE task_dependencies ADD CONSTRAINT no_self_dependency 
  CHECK (task_id != depends_on_task_id);

-- Create indexes for efficient dependency lookups
CREATE INDEX IF NOT EXISTS idx_task_dependencies_task_id ON task_dependencies(task_id);
CREATE INDEX IF NOT EXISTS idx_task_dependencies_depends_on_task_id ON task_dependencies(depends_on_task_id);
CREATE INDEX IF NOT EXISTS idx_task_dependencies_type ON task_dependencies(dependency_type);

-- ==========================================================
-- Dependency Type Descriptions:
-- 
-- 'blocks'        - This task blocks the completion of depends_on_task_id
-- 'blocked_by'    - This task is blocked by depends_on_task_id  
-- 'depends_on'    - This task depends on depends_on_task_id
-- 'related_to'    - This task is related to depends_on_task_id (informational)
-- ==========================================================