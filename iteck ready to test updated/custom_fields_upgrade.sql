-- I Teck Management System — Custom Fields upgrade
-- Run with:  psql -U iteck_app -d iteck -f custom_fields_upgrade.sql
--
-- Adds user-definable fields on tasks (per project), e.g. "Client Name" (text),
-- "Budget" (number), "Sign-off Date" (date), "Region" (dropdown), "Billable" (checkbox).
-- Field DEFINITIONS live on a project (or globally, when project_id IS NULL, so
-- they show up on every project). Field VALUES live per-task.

CREATE TABLE IF NOT EXISTS custom_field_defs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID REFERENCES projects(id) ON DELETE CASCADE, -- NULL = applies to all projects
  name        VARCHAR(80) NOT NULL,
  field_type  VARCHAR(20) NOT NULL DEFAULT 'text'
              CHECK (field_type IN ('text','number','date','dropdown','checkbox')),
  options     JSONB,        -- array of strings, only used when field_type = 'dropdown'
  position    SMALLINT NOT NULL DEFAULT 0,
  created_by  UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS task_custom_field_values (
  task_id  UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  field_id UUID NOT NULL REFERENCES custom_field_defs(id) ON DELETE CASCADE,
  value    TEXT,
  PRIMARY KEY (task_id, field_id)
);

CREATE INDEX IF NOT EXISTS idx_custom_field_defs_project ON custom_field_defs(project_id);
CREATE INDEX IF NOT EXISTS idx_task_custom_field_values_task ON task_custom_field_values(task_id);
