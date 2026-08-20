<?php
// api/time_tracking.php
// GET  /time_tracking.php?task_id=...    -> get time entries for a task
// GET  /time_tracking.php?user_id=...    -> get time entries for a user
// GET  /time_tracking.php?date=...       -> get time entries for a date
// POST /time_tracking.php                 -> start timer or create manual entry
//      { "task_id", "start_time"?, "end_time"?, "duration_minutes"?, "description"?, "date"? }
// PUT  /time_tracking.php?id=...         -> update time entry
// DELETE /time_tracking.php?id=...        -> delete time entry

require __DIR__ . '/config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $actorId = requireLogin();
    
    if (isset($_GET['task_id'])) {
        $taskId = $_GET['task_id'];
        
        // Check permission
        $permCheck = $pdo->prepare('SELECT 1 FROM task_assignees WHERE task_id = :tid AND user_id = :uid');
        $permCheck->execute(['tid' => $taskId, 'uid' => $actorId]);
        if (!$permCheck->fetch()) {
            respond(['error' => 'No permission'], 403);
        }
        
        $stmt = $pdo->prepare(
            'SELECT te.*, u.name as user_name, t.title as task_title
             FROM time_entries te
             JOIN users u ON te.user_id = u.id
             JOIN tasks t ON te.task_id = t.id
             WHERE te.task_id = :task_id
             ORDER BY te.created_at DESC'
        );
        $stmt->execute(['task_id' => $taskId]);
        respond($stmt->fetchAll());
    }
    
    if (isset($_GET['user_id'])) {
        $userId = $_GET['user_id'];
        
        $stmt = $pdo->prepare(
            'SELECT te.*, u.name as user_name, t.title as task_title
             FROM time_entries te
             JOIN users u ON te.user_id = u.id
             JOIN tasks t ON te.task_id = t.id
             WHERE te.user_id = :user_id
             ORDER BY te.created_at DESC'
        );
        $stmt->execute(['user_id' => $userId]);
        respond($stmt->fetchAll());
    }
    
    if (isset($_GET['date'])) {
        $date = $_GET['date'];
        
        $stmt = $pdo->prepare(
            'SELECT te.*, u.name as user_name, t.title as task_title
             FROM time_entries te
             JOIN users u ON te.user_id = u.id
             JOIN tasks t ON te.task_id = t.id
             WHERE te.date = :date
             ORDER BY te.created_at DESC'
        );
        $stmt->execute(['date' => $date]);
        respond($stmt->fetchAll());
    }
    
    respond(['error' => 'task_id, user_id, or date parameter required'], 422);
}

if ($method === 'POST') {
    $actorId = requireLogin();
    $body = input();
    
    if (empty($body['task_id'])) {
        respond(['error' => 'task_id is required'], 422);
    }
    
    $taskId = $body['task_id'];

    // Logging time on a task is what makes someone an assignee of it, not
    // the other way around — requiring the assignment to already exist just
    // blocked anyone (including the task's own creator) from ever starting
    // their first timer on it. So: check the task exists, then auto-assign
    // the actor if they aren't already on it, instead of rejecting them.
    $taskCheck = $pdo->prepare('SELECT id FROM tasks WHERE id = :tid');
    $taskCheck->execute(['tid' => $taskId]);
    if (!$taskCheck->fetch()) {
        respond(['error' => 'Task not found'], 404);
    }

    $permCheck = $pdo->prepare('SELECT 1 FROM task_assignees WHERE task_id = :tid AND user_id = :uid');
    $permCheck->execute(['tid' => $taskId, 'uid' => $actorId]);
    if (!$permCheck->fetch()) {
        $assignStmt = $pdo->prepare(
            'INSERT INTO task_assignees (task_id, user_id) VALUES (:tid, :uid) ON CONFLICT DO NOTHING'
        );
        $assignStmt->execute(['tid' => $taskId, 'uid' => $actorId]);
    }

    // Check for overlapping running timers
    $overlapCheck = $pdo->prepare(
        'SELECT id FROM time_entries WHERE user_id = :uid AND end_time IS NULL'
    );
    $overlapCheck->execute(['uid' => $actorId]);
    if ($overlapCheck->fetch() && empty($body['end_time'])) {
        respond(['error' => 'You already have a running timer'], 409);
    }
    
    $startTime = $body['start_time'] ?? null;
    $endTime = $body['end_time'] ?? null;
    $duration = $body['duration_minutes'] ?? null;
    $description = $body['description'] ?? null;
    $date = $body['date'] ?? date('Y-m-d');
    
    // If no end time provided, this is a timer start
    if (!$endTime && !$duration) {
        $startTime = $startTime ?: date('Y-m-d H:i:s');
    }
    
    // Calculate duration if both start and end provided
    if ($startTime && $endTime && !$duration) {
        $start = new DateTime($startTime);
        $end = new DateTime($endTime);
        $duration = ($end->getTimestamp() - $start->getTimestamp()) / 60;
    }
    
    $stmt = $pdo->prepare(
        'INSERT INTO time_entries (task_id, user_id, start_time, end_time, duration_minutes, description, date)
         VALUES (:task_id, :user_id, :start_time, :end_time, :duration, :description, :date)
         RETURNING *'
    );
    $stmt->execute([
        'task_id' => $taskId,
        'user_id' => $actorId,
        'start_time' => $startTime,
        'end_time' => $endTime,
        'duration' => $duration,
        'description' => $description,
        'date' => $date,
    ]);
    
    $entry = $stmt->fetch();
    
    // Log activity
    $activityStmt = $pdo->prepare(
        'INSERT INTO activity_log (user_id, task_id, action_text)
         VALUES (:user_id, :task_id, :action_text)'
    );
    $activityStmt->execute([
        'user_id' => $actorId,
        'task_id' => $taskId,
        'action_text' => $endTime ? 'logged time' : 'started timer',
    ]);
    
    respond($entry, 201);
}

if ($method === 'PUT') {
    $actorId = requireLogin();
    
    if (empty($_GET['id'])) {
        respond(['error' => 'id required'], 422);
    }
    
    $entryId = $_GET['id'];
    $body = input();
    
    // Get existing entry and check permission
    $getStmt = $pdo->prepare('SELECT * FROM time_entries WHERE id = :id');
    $getStmt->execute(['id' => $entryId]);
    $entry = $getStmt->fetch();
    
    if (!$entry) respond(['error' => 'Not found'], 404);
    if ($entry['user_id'] !== $actorId) respond(['error' => 'No permission'], 403);
    
    $fields = [];
    $params = ['id' => $entryId];
    
    foreach (['end_time', 'duration_minutes', 'description'] as $col) {
        if (array_key_exists($col, $body)) {
            $fields[] = "$col = :$col";
            $params[$col] = $body[$col];
        }
    }
    
    if ($fields) {
        $sql = 'UPDATE time_entries SET ' . implode(', ', $fields) . ' WHERE id = :id RETURNING *';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $entry = $stmt->fetch();
    }
    
    respond($entry);
}

if ($method === 'DELETE') {
    $actorId = requireLogin();
    
    if (empty($_GET['id'])) {
        respond(['error' => 'id required'], 422);
    }
    
    $entryId = $_GET['id'];
    
    // Get existing entry and check permission
    $getStmt = $pdo->prepare('SELECT * FROM time_entries WHERE id = :id');
    $getStmt->execute(['id' => $entryId]);
    $entry = $getStmt->fetch();
    
    if (!$entry) respond(['error' => 'Not found'], 404);
    if ($entry['user_id'] !== $actorId) respond(['error' => 'No permission'], 403);
    
    $delStmt = $pdo->prepare('DELETE FROM time_entries WHERE id = :id RETURNING id');
    $delStmt->execute(['id' => $entryId]);
    
    respond(['message' => 'Deleted']);
}

respond(['error' => 'Method not allowed'], 405);