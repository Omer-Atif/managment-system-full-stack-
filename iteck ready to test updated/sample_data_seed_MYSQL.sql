-- ==========================================================
-- SAMPLE DATA SEED FOR TESTING - MYSQL VERSION
-- For XAMPP with MySQL/MariaDB
-- ==========================================================

-- Create sample users (if not exists)
INSERT INTO users (id, name, username, password_hash, role, department, created_at) VALUES
('u1', 'Admin', 'admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Admin', 'Management', NOW()),
('u2', 'John Developer', 'john', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Member', 'Engineering', NOW()),
('u3', 'Sarah Designer', 'sarah', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Member', 'Design', NOW()),
('u4', 'Mike Tester', 'mike', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Member', 'QA', NOW())
ON DUPLICATE KEY UPDATE username=VALUES(username);

-- Note: Password hash above is for 'password123'
-- For production, use proper password hashing

-- Create default workspace
INSERT INTO workspaces (id, name, description, owner_id, created_at) VALUES
('w1', 'iTecknologi', 'Default workspace for testing', 'u1', NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Create default space
INSERT INTO spaces (id, workspace_id, name, description, icon, position, created_at) VALUES
('s1', 'w1', 'Software Development', 'Development projects', '💻', 0, NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Create sample projects
INSERT INTO projects (id, name, description, status, priority, start_date, due_date, progress, owner_id, workspace_id, space_id, created_at) VALUES
('p1', 'Website Redesign', 'Redesign company website with modern UI', 'Active', 'High', '2026-01-01', '2026-03-31', 45, 'u1', 'w1', 's1', NOW()),
('p2', 'Mobile App Development', 'Build mobile app for iOS and Android', 'Active', 'Medium', '2026-02-01', '2026-06-30', 30, 'u2', 'w1', 's1', NOW()),
('p3', 'Database Migration', 'Migrate legacy database to new system', 'Planning', 'High', '2026-03-01', '2026-04-30', 0, 'u1', 'w1', 's1', NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Create folders for projects
INSERT INTO folders (id, space_id, project_id, name, position, created_at) VALUES
('f1', 's1', 'p1', 'Website Redesign', 0, NOW()),
('f2', 's1', 'p2', 'Mobile App Development', 1, NOW()),
('f3', 's1', 'p3', 'Database Migration', 2, NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Update projects with folder IDs
UPDATE projects SET folder_id = 'f1' WHERE id = 'p1';
UPDATE projects SET folder_id = 'f2' WHERE id = 'p2';
UPDATE projects SET folder_id = 'f3' WHERE id = 'p3';

-- Create lists for each project
INSERT INTO lists (id, folder_id, name, description, position, created_at) VALUES
('l1', 'f1', 'Design Tasks', 'UI/UX design tasks', 0, NOW()),
('l2', 'f1', 'Development Tasks', 'Frontend and backend tasks', 1, NOW()),
('l3', 'f2', 'iOS Tasks', 'iOS specific tasks', 0, NOW()),
('l4', 'f2', 'Android Tasks', 'Android specific tasks', 1, NOW()),
('l5', 'f3', 'Planning', 'Migration planning tasks', 0, NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Create sample tasks
INSERT INTO tasks (id, project_id, list_id, title, description, status, priority, start_date, due_date, created_by, created_at) VALUES
-- Website Redesign tasks
('t1', 'p1', 'l1', 'Create Wireframes', 'Design initial wireframes for all pages', 'In Progress', 'High', '2026-01-15', '2026-01-30', 'u3', NOW()),
('t2', 'p1', 'l1', 'Design Homepage', 'Design the homepage layout and components', 'To Do', 'High', '2026-02-01', '2026-02-15', 'u3', NOW()),
('t3', 'p1', 'l2', 'Setup Frontend Framework', 'Initialize React/Vue.js project structure', 'Completed', 'Medium', '2026-01-10', '2026-01-20', 'u2', NOW()),
('t4', 'p1', 'l2', 'Build API Endpoints', 'Create REST API endpoints for backend functionality', 'In Progress', 'High', '2026-02-01', '2026-03-15', 'u2', NOW()),
-- Mobile App tasks
('t5', 'p2', 'l3', 'iOS App Setup', 'Setup Xcode project and dependencies', 'Completed', 'Medium', '2026-02-01', '2026-02-15', 'u2', NOW()),
('t6', 'p2', 'l3', 'Build Login Screen', 'Implement iOS login screen with authentication', 'In Progress', 'High', '2026-03-01', '2026-03-15', 'u2', NOW()),
('t7', 'p2', 'l4', 'Android App Setup', 'Setup Android Studio project', 'To Do', 'Medium', '2026-02-15', '2026-03-01', 'u2', NOW()),
-- Database Migration tasks
('t8', 'p3', 'l5', 'Analyze Legacy Schema', 'Analyze existing database structure', 'To Do', 'High', '2026-03-05', '2026-03-15', 'u1', NOW()),
('t9', 'p3', 'l5', 'Design New Schema', 'Design optimized database schema', 'To Do', 'High', '2026-03-16', '2026-03-30', 'u1', NOW())
ON DUPLICATE KEY UPDATE title=VALUES(title);

-- Assign users to tasks
INSERT INTO task_assignees (task_id, user_id) VALUES
('t1', 'u3'),
('t2', 'u3'),
('t3', 'u2'),
('t4', 'u2'),
('t5', 'u2'),
('t6', 'u2'),
('t7', 'u2'),
('t8', 'u1'),
('t9', 'u1')
ON DUPLICATE KEY UPDATE user_id=VALUES(user_id);

-- Add users to project members
INSERT INTO project_members (project_id, user_id, role_in_project) VALUES
('p1', 'u1', 'Owner'),
('p1', 'u3', 'Member'),
('p1', 'u2', 'Member'),
('p2', 'u2', 'Owner'),
('p2', 'u4', 'Member'),
('p3', 'u1', 'Owner')
ON DUPLICATE KEY UPDATE user_id=VALUES(user_id);

-- Add workspace members
INSERT INTO workspace_members (workspace_id, user_id, role, created_at) VALUES
('w1', 'u1', 'Owner', NOW()),
('w1', 'u2', 'Member', NOW()),
('w1', 'u3', 'Member', NOW()),
('w1', 'u4', 'Member', NOW())
ON DUPLICATE KEY UPDATE user_id=VALUES(user_id);

-- Create some sample labels
INSERT INTO labels (id, name, color) VALUES
('lb1', 'Frontend', '#3E7CB1'),
('lb2', 'Backend', '#1D4E7D'),
('lb3', 'Design', '#F5A623'),
('lb4', 'Bug', '#F4506B'),
('lb5', 'Docs', '#9BA1B4')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Add labels to some tasks
INSERT INTO task_labels (task_id, label_id) VALUES
('t1', 'lb3'),
('t2', 'lb3'),
('t3', 'lb1'),
('t4', 'lb2')
ON DUPLICATE KEY UPDATE label_id=VALUES(label_id);

-- Create sample task dependencies
INSERT INTO task_dependencies (id, task_id, depends_on_task_id, dependency_type, created_by, created_at) VALUES
('d1', 't2', 't1', 'depends_on', 'u3', NOW()),
('d2', 't4', 't3', 'depends_on', 'u2', NOW())
ON DUPLICATE KEY UPDATE task_id=VALUES(task_id);

-- Create sample checklist items
INSERT INTO checklist_items (id, task_id, content, is_done, position) VALUES
('ci1', 't1', 'Research best practices', 1, 0),
('ci2', 't1', 'Sketch initial designs', 1, 1),
('ci3', 't1', 'Create digital wireframes', 0, 2),
('ci4', 't4', 'Design API structure', 1, 0),
('ci5', 't4', 'Implement endpoints', 0, 1),
('ci6', 't4', 'Write tests', 0, 2)
ON DUPLICATE KEY UPDATE content=VALUES(content);

-- Create sample time entries
INSERT INTO time_entries (id, task_id, user_id, start_time, end_time, duration_minutes, description, date, created_at) VALUES
('te1', 't3', 'u2', '2026-01-10 09:00:00', '2026-01-10 12:00:00', 180, 'Initial project setup', '2026-01-10', NOW()),
('te2', 't1', 'u3', '2026-01-15 10:00:00', '2026-01-15 15:00:00', 300, 'Wireframe design work', '2026-01-15', NOW())
ON DUPLICATE KEY UPDATE task_id=VALUES(task_id);

-- Create sample project checkpoints
INSERT INTO project_checkpoints (id, project_id, name, description, target_date, is_completed, position, created_at) VALUES
('pc1', 'p1', 'Design Complete', 'All design work completed', '2026-02-15', 0, 0, NOW()),
('pc2', 'p1', 'Development Complete', 'All development work completed', '2026-03-15', 0, 1, NOW()),
('pc3', 'p2', 'MVP Release', 'Minimum viable product release', '2026-05-01', 0, 0, NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Create sample activity log entries
INSERT INTO activity_log (id, user_id, project_id, task_id, action_text, created_at) VALUES
('al1', 'u1', 'p1', NULL, 'created project "Website Redesign"', NOW()),
('al2', 'u3', 'p1', 't1', 'created task "Create Wireframes"', NOW()),
('al3', 'u2', 'p1', 't3', 'completed task "Setup Frontend Framework"', NOW())
ON DUPLICATE KEY UPDATE action_text=VALUES(action_text);

-- Create sample notifications
INSERT INTO notifications (id, user_id, type, content, related_task_id, related_project_id, is_read, created_at) VALUES
('n1', 'u3', 'assign', 'Admin assigned you to task "Create Wireframes"', 't1', NULL, 0, NOW()),
('n2', 'u2', 'project', 'Admin added you to project "Website Redesign"', NULL, 'p1', 0, NOW()),
('n3', 'u1', 'dependency', 'Sarah added a dependency to task "Design Homepage"', 't2', NULL, 0, NOW())
ON DUPLICATE KEY UPDATE content=VALUES(content);

-- ==========================================================
-- LOGIN CREDENTIALS:
-- Username: admin
-- Password: password123
-- 
-- Other users: john, sarah, mike (all with password: password123)
-- ==========================================================