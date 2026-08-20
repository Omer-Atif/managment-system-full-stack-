<?php
// api/tasks.php
// GET    /tasks.php                 -> list all tasks (each includes assignee_ids[], dependencies[])
// GET    /tasks.php?project_id=...  -> list tasks for one project
// GET    /tasks.php?id=...          -> get one task
// POST   /tasks.php                 -> [Login required] create a task
//        { "title", "project_id"?, "description"?, "status"?, "priority"?, "due_date"?,
//          "assignee_ids"?: ["uuid", ...] }
//        created_by is always the logged-in user — not accepted from the body.
// PUT    /tasks.php?id=...          -> [Login required] update a task. Any of: title,
//        description, status, priority, due_date, project_id. Include "assignee_ids"
//        to REPLACE the full assignee list for the task.
// DELETE /tasks.php?id=...          -> [Login required] delete a task

require __DIR__ . '/config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];

// Fetches assignee UUIDs for one task.
function getAssigneeIds(PDO $pdo, string $taskId): array {
    $stmt = $pdo->prepare('SELECT user_id FROM task_assignees WHERE task_id = :task_id');
    $stmt->execute(['task_id' => $taskId]);
    return array_column($stmt->fetchAll(), 'user_id');
}

// Fetches dependencies for one task.
function getDependencies(PDO $pdo, string $taskId): array {
    $stmt = $pdo->prepare(
        'SELECT td.*, t.title as depends_on_title, t.status as depends_on_status
         FROM task_dependencies td
         JOIN tasks t ON td.depends_on_task_id = t.id
         WHERE td.task_id = :task_id
         ORDER BY td.created_at DESC'
    );
    $stmt->execute(['task_id' => $taskId]);
    return $stmt->fetchAll();
}

// Fetches subtasks for one task.
function getSubtasks(PDO $pdo, string $taskId): array {
    $stmt = $pdo->prepare(
        'SELECT t.*, 
         array_agg(DISTINCT ta.user_id) FILTER (WHERE ta.user_id IS NOT NULL) as assignee_ids,
         (SELECT COUNT(*) FROM checklist_items WHERE task_id = t.id) as checklist_count,
         (SELECT COUNT(*) FROM checklist_items WHERE task_id = t.id AND is_done = true) as checklist_done
         FROM tasks t
         LEFT JOIN task_assignees ta ON t.id = ta.task_id
         WHERE t.parent_task_id = :parent_task_id
         GROUP BY t.id
         ORDER BY t.created_at ASC'
    );
    $stmt->execute(['parent_task_id' => $taskId]);
    return $stmt->fetchAll();
}

// ---- Batched versions of the four helpers above, for list endpoints ----
// Each one takes the full list of task ids from the current page and does a
// single query (using WHERE ... IN (...)) instead of one query per task, then
// hands back a [task_id => value] map so the caller can attach results in a
// plain PHP loop with zero extra queries. Behaviour is identical to calling
// getAssigneeIds()/getDependencies()/getSubtasks()/calculateSubtaskProgress()
// once per row — just without the per-row round trips to Postgres.

function getAssigneeIdsBatch(PDO $pdo, array $taskIds): array {
    if (!$taskIds) return [];
    $placeholders = implode(',', array_fill(0, count($taskIds), '?'));
    $stmt = $pdo->prepare("SELECT task_id, user_id FROM task_assignees WHERE task_id IN ($placeholders)");
    $stmt->execute($taskIds);
    $byTask = array_fill_keys($taskIds, []);
    foreach ($stmt->fetchAll() as $row) {
        $byTask[$row['task_id']][] = $row['user_id'];
    }
    return $byTask;
}

function getDependenciesBatch(PDO $pdo, array $taskIds): array {
    if (!$taskIds) return [];
    $placeholders = implode(',', array_fill(0, count($taskIds), '?'));
    $stmt = $pdo->prepare(
        "SELECT td.*, t.title as depends_on_title, t.status as depends_on_status
         FROM task_dependencies td
         JOIN tasks t ON td.depends_on_task_id = t.id
         WHERE td.task_id IN ($placeholders)
         ORDER BY td.created_at DESC"
    );
    $stmt->execute($taskIds);
    $byTask = array_fill_keys($taskIds, []);
    foreach ($stmt->fetchAll() as $row) {
        $byTask[$row['task_id']][] = $row;
    }
    return $byTask;
}

function getSubtasksBatch(PDO $pdo, array $taskIds): array {
    if (!$taskIds) return [];
    $placeholders = implode(',', array_fill(0, count($taskIds), '?'));
    $stmt = $pdo->prepare(
        "SELECT t.*,
         array_agg(DISTINCT ta.user_id) FILTER (WHERE ta.user_id IS NOT NULL) as assignee_ids,
         (SELECT COUNT(*) FROM checklist_items WHERE task_id = t.id) as checklist_count,
         (SELECT COUNT(*) FROM checklist_items WHERE task_id = t.id AND is_done = true) as checklist_done
         FROM tasks t
         LEFT JOIN task_assignees ta ON t.id = ta.task_id
         WHERE t.parent_task_id IN ($placeholders)
         GROUP BY t.id
         ORDER BY t.created_at ASC"
    );
    $stmt->execute($taskIds);
    $byParent = array_fill_keys($taskIds, []);
    foreach ($stmt->fetchAll() as $row) {
        $byParent[$row['parent_task_id']][] = $row;
    }
    return $byParent;
}

function calculateSubtaskProgressBatch(PDO $pdo, array $taskIds): array {
    if (!$taskIds) return [];
    $placeholders = implode(',', array_fill(0, count($taskIds), '?'));
    $stmt = $pdo->prepare(
        "SELECT parent_task_id,
         COUNT(*) as total,
         COUNT(*) FILTER (WHERE status = 'Completed') as completed
         FROM tasks WHERE parent_task_id IN ($placeholders)
         GROUP BY parent_task_id"
    );
    $stmt->execute($taskIds);
    $byParent = array_fill_keys($taskIds, 0);
    foreach ($stmt->fetchAll() as $row) {
        $byParent[$row['parent_task_id']] = $row['total'] == 0
            ? 0
            : (int)(($row['completed'] / $row['total']) * 100);
    }
    return $byParent;
}

// Attaches assignee_ids/dependencies/subtasks/subtask_progress to every row in
// $rows using the 4 batched lookups above (4 queries total, regardless of how
// many rows there are) instead of looping calling the per-task functions.
function attachTaskExtras(PDO $pdo, array $rows): array {
    $ids = array_column($rows, 'id');
    $assigneesByTask   = getAssigneeIdsBatch($pdo, $ids);
    $dependenciesByTask= getDependenciesBatch($pdo, $ids);
    $subtasksByTask    = getSubtasksBatch($pdo, $ids);
    $progressByTask    = calculateSubtaskProgressBatch($pdo, $ids);
    foreach ($rows as &$row) {
        $row['assignee_ids']      = $assigneesByTask[$row['id']] ?? [];
        $row['dependencies']      = $dependenciesByTask[$row['id']] ?? [];
        $row['subtasks']          = $subtasksByTask[$row['id']] ?? [];
        $row['subtask_progress']  = $progressByTask[$row['id']] ?? 0;
    }
    unset($row);
    return $rows;
}

// Calculate parent task progress based on subtasks
function calculateSubtaskProgress(PDO $pdo, string $taskId): int {
    $stmt = $pdo->prepare(
        'SELECT 
         COUNT(*) as total,
         COUNT(*) FILTER (WHERE status = \'Completed\') as completed
         FROM tasks WHERE parent_task_id = :parent_task_id'
    );
    $stmt->execute(['parent_task_id' => $taskId]);
    $result = $stmt->fetch();
    
    if (!$result || $result['total'] == 0) return 0;
    return (int)(($result['completed'] / $result['total']) * 100);
}

// Replaces the full assignee list for a task with the given array of user UUIDs.
function setAssignees(PDO $pdo, string $taskId, array $userIds): void {
    $del = $pdo->prepare('DELETE FROM task_assignees WHERE task_id = :task_id');
    $del->execute(['task_id' => $taskId]);

    $ins = $pdo->prepare(
        'INSERT INTO task_assignees (task_id, user_id) VALUES (:task_id, :user_id)
         ON CONFLICT DO NOTHING'
    );
    foreach ($userIds as $userId) {
        if (!$userId) continue;
        $ins->execute(['task_id' => $taskId, 'user_id' => $userId]);
    }
}

// Inserts a notification for every user in $assigneeIds who was just assigned to
// this task, skipping $actorId so people don't get notified about their own action.
function notifyNewAssignees(PDO $pdo, string $taskId, string $taskTitle, array $assigneeIds, ?string $actorId): void {
    $assigneeIds = array_values(array_unique(array_filter($assigneeIds)));
    if (!$assigneeIds) return;

    $actorName = 'Someone';
    if ($actorId) {
        $s = $pdo->prepare('SELECT name FROM users WHERE id = :id');
        $s->execute(['id' => $actorId]);
        if ($row = $s->fetch()) $actorName = $row['name'];
    }

    $ins = $pdo->prepare(
        'INSERT INTO notifications (user_id, type, content, related_task_id)
         VALUES (:user_id, :type, :content, :task_id)'
    );
    foreach ($assigneeIds as $userId) {
        if ($actorId && $userId === $actorId) continue; // don't notify yourself
        $ins->execute([
            'user_id' => $userId,
            'type'    => 'assign',
            'content' => "$actorName assigned you to the task \"$taskTitle\".",
            'task_id' => $taskId,
        ]);
    }
}

if ($method === 'GET') {
    requireLogin();
    if (isset($_GET['id'])) {
        $stmt = $pdo->prepare('SELECT * FROM tasks WHERE id = :id');
        $stmt->execute(['id' => $_GET['id']]);
        $row = $stmt->fetch();
        if (!$row) respond(['error' => 'Not found'], 404);
        $row['assignee_ids'] = getAssigneeIds($pdo, $row['id']);
        $row['dependencies'] = getDependencies($pdo, $row['id']);
        $row['subtasks'] = getSubtasks($pdo, $row['id']);
        $row['subtask_progress'] = calculateSubtaskProgress($pdo, $row['id']);
        respond($row);
    }

    if (isset($_GET['project_id'])) {
        $stmt = $pdo->prepare('SELECT * FROM tasks WHERE project_id = :pid ORDER BY created_at DESC');
        $stmt->execute(['pid' => $_GET['project_id']]);
        $rows = $stmt->fetchAll();
    } elseif (isset($_GET['list_id'])) {
        $stmt = $pdo->prepare('SELECT * FROM tasks WHERE list_id = :lid ORDER BY created_at DESC');
        $stmt->execute(['lid' => $_GET['list_id']]);
        $rows = $stmt->fetchAll();
    } elseif (isset($_GET['parent_task_id'])) {
        $stmt = $pdo->prepare('SELECT * FROM tasks WHERE parent_task_id = :pid ORDER BY created_at ASC');
        $stmt->execute(['pid' => $_GET['parent_task_id']]);
        $rows = $stmt->fetchAll();
    } else {
        $rows = $pdo->query('SELECT * FROM tasks ORDER BY created_at DESC')->fetchAll();
    }

    $rows = attachTaskExtras($pdo, $rows);
    respond($rows);
}

if ($method === 'POST') {
    $actorId = requireLogin();
    $body = input();

    if (empty($body['title'])) {
        respond(['error' => 'title is required'], 422);
    }

    if (!empty($body['parent_task_id'])) {
        $parentCheck = $pdo->prepare('SELECT parent_task_id, project_id, list_id FROM tasks WHERE id=:id');
        $parentCheck->execute(['id'=>$body['parent_task_id']]);
        $parent = $parentCheck->fetch();
        if (!$parent) respond(['error'=>'Parent task not found'],404);
        if (!empty($parent['parent_task_id'])) respond(['error'=>'Only one subtask level is supported'],422);
        if (($body['project_id'] ?? null) !== ($parent['project_id'] ?? null)) respond(['error'=>'Subtask must belong to the same project'],422);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO tasks (project_id, list_id, parent_task_id, title, description, status, priority, due_date, created_by)
         VALUES (:project_id, :list_id, :parent_task_id, :title, :description, :status, :priority, :due_date, :created_by)
         RETURNING *'
    );
    $stmt->execute([
        'project_id'  => $body['project_id'] ?? null,
        'list_id'     => $body['list_id'] ?? null,
        'parent_task_id' => $body['parent_task_id'] ?? null,
        'title'       => $body['title'],
        'description' => $body['description'] ?? null,
        'status'      => $body['status'] ?? 'To Do',
        'priority'    => $body['priority'] ?? 'Medium',
        'due_date'    => $body['due_date'] ?? null,
        // Always the real logged-in user — never trust a client-supplied
        // created_by, or anyone could attribute tasks to someone else.
        'created_by'  => $actorId,
    ]);
    $task = $stmt->fetch();

    $assigneeIds = $body['assignee_ids'] ?? [];
    if ($assigneeIds) {
        setAssignees($pdo, $task['id'], $assigneeIds);
        notifyNewAssignees($pdo, $task['id'], $task['title'], $assigneeIds, $actorId);
    }
    $task['assignee_ids'] = getAssigneeIds($pdo, $task['id']);
    $task['dependencies'] = getDependencies($pdo, $task['id']);
    $task['subtasks'] = getSubtasks($pdo, $task['id']);
    $task['subtask_progress'] = calculateSubtaskProgress($pdo, $task['id']);

    respond($task, 201);
}

if ($method === 'PUT') {
    $actorId = requireLogin();
    if (empty($_GET['id'])) {
        respond(['error' => 'id query param is required'], 422);
    }
    $taskId = $_GET['id'];
    $body = input();

    $existingStmt = $pdo->prepare('SELECT * FROM tasks WHERE id=:id');
    $existingStmt->execute(['id'=>$taskId]);
    $existing = $existingStmt->fetch();
    if (!$existing) respond(['error'=>'Not found'],404);

    // Only update columns that were actually provided.
    if (array_key_exists('parent_task_id', $body) && !empty($body['parent_task_id'])) {
        $parentCheck = $pdo->prepare('SELECT parent_task_id, project_id FROM tasks WHERE id=:id');
        $parentCheck->execute(['id'=>$body['parent_task_id']]);
        $parent = $parentCheck->fetch();
        if (!$parent) respond(['error'=>'Parent task not found'],404);
        if (!empty($parent['parent_task_id'])) respond(['error'=>'Only one subtask level is supported'],422);
        $targetProject = $body['project_id'] ?? $existing['project_id'];
        if (($targetProject ?? null) !== ($parent['project_id'] ?? null)) respond(['error'=>'Subtask must belong to the same project'],422);
    }

    $fields = [];
    $params = ['id' => $taskId];
    foreach (['project_id', 'list_id', 'parent_task_id', 'title', 'description', 'status', 'priority', 'due_date'] as $col) {
        if (array_key_exists($col, $body)) {
            $fields[] = "$col = :$col";
            $params[$col] = $body[$col];
        }
    }

    if ($fields) {
        $fields[] = 'updated_at = now()';
        $sql = 'UPDATE tasks SET ' . implode(', ', $fields) . ' WHERE id = :id RETURNING *';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $task = $stmt->fetch();
        if (!$task) respond(['error' => 'Not found'], 404);
    } else {
        $stmt = $pdo->prepare('SELECT * FROM tasks WHERE id = :id');
        $stmt->execute(['id' => $taskId]);
        $task = $stmt->fetch();
        if (!$task) respond(['error' => 'Not found'], 404);
    }

    if (array_key_exists('assignee_ids', $body)) {
        $oldAssigneeIds = getAssigneeIds($pdo, $taskId);
        setAssignees($pdo, $taskId, $body['assignee_ids']);
        $newlyAdded = array_diff($body['assignee_ids'], $oldAssigneeIds);
        if ($newlyAdded) {
            // Always the real logged-in user — never trust a client-supplied
            // assigned_by, or anyone could attribute assignments to someone else.
            notifyNewAssignees($pdo, $taskId, $task['title'], $newlyAdded, $actorId);
        }
    }
    $task['assignee_ids'] = getAssigneeIds($pdo, $taskId);
    $task['dependencies'] = getDependencies($pdo, $taskId);
    $task['subtasks'] = getSubtasks($pdo, $taskId);
    $task['subtask_progress'] = calculateSubtaskProgress($pdo, $taskId);

    respond($task);
}

if ($method === 'DELETE') {
    requireLogin();
    if (empty($_GET['id'])) {
        respond(['error' => 'id query param is required'], 422);
    }
    $stmt = $pdo->prepare('DELETE FROM tasks WHERE id = :id RETURNING id');
    $stmt->execute(['id' => $_GET['id']]);
    $deleted = $stmt->fetch();
    if (!$deleted) respond(['error' => 'Not found'], 404);
    respond(['message' => 'Deleted', 'id' => $deleted['id']]);
}

respond(['error' => 'Method not allowed'], 405);    