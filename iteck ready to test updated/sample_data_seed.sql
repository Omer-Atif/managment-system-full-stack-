-- ==========================================================
-- SAMPLE DATA SEED FOR TESTING
-- Run this after schema.sql and COMPLETE_DATABASE_MIGRATION.sql
-- ==========================================================

-- Create sample users (if not exists)
INSERT INTO users (name, username, password_hash, role, department) VALUES
('Admin', 'admin', crypt('admin123', gen_salt('bf')), 'Admin', 'Management'),
('John Developer', 'john', crypt('password123', gen_salt('bf')), 'Member', 'Engineering'),
('Sarah Designer', 'sarah', crypt('password123', gen_salt('bf')), 'Member', 'Design'),
('Mike Tester', 'mike', crypt('password123', gen_salt('bf')), 'Member', 'QA')
ON CONFLICT (username) DO NOTHING;

-- Get user IDs for references (these will be used in subsequent inserts)
-- Note: In production, you'd want to use actual IDs from the users table

-- Create default workspace
INSERT INTO workspaces (name, description, owner_id) VALUES
('iTecknologi', 'Default workspace for testing', (SELECT id FROM users WHERE username = 'admin' LIMIT 1))
ON CONFLICT DO NOTHING;

-- Create default space
INSERT INTO spaces (workspace_id, name, description, icon, position) VALUES
((SELECT id FROM workspaces WHERE name = 'iTecknologi' LIMIT 1), 'Software Development', 'Development projects', '💻', 0)
ON CONFLICT DO NOTHING;

-- Create sample projects
INSERT INTO projects (name, description, status, priority, start_date, due_date, progress, owner_id, workspace_id, space_id) VALUES
('Website Redesign', 'Redesign company website with modern UI', 'Active', 'High', '2026-01-01', '2026-03-31', 45, (SELECT id FROM users WHERE username = 'admin' LIMIT 1), (SELECT id FROM workspaces WHERE name = 'iTecknologi' LIMIT 1), (SELECT id FROM spaces WHERE name = 'Software Development' LIMIT 1)),
('Mobile App Development', 'Build mobile app for iOS and Android', 'Active', 'Medium', '2026-02-01', '2026-06-30', 30, (SELECT id FROM users WHERE username = 'john' LIMIT 1), (SELECT id FROM workspaces WHERE name = 'iTecknologi' LIMIT 1), (SELECT id FROM spaces WHERE name = 'Software Development' LIMIT 1)),
('Database Migration', 'Migrate legacy database to new system', 'Planning', 'High', '2026-03-01', '2026-04-30', 0, (SELECT id FROM users WHERE username = 'admin' LIMIT 1), (SELECT id FROM workspaces WHERE name = 'iTecknologi' LIMIT 1), (SELECT id FROM spaces WHERE name = 'Software Development' LIMIT 1))
ON CONFLICT DO NOTHING;

-- Create folders for projects
INSERT INTO folders (space_id, project_id, name, position) VALUES
((SELECT id FROM spaces WHERE name = 'Software Development' LIMIT 1), (SELECT id FROM projects WHERE name = 'Website Redesign' LIMIT 1), 'Website Redesign', 0),
((SELECT id FROM spaces WHERE name = 'Software Development' LIMIT 1), (SELECT id FROM projects WHERE name = 'Mobile App Development' LIMIT 1), 'Mobile App Development', 1),
((SELECT id FROM spaces WHERE name = 'Software Development' LIMIT 1), (SELECT id FROM projects WHERE name = 'Database Migration' LIMIT 1), 'Database Migration', 2)
ON CONFLICT DO NOTHING;

-- Update projects with folder IDs
UPDATE projects SET folder_id = (SELECT id FROM folders WHERE name = 'Website Redesign' LIMIT 1) WHERE name = 'Website Redesign';
UPDATE projects SET folder_id = (SELECT id FROM folders WHERE name = 'Mobile App Development' LIMIT 1) WHERE name = 'Mobile App Development';
UPDATE projects SET folder_id = (SELECT id FROM folders WHERE name = 'Database Migration' LIMIT 1) WHERE name = 'Database Migration';

-- Create lists for each project
INSERT INTO lists (folder_id, name, description, position) VALUES
((SELECT id FROM folders WHERE name = 'Website Redesign' LIMIT 1), 'Design Tasks', 'UI/UX design tasks', 0),
((SELECT id FROM folders WHERE name = 'Website Redesign' LIMIT 1), 'Development Tasks', 'Frontend and backend tasks', 1),
((SELECT id FROM folders WHERE name = 'Mobile App Development' LIMIT 1), 'iOS Tasks', 'iOS specific tasks', 0),
((SELECT id FROM folders WHERE name = 'Mobile App Development' LIMIT 1), 'Android Tasks', 'Android specific tasks', 1),
((SELECT id FROM folders WHERE name = 'Database Migration' LIMIT 1), 'Planning', 'Migration planning tasks', 0)
ON CONFLICT DO NOTHING;

-- Create sample tasks
INSERT INTO tasks (project_id, list_id, title, description, status, priority, start_date, due_date, created_by) VALUES
-- Website Redesign tasks
((SELECT id FROM projects WHERE name = 'Website Redesign' LIMIT 1), (SELECT id FROM lists WHERE name = 'Design Tasks' LIMIT 1), 'Create Wireframes', 'Design initial wireframes for all pages', 'In Progress', 'High', '2026-01-15', '2026-01-30', (SELECT id FROM users WHERE username = 'sarah' LIMIT 1)),
((SELECT id FROM projects WHERE name = 'Website Redesign' LIMIT 1), (SELECT id FROM lists WHERE name = 'Design Tasks' LIMIT 1), 'Design Homepage', 'Design the homepage layout and components', 'To Do', 'High', '2026-02-01', '2026-02-15', (SELECT id FROM users WHERE username = 'sarah' LIMIT 1)),
((SELECT id FROM projects WHERE name = 'Website Redesign' LIMIT 1), (SELECT id FROM lists WHERE name = 'Development Tasks' LIMIT 1), 'Setup Frontend Framework', 'Initialize React/Vue.js project structure', 'Completed', 'Medium', '2026-01-10', '2026-01-20', (SELECT id FROM users WHERE username = 'john' LIMIT 1)),
((SELECT id FROM projects WHERE name = 'Website Redesign' LIMIT 1), (SELECT id FROM lists WHERE name = 'Development Tasks' LIMIT 1), 'Build API Endpoints', 'Create REST API endpoints for backend functionality', 'In Progress', 'High', '2026-02-01', '2026-03-15', (SELECT id FROM users WHERE username = 'john' LIMIT 1)),
-- Mobile App tasks
((SELECT id FROM projects WHERE name = 'Mobile App Development' LIMIT 1), (SELECT id FROM lists WHERE name = 'iOS Tasks' LIMIT 1), 'iOS App Setup', 'Setup Xcode project and dependencies', 'Completed', 'Medium', '2026-02-01', '2026-02-15', (SELECT id FROM users WHERE username = 'john' LIMIT 1)),
((SELECT id FROM projects WHERE name = 'Mobile App Development' LIMIT 1), (SELECT id FROM lists WHERE name = 'iOS Tasks' LIMIT 1), 'Build Login Screen', 'Implement iOS login screen with authentication', 'In Progress', 'High', '2026-03-01', '2026-03-15', (SELECT id FROM users WHERE username = 'john' LIMIT 1)),
((SELECT id FROM projects WHERE name = 'Mobile App Development' LIMIT 1), (SELECT id FROM lists WHERE name = 'Android Tasks' LIMIT 1), 'Android App Setup', 'Setup Android Studio project', 'To Do', 'Medium', '2026-02-15', '2026-03-01', (SELECT id FROM users WHERE username = 'john' LIMIT 1)),
-- Database Migration tasks
((SELECT id FROM projects WHERE name = 'Database Migration' LIMIT 1), (SELECT id FROM lists WHERE name = 'Planning' LIMIT 1), 'Analyze Legacy Schema', 'Analyze existing database structure', 'To Do', 'High', '2026-03-05', '2026-03-15', (SELECT id FROM users WHERE username = 'admin' LIMIT 1)),
((SELECT id FROM projects WHERE name = 'Database Migration' LIMIT 1), (SELECT id FROM lists WHERE name = 'Planning' LIMIT 1), 'Design New Schema', 'Design optimized database schema', 'To Do', 'High', '2026-03-16', '2026-03-30', (SELECT id FROM users WHERE username = 'admin' LIMIT 1))
ON CONFLICT DO NOTHING;

-- Assign users to tasks
INSERT INTO task_assignees (task_id, user_id) VALUES
-- Website Redesign assignments
((SELECT id FROM tasks WHERE title = 'Create Wireframes' LIMIT 1), (SELECT id FROM users WHERE username = 'sarah' LIMIT 1)),
((SELECT id FROM tasks WHERE title = 'Design Homepage' LIMIT 1), (SELECT id FROM users WHERE username = 'sarah' LIMIT 1)),
((SELECT id FROM tasks WHERE title = 'Setup Frontend Framework' LIMIT 1), (SELECT id FROM users WHERE username = 'john' LIMIT 1)),
((SELECT id FROM tasks WHERE title = 'Build API Endpoints' LIMIT 1), (SELECT id FROM users WHERE username = 'john' LIMIT 1)),
-- Mobile App assignments
((SELECT id FROM tasks WHERE title = 'iOS App Setup' LIMIT 1), (SELECT id FROM users WHERE username = 'john' LIMIT 1)),
((SELECT id FROM tasks WHERE title = 'Build Login Screen' LIMIT 1), (SELECT id FROM users WHERE username = 'john' LIMIT 1)),
((SELECT id FROM tasks WHERE title = 'Android App Setup' LIMIT 1), (SELECT id FROM users WHERE username = 'john' LIMIT 1)),
-- Database Migration assignments
((SELECT id FROM tasks WHERE title = 'Analyze Legacy Schema' LIMIT 1), (SELECT id FROM users WHERE username = 'admin' LIMIT 1)),
((SELECT id FROM tasks WHERE title = 'Design New Schema' LIMIT 1), (SELECT id FROM users WHERE username = 'admin' LIMIT 1))
ON CONFLICT DO NOTHING;

-- Add users to project members
INSERT INTO project_members (project_id, user_id, role_in_project) VALUES
((SELECT id FROM projects WHERE name = 'Website Redesign' LIMIT 1), (SELECT id FROM users WHERE username = 'admin' LIMIT 1), 'Owner'),
((SELECT id FROM projects WHERE name = 'Website Redesign' LIMIT 1), (SELECT id FROM users WHERE username = 'sarah' LIMIT 1), 'Member'),
((SELECT id FROM projects WHERE name = 'Website Redesign' LIMIT 1), (SELECT id FROM users WHERE username = 'john' LIMIT 1), 'Member'),
((SELECT id FROM projects WHERE name = 'Mobile App Development' LIMIT 1), (SELECT id FROM users WHERE username = 'john' LIMIT 1), 'Owner'),
((SELECT id FROM projects WHERE name = 'Mobile App Development' LIMIT 1), (SELECT id FROM users WHERE username = 'mike' LIMIT 1), 'Member'),
((SELECT id FROM projects WHERE name = 'Database Migration' LIMIT 1), (SELECT id FROM users WHERE username = 'admin' LIMIT 1), 'Owner')
ON CONFLICT DO NOTHING;

-- Add workspace members
INSERT INTO workspace_members (workspace_id, user_id, role) VALUES
((SELECT id FROM workspaces WHERE name = 'iTecknologi' LIMIT 1), (SELECT id FROM users WHERE username = 'admin' LIMIT 1), 'Owner'),
((SELECT id FROM workspaces WHERE name = 'iTecknologi' LIMIT 1), (SELECT id FROM users WHERE username = 'john' LIMIT 1), 'Member'),
((SELECT id FROM workspaces WHERE name = 'iTecknologi' LIMIT 1), (SELECT id FROM users WHERE username = 'sarah' LIMIT 1), 'Member'),
((SELECT id FROM workspaces WHERE name = 'iTecknologi' LIMIT 1), (SELECT id FROM users WHERE username = 'mike' LIMIT 1), 'Member')
ON CONFLICT DO NOTHING;

-- Create some sample labels
INSERT INTO labels (name, color) VALUES
('Frontend', '#3E7CB1'),
('Backend', '#1D4E7D'),
('Design', '#F5A623'),
('Bug', '#F4506B'),
('Docs', '#9BA1B4')
ON CONFLICT DO NOTHING;

-- Add labels to some tasks
INSERT INTO task_labels (task_id, label_id) VALUES
((SELECT id FROM tasks WHERE title = 'Create Wireframes' LIMIT 1), (SELECT id FROM labels WHERE name = 'Design' LIMIT 1)),
((SELECT id FROM tasks WHERE title = 'Design Homepage' LIMIT 1), (SELECT id FROM labels WHERE name = 'Design' LIMIT 1)),
((SELECT id FROM tasks WHERE title = 'Setup Frontend Framework' LIMIT 1), (SELECT id FROM labels WHERE name = 'Frontend' LIMIT 1)),
((SELECT id FROM tasks WHERE title = 'Build API Endpoints' LIMIT 1), (SELECT id FROM labels WHERE name = 'Backend' LIMIT 1))
ON CONFLICT DO NOTHING;

-- Create sample task dependencies
INSERT INTO task_dependencies (task_id, depends_on_task_id, dependency_type, created_by) VALUES
((SELECT id FROM tasks WHERE title = 'Design Homepage' LIMIT 1), (SELECT id FROM tasks WHERE title = 'Create Wireframes' LIMIT 1), 'depends_on', (SELECT id FROM users WHERE username = 'sarah' LIMIT 1)),
((SELECT id FROM tasks WHERE title = 'Build API Endpoints' LIMIT 1), (SELECT id FROM tasks WHERE title = 'Setup Frontend Framework' LIMIT 1), 'depends_on', (SELECT id FROM users WHERE username = 'john' LIMIT 1))
ON CONFLICT DO NOTHING;

-- Create sample checklist items
INSERT INTO checklist_items (task_id, content, is_done, position) VALUES
((SELECT id FROM tasks WHERE title = 'Create Wireframes' LIMIT 1), 'Research best practices', true, 0),
((SELECT id FROM tasks WHERE title = 'Create Wireframes' LIMIT 1), 'Sketch initial designs', true, 1),
((SELECT id FROM tasks WHERE title = 'Create Wireframes' LIMIT 1), 'Create digital wireframes', false, 2),
((SELECT id FROM tasks WHERE title = 'Build API Endpoints' LIMIT 1), 'Design API structure', true, 0),
((SELECT id FROM tasks WHERE title = 'Build API Endpoints' LIMIT 1), 'Implement endpoints', false, 1),
((SELECT id FROM tasks WHERE title = 'Build API Endpoints' LIMIT 1), 'Write tests', false, 2)
ON CONFLICT DO NOTHING;

-- Create sample time entries
INSERT INTO time_entries (task_id, user_id, start_time, end_time, duration_minutes, description, date) VALUES
((SELECT id FROM tasks WHERE title = 'Setup Frontend Framework' LIMIT 1), (SELECT id FROM users WHERE username = 'john' LIMIT 1), '2026-01-10 09:00:00', '2026-01-10 12:00:00', 180, 'Initial project setup', '2026-01-10'),
((SELECT id FROM tasks WHERE title = 'Create Wireframes' LIMIT 1), (SELECT id FROM users WHERE username = 'sarah' LIMIT 1), '2026-01-15 10:00:00', '2026-01-15 15:00:00', 300, 'Wireframe design work', '2026-01-15')
ON CONFLICT DO NOTHING;

-- Create sample project checkpoints
INSERT INTO project_checkpoints (project_id, name, description, target_date, is_completed, position) VALUES
((SELECT id FROM projects WHERE name = 'Website Redesign' LIMIT 1), 'Design Complete', 'All design work completed', '2026-02-15', false, 0),
((SELECT id FROM projects WHERE name = 'Website Redesign' LIMIT 1), 'Development Complete', 'All development work completed', '2026-03-15', false, 1),
((SELECT id FROM projects WHERE name = 'Mobile App Development' LIMIT 1), 'MVP Release', 'Minimum viable product release', '2026-05-01', false, 0)
ON CONFLICT DO NOTHING;

-- Create sample activity log entries
INSERT INTO activity_log (user_id, project_id, task_id, action_text) VALUES
((SELECT id FROM users WHERE username = 'admin' LIMIT 1), (SELECT id FROM projects WHERE name = 'Website Redesign' LIMIT 1), NULL, 'created project "Website Redesign"'),
((SELECT id FROM users WHERE username = 'sarah' LIMIT 1), (SELECT id FROM projects WHERE name = 'Website Redesign' LIMIT 1), (SELECT id FROM tasks WHERE title = 'Create Wireframes' LIMIT 1), 'created task "Create Wireframes"'),
((SELECT id FROM users WHERE username = 'john' LIMIT 1), (SELECT id FROM projects WHERE name = 'Website Redesign' LIMIT 1), (SELECT id FROM tasks WHERE title = 'Setup Frontend Framework' LIMIT 1), 'completed task "Setup Frontend Framework"')
ON CONFLICT DO NOTHING;

-- Create sample notifications
INSERT INTO notifications (user_id, type, content, related_task_id, related_project_id) VALUES
((SELECT id FROM users WHERE username = 'sarah' LIMIT 1), 'assign', 'Admin assigned you to task "Create Wireframes"', (SELECT id FROM tasks WHERE title = 'Create Wireframes' LIMIT 1), NULL),
((SELECT id FROM users WHERE username = 'john' LIMIT 1), 'project', 'Admin added you to project "Website Redesign"', NULL, (SELECT id FROM projects WHERE name = 'Website Redesign' LIMIT 1)),
((SELECT id FROM users WHERE username = 'admin' LIMIT 1), 'dependency', 'Sarah added a dependency to task "Design Homepage"', (SELECT id FROM tasks WHERE title = 'Design Homepage' LIMIT 1), NULL)
ON CONFLICT DO NOTHING;

-- ==========================================================
-- INSTRUCTIONS:
-- 1. Run COMPLETE_DATABASE_MIGRATION.sql first
-- 2. Then run this sample_data_seed.sql
-- 3. Login with username: admin, password: admin123
-- 4. You should now see projects, tasks, and data in the dashboard
-- ==========================================================