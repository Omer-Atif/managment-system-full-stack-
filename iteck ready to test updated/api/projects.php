<?php
// api/projects.php
// GET  /projects.php          -> list all projects (each includes member_ids[])
// GET  /projects.php?id=...   -> get one project (includes member_ids[])
// POST /projects.php          -> [Login required] create a project
//      { "name", "description"?, "priority"?, "due_date"?, "owner_id"?,
//        "member_ids"?: ["uuid", ...] }   <- people to assign to the project.
//        The owner (if given) is always added as a member too. Everyone in
//        member_ids (other than the owner) gets a notification.
//        owner_id defaults to whoever is logged in if not supplied.
// PUT  /projects.php?id=... -> [Login required] update a project (name, description,
//        status, priority, start_date, due_date, progress — only fields present in
//        the body are changed). Setting status to "Completed" is restricted: an
//        Admin can always do it; anyone else can only do it once every task on the
//        project already has status "Completed" (this is what lets the frontend
//        auto-complete a project the moment its last task is finished, while still
//        blocking a non-admin from completing a project with open work).
// DELETE /projects.php?id=... -> [Owner or Admin only] permanently delete a project.
//        Per schema.sql, this project's chat/activity/members/notifications
//        cascade-delete with it, but its TASKS are NOT deleted — they keep
//        existing with project_id set to NULL (schema.sql uses ON DELETE
//        SET NULL for tasks.project_id), so no task history is silently lost.
//        Delete a project's tasks individually first if you want them gone too.

require __DIR__ . '/config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];

// Fetches member UUIDs for one project.
function workspaceRoleExists(PDO $pdo, string $workspaceId, string $userId): bool {
    $s = $pdo->prepare('SELECT 1 FROM workspace_members WHERE workspace_id=:w AND user_id=:u');
    $s->execute(['w'=>$workspaceId,'u'=>$userId]);
    return (bool)$s->fetchColumn();
}

function getProjectMemberIds(PDO $pdo, string $projectId): array {
    $stmt = $pdo->prepare('SELECT user_id FROM project_members WHERE project_id = :pid');
    $stmt->execute(['pid' => $projectId]);
    return array_column($stmt->fetchAll(), 'user_id');
}

// Adds users to a project's member list (safe to call with people already on it).
function addProjectMembers(PDO $pdo, string $projectId, array $userIds, string $role = 'Member'): void {
    $ins = $pdo->prepare(
        'INSERT INTO project_members (project_id, user_id, role_in_project)
         VALUES (:pid, :uid, :role)
         ON CONFLICT (project_id, user_id) DO NOTHING'
    );
    foreach ($userIds as $userId) {
        if (!$userId) continue;
        $ins->execute(['pid' => $projectId, 'uid' => $userId, 'role' => $role]);
    }
}

// Notifies every user in $memberIds that they were added to the project, skipping $actorId.
function notifyNewProjectMembers(PDO $pdo, string $projectId, string $projectName, array $memberIds, ?string $actorId): void {
    $memberIds = array_values(array_unique(array_filter($memberIds)));
    if (!$memberIds) return;

    $actorName = 'Someone';
    if ($actorId) {
        $s = $pdo->prepare('SELECT name FROM users WHERE id = :id');
        $s->execute(['id' => $actorId]);
        if ($row = $s->fetch()) $actorName = $row['name'];
    }

    $ins = $pdo->prepare(
        'INSERT INTO notifications (user_id, type, content, related_project_id)
         VALUES (:user_id, :type, :content, :project_id)'
    );
    foreach ($memberIds as $userId) {
        if ($actorId && $userId === $actorId) continue; // don't notify yourself
        $ins->execute([
            'user_id'    => $userId,
            'type'       => 'project',
            'content'    => "$actorName added you to the project \"$projectName\".",
            'project_id' => $projectId,
        ]);
    }
}

if ($method === 'GET') {
    requireLogin();
    $workspaceId = $_GET['workspace_id'] ?? null;
    if (isset($_GET['id'])) {
        $sql = 'SELECT * FROM projects WHERE id = :id';
        $params = ['id' => $_GET['id']];
        if ($workspaceId) { $sql .= ' AND workspace_id = :workspace_id'; $params['workspace_id'] = $workspaceId; }
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $row = $stmt->fetch();
        if (!$row) respond(['error' => 'Not found'], 404);
        $row['member_ids'] = getProjectMemberIds($pdo, $row['id']);
        
        // Get project checkpoints
        $checkpointStmt = $pdo->prepare('SELECT * FROM project_checkpoints WHERE project_id = :project_id ORDER BY position');
        $checkpointStmt->execute(['project_id' => $row['id']]);
        $row['checkpoints'] = $checkpointStmt->fetchAll();
        
        respond($row);
    }

    if ($workspaceId) {
        $stmt = $pdo->prepare('SELECT * FROM projects WHERE workspace_id = :workspace_id ORDER BY created_at DESC');
        $stmt->execute(['workspace_id' => $workspaceId]);
        $rows = $stmt->fetchAll();
    } else {
        $rows = $pdo->query('SELECT * FROM projects ORDER BY created_at DESC')->fetchAll();
    }
    foreach ($rows as &$row) {
        $row['member_ids'] = getProjectMemberIds($pdo, $row['id']);
    }
    respond($rows);
}

if ($method === 'POST') {
    $actorId = requireLogin();
    $body = input();

    if (empty($body['name'])) {
        respond(['error' => 'name is required'], 422);
    }

    $workspaceId = $body['workspace_id'] ?? null;
    if (!$workspaceId) {
        $ws = $pdo->prepare('SELECT workspace_id FROM workspace_members WHERE user_id=:u ORDER BY created_at LIMIT 1');
        $ws->execute(['u'=>$actorId]);
        $workspaceId = $ws->fetchColumn();
    }
    if (!$workspaceId) respond(['error'=>'A workspace is required to create a project'],422);
    if (!workspaceRoleExists($pdo, $workspaceId, $actorId)) respond(['error'=>'You are not a member of this workspace'],403);

    // A project only shows up in the ClickUp-style hierarchy tree if it has a
    // matching row in `folders`. The hierarchy API's create_folder action
    // makes one automatically, but this endpoint is also reachable straight
    // from the plain "New Project" button, which doesn't know about
    // spaces/folders at all. So: if the caller didn't pick a space, fall back
    // to (or create) a default space in the target workspace and always
    // create a folder — that way every project is visible in the hierarchy
    // no matter which UI path created it.
    $spaceId = $body['space_id'] ?? null;
    if (!$spaceId) {
        $sp = $pdo->prepare('SELECT id FROM spaces WHERE workspace_id=:w ORDER BY position,created_at LIMIT 1');
        $sp->execute(['w' => $workspaceId]);
        $spaceId = $sp->fetchColumn();
        if (!$spaceId) {
            $sp = $pdo->prepare(
                "INSERT INTO spaces(workspace_id,name,description,icon,position)
                 VALUES(:w,'General','Default space',:i,0) RETURNING id"
            );
            $sp->execute(['w' => $workspaceId, 'i' => '▦']);
            $spaceId = $sp->fetchColumn();
        }
    }

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare(
            'INSERT INTO projects (name, description, status, priority, start_date, due_date, owner_id, workspace_id, space_id)
             VALUES (:name, :description, :status, :priority, :start_date, :due_date, :owner_id, :workspace_id, :space_id)
             RETURNING *'
        );
        $stmt->execute([
            'name'        => $body['name'],
            'description' => $body['description'] ?? null,
            'status'      => $body['status'] ?? 'Planning',
            'priority'    => $body['priority'] ?? 'Medium',
            'start_date'  => $body['start_date'] ?? null,
            'due_date'    => $body['due_date'] ?? null,
            // Trust the session over the request body, but still allow the caller
            // to explicitly hand ownership to a teammate (e.g. a manager setting
            // up a project on someone else's behalf) — only the *default* changes.
            'owner_id'    => $body['owner_id'] ?? $actorId,
            'workspace_id'=> $workspaceId,
            'space_id'    => $spaceId,
        ]);
        $project = $stmt->fetch();

        $folderId = $body['folder_id'] ?? null;
        if (!$folderId) {
            $f = $pdo->prepare('INSERT INTO folders(space_id,project_id,name,position) VALUES(:s,:p,:n,0) RETURNING id');
            $f->execute(['s' => $spaceId, 'p' => $project['id'], 'n' => $project['name']]);
            $folderId = $f->fetchColumn();
        }
        $pdo->prepare('UPDATE projects SET folder_id=:f WHERE id=:p')->execute(['f' => $folderId, 'p' => $project['id']]);
        $project['folder_id'] = $folderId;

        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        respondError('Could not create project', 500, $e);
    }

    $ownerId = $body['owner_id'] ?? $actorId;
    if ($ownerId) {
        addProjectMembers($pdo, $project['id'], [$ownerId], 'Owner');
    }

    $memberIds = $body['member_ids'] ?? [];
    if ($memberIds) {
        addProjectMembers($pdo, $project['id'], $memberIds, 'Member');
        notifyNewProjectMembers($pdo, $project['id'], $project['name'], $memberIds, $ownerId);
    }

    $project['member_ids'] = getProjectMemberIds($pdo, $project['id']);
    respond($project, 201);
}

if ($method === 'PUT') {
    $actorId = requireLogin();
    if (empty($_GET['id'])) {
        respond(['error' => 'id query param is required'], 422);
    }
    $projectId = $_GET['id'];
    $body = input();

    $stmt = $pdo->prepare('SELECT * FROM projects WHERE id = :id');
    $stmt->execute(['id' => $projectId]);
    $existing = $stmt->fetch();
    if (!$existing) respond(['error' => 'Not found'], 404);

    $roleStmt = $pdo->prepare('SELECT role FROM users WHERE id = :id');
    $roleStmt->execute(['id' => $actorId]);
    $isAdmin = ($roleStmt->fetch()['role'] ?? null) === 'Admin';

    // Marking a project "Completed" is gated: an admin can always do it, and
    // anyone else can only do it when every task on the project is already
    // Completed (i.e. the request is just syncing status to reality rather
    // than overriding it — this is what powers auto-complete-on-last-task).
    // This check is server-side and ignores anything the client claims, so
    // it can't be spoofed by a non-admin client.
    if (array_key_exists('status', $body) && $body['status'] === 'Completed' && $existing['status'] !== 'Completed') {
        if (!$isAdmin) {
            $countStmt = $pdo->prepare(
                'SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE status = \'Completed\') AS done
                 FROM tasks WHERE project_id = :pid'
            );
            $countStmt->execute(['pid' => $projectId]);
            $counts = $countStmt->fetch();
            $allTasksDone = $counts && (int)$counts['total'] > 0 && (int)$counts['total'] === (int)$counts['done'];
            if (!$allTasksDone) {
                respond(['error' => 'Only an admin can mark a project as completed.'], 403);
            }
        }
    }

    $fields = [];
    $params = ['id' => $projectId];
    foreach (['name', 'description', 'status', 'priority', 'start_date', 'due_date', 'progress', 'workspace_id', 'space_id', 'folder_id'] as $col) {
        if (array_key_exists($col, $body)) {
            $fields[] = "$col = :$col";
            $params[$col] = $body[$col];
        }
    }

    if ($fields) {
        $sql = 'UPDATE projects SET ' . implode(', ', $fields) . ' WHERE id = :id RETURNING *';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $project = $stmt->fetch();
        if (!$project) respond(['error' => 'Not found'], 404);
    } else {
        $project = $existing;
    }

    $project['member_ids'] = getProjectMemberIds($pdo, $project['id']);
    respond($project);
}

if ($method === 'DELETE') {
    $actorId = requireLogin();
    if (empty($_GET['id'])) {
        respond(['error' => 'id query param is required'], 422);
    }

    $stmt = $pdo->prepare('SELECT owner_id FROM projects WHERE id = :id');
    $stmt->execute(['id' => $_GET['id']]);
    $project = $stmt->fetch();
    if (!$project) respond(['error' => 'Not found'], 404);

    $roleStmt = $pdo->prepare('SELECT role FROM users WHERE id = :id');
    $roleStmt->execute(['id' => $actorId]);
    $isAdmin = ($roleStmt->fetch()['role'] ?? null) === 'Admin';

    if (!$isAdmin && $project['owner_id'] !== $actorId) {
        respond(['error' => 'Only the project owner or an admin can delete this project'], 403);
    }

    $del = $pdo->prepare('DELETE FROM projects WHERE id = :id RETURNING id');
    $del->execute(['id' => $_GET['id']]);
    $row = $del->fetch();
    if (!$row) respond(['error' => 'Not found'], 404);
    respond(['message' => 'Deleted', 'id' => $row['id']]);
}

respond(['error' => 'Method not allowed'], 405);