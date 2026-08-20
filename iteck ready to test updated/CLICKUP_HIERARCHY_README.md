# ClickUp Hierarchy Upgrade

This build adds the requested ClickUp-style hierarchy without removing the existing project/task system.

## Hierarchy

User
→ Workspace
→ Space
→ Folder / Project
→ List
→ Task
→ Subtask

Subtasks are intentionally limited to one level.

## What was added

- Multiple workspaces per user
- Workspace switcher in the sidebar
- Workspace creation
- Spaces
- Projects represented as Folders
- Lists inside folders/projects
- Existing projects migrated into the hierarchy
- Existing tasks attached to a migrated `General` list
- List selection when creating a task
- One-level subtasks
- Server-side prevention of sub-subtasks
- Hierarchy API
- PostgreSQL migration
- Existing project/task APIs extended rather than replaced

## IMPORTANT: database migration

Because this is an existing project, do NOT delete your current database.

Run:

```sql
\i clickup_hierarchy_upgrade.sql
```

against the same PostgreSQL database used by the app.

The migration creates a default `iTecknologi` workspace, adds active users to it, creates a default development Space, converts every existing Project into a Folder, creates a `General` List for each Project, and attaches existing Tasks to that List.

## Fresh installation

`schema.sql` already contains the hierarchy upgrade at the bottom, so a fresh database gets the new tables/columns automatically.

## New API

`api/hierarchy.php`

Supported operations:

- GET hierarchy/tree
- POST create workspace
- POST create space
- POST create project/folder
- POST create list
- POST link an existing project as a folder
- POST add workspace member
- PUT rename/update hierarchy items

## Existing APIs

`api/projects.php` now accepts/returns workspace and hierarchy IDs.

`api/tasks.php` now supports:

- `list_id`
- `parent_task_id`
- `?list_id=...`
- `?parent_task_id=...`

The old project/task endpoints remain in place.
