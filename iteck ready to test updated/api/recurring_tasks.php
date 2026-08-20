<?php
// api/recurring_tasks.php
// POST /recurring_tasks.php                 -> create recurring task template
// PUT  /recurring_tasks.php?id=...         -> update recurring task
// GET  /recurring_tasks.php?task_id=...    -> generate next occurrence

require __DIR__ . '/config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $actorId = requireLogin();
    $body = input();
    
    if (empty($body['task_id']) || empty($body['recurrence_pattern'])) {
        respond(['error' => 'task_id and recurrence_pattern required'], 422);
    }
    
    $taskId = $body['task_id'];
    $pattern = $body['recurrence_pattern'];
    $endDate = $body['recurrence_end_date'] ?? null;
    $maxOccurrences = $body['recurrence_occurrences_left'] ?? null;
    
    // Validate pattern
    $validPatterns = ['daily', 'weekly', 'monthly', 'custom'];
    if (!in_array($pattern, $validPatterns)) {
        respond(['error' => 'Invalid recurrence pattern'], 422);
    }
    
    // Update task to be recurring
    $stmt = $pdo->prepare(
        'UPDATE tasks SET is_recurring = true, recurrence_pattern = :pattern, 
         recurrence_end_date = :end_date, recurrence_occurrences_left = :max_occ
         WHERE id = :id RETURNING *'
    );
    $stmt->execute([
        'pattern' => $pattern,
        'end_date' => $endDate,
        'max_occ' => $maxOccurrences,
        'id' => $taskId,
    ]);
    
    $task = $stmt->fetch();
    
    // Log activity
    $activityStmt = $pdo->prepare(
        'INSERT INTO activity_log (user_id, task_id, action_text)
         VALUES (:user_id, :task_id, :action_text)'
    );
    $activityStmt->execute([
        'user_id' => $actorId,
        'task_id' => $taskId,
        'action_text' => "set task to recur {$pattern}",
    ]);
    
    respond($task);
}

if ($method === 'PUT') {
    $actorId = requireLogin();
    
    if (empty($_GET['id'])) {
        respond(['error' => 'id required'], 422);
    }
    
    $body = input();
    $taskId = $_GET['id'];
    
    $fields = [];
    $params = ['id' => $taskId];
    
    foreach (['recurrence_pattern', 'recurrence_end_date', 'recurrence_occurrences_left'] as $col) {
        if (array_key_exists($col, $body)) {
            $fields[] = "$col = :$col";
            $params[$col] = $body[$col];
        }
    }
    
    if ($fields) {
        $sql = 'UPDATE tasks SET ' . implode(', ', $fields) . ' WHERE id = :id RETURNING *';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        respond($stmt->fetch());
    }
    
    respond(['error' => 'No fields to update'], 400);
}

if ($method === 'GET') {
    $actorId = requireLogin();
    
    if (isset($_GET['task_id'])) {
        $taskId = $_GET['task_id'];
        
        // Get the recurring task
        $stmt = $pdo->prepare('SELECT * FROM tasks WHERE id = :id AND is_recurring = true');
        $stmt->execute(['id' => $taskId]);
        $task = $stmt->fetch();
        
        if (!$task) respond(['error' => 'Recurring task not found'], 404);
        
        // Check if we should generate next occurrence
        if ($task['recurrence_occurrences_left'] !== null && $task['recurrence_occurrences_left'] <= 0) {
            respond(['message' => 'Max occurrences reached']);
        }
        
        if ($task['recurrence_end_date'] && new DateTime($task['recurrence_end_date']) < new DateTime()) {
            respond(['message' => 'End date reached']);
        }
        
        // Calculate next occurrence date
        $dueDate = $task['due_date'] ? new DateTime($task['due_date']) : new DateTime();
        $nextDate = clone $dueDate;
        
        switch ($task['recurrence_pattern']) {
            case 'daily':
                $nextDate->modify('+1 day');
                break;
            case 'weekly':
                $nextDate->modify('+1 week');
                break;
            case 'monthly':
                $nextDate->modify('+1 month');
                break;
            default:
                respond(['error' => 'Custom patterns not yet implemented'], 501);
        }
        
        // Create next occurrence
        $pdo->beginTransaction();
        try {
            $newTaskStmt = $pdo->prepare(
                'INSERT INTO tasks (project_id, list_id, parent_task_id, title, description, status, priority, 
                 start_date, due_date, created_by, is_recurring, recurrence_pattern, recurrence_end_date, recurrence_occurrences_left)
                 SELECT project_id, list_id, parent_task_id, title, description, status, priority,
                 start_date, :next_due, created_by, is_recurring, recurrence_pattern, recurrence_end_date, 
                 CASE WHEN recurrence_occurrences_left IS NULL THEN NULL ELSE recurrence_occurrences_left - 1 END
                 FROM tasks WHERE id = :id
                 RETURNING *'
            );
            $newTaskStmt->execute(['next_due' => $nextDate->format('Y-m-d'), 'id' => $taskId]);
            $newTask = $newTaskStmt->fetch();
            
            // Copy assignees
            $assigneeStmt = $pdo->prepare(
                'INSERT INTO task_assignees (task_id, user_id)
                 SELECT :new_task_id, user_id FROM task_assignees WHERE task_id = :old_task_id'
            );
            $assigneeStmt->execute(['new_task_id' => $newTask['id'], 'old_task_id' => $taskId]);
            
            // Copy dependencies
            $depStmt = $pdo->prepare(
                'INSERT INTO task_dependencies (task_id, depends_on_task_id, dependency_type, created_by)
                 SELECT :new_task_id, depends_on_task_id, dependency_type, created_by 
                 FROM task_dependencies WHERE task_id = :old_task_id'
            );
            $depStmt->execute(['new_task_id' => $newTask['id'], 'old_task_id' => $taskId]);
            
            // Update original task occurrences count
            if ($task['recurrence_occurrences_left'] !== null) {
                $updateStmt = $pdo->prepare(
                    'UPDATE tasks SET recurrence_occurrences_left = recurrence_occurrences_left - 1 WHERE id = :id'
                );
                $updateStmt->execute(['id' => $taskId]);
            }
            
            $pdo->commit();
            
            // Log activity
            $activityStmt = $pdo->prepare(
                'INSERT INTO activity_log (user_id, task_id, action_text)
                 VALUES (:user_id, :task_id, :action_text)'
            );
            $activityStmt->execute([
                'user_id' => $actorId,
                'task_id' => $newTask['id'],
                'action_text' => "generated recurring task occurrence",
            ]);
            
            respond($newTask, 201);
        } catch (Throwable $e) {
            $pdo->rollBack();
            respondError('Could not generate occurrence', 500, $e);
        }
    }
    
    respond(['error' => 'task_id required'], 422);
}

respond(['error' => 'Method not allowed'], 405);