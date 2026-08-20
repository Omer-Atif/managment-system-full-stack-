<?php
// api/dependencies.php
// GET  /dependencies.php?task_id=...           -> get dependencies for a task
// GET  /dependencies.php?depends_on_task_id=... -> get tasks that depend on this task
// POST /dependencies.php                        -> create a dependency relationship
//      { "task_id", "depends_on_task_id", "dependency_type" }
// DELETE /dependencies.php?id=...               -> delete a dependency

require __DIR__ . '/config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];

// Helper function to detect circular dependencies
function hasCircularDependency(PDO $pdo, string $taskId, string $dependsOnTaskId): bool {
    // Check if dependsOnTaskId eventually depends on taskId (directly or indirectly)
    $visited = [];
    $toCheck = [$dependsOnTaskId];
    
    while (!empty($toCheck)) {
        $current = array_pop($toCheck);
        if (in_array($current, $visited)) continue;
        $visited[] = $current;
        
        if ($current === $taskId) return true; // Circular dependency found
        
        // Get all tasks that current depends on
        $stmt = $pdo->prepare('SELECT depends_on_task_id FROM task_dependencies WHERE task_id = :task_id');
        $stmt->execute(['task_id' => $current]);
        $dependencies = $stmt->fetchAll();
        
        foreach ($dependencies as $dep) {
            $toCheck[] = $dep['depends_on_task_id'];
        }
    }
    
    return false;
}

// Helper function to get dependency details for a task
function getDependencyDetails(PDO $pdo, string $taskId): array {
    $stmt = $pdo->prepare(
        'SELECT td.*, t.title as depends_on_title, t.status as depends_on_status, t.project_id
         FROM task_dependencies td
         JOIN tasks t ON td.depends_on_task_id = t.id
         WHERE td.task_id = :task_id
         ORDER BY td.created_at DESC'
    );
    $stmt->execute(['task_id' => $taskId]);
    return $stmt->fetchAll();
}

// Helper function to get tasks that depend on this task
function getDependentTasks(PDO $pdo, string $taskId): array {
    $stmt = $pdo->prepare(
        'SELECT td.*, t.title as task_title, t.status as task_status, t.project_id
         FROM task_dependencies td
         JOIN tasks t ON td.task_id = t.id
         WHERE td.depends_on_task_id = :task_id
         ORDER BY td.created_at DESC'
    );
    $stmt->execute(['task_id' => $taskId]);
    return $stmt->fetchAll();
}

// Helper function to check if user has permission to access a task
function hasTaskPermission(PDO $pdo, string $taskId, string $userId): bool {
    $stmt = $pdo->prepare(
        'SELECT 1 FROM task_assignees WHERE task_id = :task_id AND user_id = :user_id
         UNION
         SELECT 1 FROM project_members pm
         JOIN projects p ON pm.project_id = p.id
         JOIN tasks t ON t.project_id = p.id
         WHERE t.id = :task_id AND pm.user_id = :user_id'
    );
    $stmt->execute(['task_id' => $taskId, 'user_id' => $userId]);
    return (bool)$stmt->fetch();
}

if ($method === 'GET') {
    $actorId = requireLogin();
    
    if (isset($_GET['task_id'])) {
        $taskId = $_GET['task_id'];
        
        if (!hasTaskPermission($pdo, $taskId, $actorId)) {
            respond(['error' => 'You do not have permission to view this task'], 403);
        }
        
        $dependencies = getDependencyDetails($pdo, $taskId);
        respond($dependencies);
    }
    
    if (isset($_GET['depends_on_task_id'])) {
        $taskId = $_GET['depends_on_task_id'];
        
        if (!hasTaskPermission($pdo, $taskId, $actorId)) {
            respond(['error' => 'You do not have permission to view this task'], 403);
        }
        
        $dependents = getDependentTasks($pdo, $taskId);
        respond($dependents);
    }
    
    respond(['error' => 'task_id or depends_on_task_id parameter required'], 422);
}

if ($method === 'POST') {
    $actorId = requireLogin();
    $body = input();
    
    if (empty($body['task_id']) || empty($body['depends_on_task_id'])) {
        respond(['error' => 'task_id and depends_on_task_id are required'], 422);
    }
    
    $taskId = $body['task_id'];
    $dependsOnTaskId = $body['depends_on_task_id'];
    $dependencyType = $body['dependency_type'] ?? 'blocks';
    
    // Check if user has permission to modify the task
    if (!hasTaskPermission($pdo, $taskId, $actorId)) {
        respond(['error' => 'You do not have permission to modify this task'], 403);
    }
    
    // Validate dependency type
    $validTypes = ['blocks', 'blocked_by', 'depends_on', 'related_to'];
    if (!in_array($dependencyType, $validTypes)) {
        respond(['error' => 'Invalid dependency_type. Must be one of: ' . implode(', ', $validTypes)], 422);
    }
    
    // Check that both tasks exist
    $taskCheck = $pdo->prepare('SELECT id, title, project_id FROM tasks WHERE id = :id');
    $taskCheck->execute(['id' => $taskId]);
    $task = $taskCheck->fetch();
    if (!$task) respond(['error' => 'Task not found'], 404);
    
    $dependsOnCheck = $pdo->prepare('SELECT id, title, status, project_id FROM tasks WHERE id = :id');
    $dependsOnCheck->execute(['id' => $dependsOnTaskId]);
    $dependsOnTask = $dependsOnCheck->fetch();
    if (!$dependsOnTask) respond(['error' => 'Depends on task not found'], 404);
    
    // Prevent self-dependency
    if ($taskId === $dependsOnTaskId) {
        respond(['error' => 'A task cannot depend on itself'], 422);
    }
    
    // Check for circular dependencies (except for 'related_to' type)
    if ($dependencyType !== 'related_to' && hasCircularDependency($pdo, $taskId, $dependsOnTaskId)) {
        respond(['error' => 'Circular dependency detected'], 422);
    }
    
    // Check if dependency already exists
    $existingCheck = $pdo->prepare(
        'SELECT id FROM task_dependencies WHERE task_id = :task_id AND depends_on_task_id = :depends_on_task_id'
    );
    $existingCheck->execute(['task_id' => $taskId, 'depends_on_task_id' => $dependsOnTaskId]);
    if ($existingCheck->fetch()) {
        respond(['error' => 'Dependency relationship already exists'], 409);
    }
    
    // Create the dependency
    $stmt = $pdo->prepare(
        'INSERT INTO task_dependencies (task_id, depends_on_task_id, dependency_type, created_by)
         VALUES (:task_id, :depends_on_task_id, :dependency_type, :created_by)
         RETURNING *'
    );
    $stmt->execute([
        'task_id' => $taskId,
        'depends_on_task_id' => $dependsOnTaskId,
        'dependency_type' => $dependencyType,
        'created_by' => $actorId,
    ]);
    $dependency = $stmt->fetch();

    // The list view (renderDependencies in script.js) expects the joined
    // task title/status alongside the raw dependency row — same shape as
    // getDependencyDetails() returns for GET requests. Without these the
    // newly-added row renders as "undefined" until the page is reloaded.
    $dependency['depends_on_title'] = $dependsOnTask['title'];
    $dependency['depends_on_status'] = $dependsOnTask['status'];

    // Log the activity
    $activityStmt = $pdo->prepare(
        'INSERT INTO activity_log (user_id, task_id, action_text)
         VALUES (:user_id, :task_id, :action_text)'
    );
    $activityStmt->execute([
        'user_id' => $actorId,
        'task_id' => $taskId,
        'action_text' => "added {$dependencyType} dependency on \"{$dependsOnTask['title']}\"",
    ]);
    
    // Get user info for notification
    $userStmt = $pdo->prepare('SELECT name FROM users WHERE id = :id');
    $userStmt->execute(['id' => $actorId]);
    $actorName = $userStmt->fetch()['name'] ?? 'Someone';
    
    // Notify assignees of the task about the new dependency
    $assigneeStmt = $pdo->prepare('SELECT user_id FROM task_assignees WHERE task_id = :task_id');
    $assigneeStmt->execute(['task_id' => $taskId]);
    $assignees = $assigneeStmt->fetchAll();
    
    $notifStmt = $pdo->prepare(
        'INSERT INTO notifications (user_id, type, content, related_task_id)
         VALUES (:user_id, :type, :content, :task_id)'
    );
    
    foreach ($assignees as $assignee) {
        if ($assignee['user_id'] === $actorId) continue; // Don't notify yourself
        
        $notifStmt->execute([
            'user_id' => $assignee['user_id'],
            'type' => 'dependency',
            'content' => "{$actorName} added a dependency to task \"{$task['title']}\"",
            'task_id' => $taskId,
        ]);
    }
    
    respond($dependency, 201);
}

if ($method === 'DELETE') {
    $actorId = requireLogin();
    
    if (empty($_GET['id'])) {
        respond(['error' => 'id query param is required'], 422);
    }
    
    $dependencyId = $_GET['id'];
    
    // Get dependency details for permission check and activity logging
    $getStmt = $pdo->prepare(
        'SELECT td.*, t.project_id FROM task_dependencies td
         JOIN tasks t ON td.task_id = t.id
         WHERE td.id = :id'
    );
    $getStmt->execute(['id' => $dependencyId]);
    $dependency = $getStmt->fetch();
    
    if (!$dependency) respond(['error' => 'Dependency not found'], 404);
    
    // Check if user has permission to modify the task
    if (!hasTaskPermission($pdo, $dependency['task_id'], $actorId)) {
        respond(['error' => 'You do not have permission to modify this task'], 403);
    }
    
    // Get full dependency details before deletion for activity logging
    $getDetailsStmt = $pdo->prepare(
        'SELECT td.*, t1.title as task_title, t2.title as depends_on_title
         FROM task_dependencies td
         JOIN tasks t1 ON td.task_id = t1.id
         JOIN tasks t2 ON td.depends_on_task_id = t2.id
         WHERE td.id = :id'
    );
    $getDetailsStmt->execute(['id' => $dependencyId]);
    $dependencyDetails = $getDetailsStmt->fetch();
    
    if (!$dependencyDetails) respond(['error' => 'Dependency not found'], 404);
    
    // Delete the dependency
    $delStmt = $pdo->prepare('DELETE FROM task_dependencies WHERE id = :id RETURNING id');
    $delStmt->execute(['id' => $dependencyId]);
    $deleted = $delStmt->fetch();
    
    if (!$deleted) respond(['error' => 'Dependency not found'], 404);
    
    // Log the activity
    $activityStmt = $pdo->prepare(
        'INSERT INTO activity_log (user_id, task_id, action_text)
         VALUES (:user_id, :task_id, :action_text)'
    );
    $activityStmt->execute([
        'user_id' => $actorId,
        'task_id' => $dependencyDetails['task_id'],
        'action_text' => "removed {$dependencyDetails['dependency_type']} dependency on \"{$dependencyDetails['depends_on_title']}\"",
    ]);
    
    respond(['message' => 'Dependency deleted', 'id' => $deleted['id']]);
}

respond(['error' => 'Method not allowed'], 405);