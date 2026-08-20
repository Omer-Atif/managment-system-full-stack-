<?php
// api/activity.php
// GET  /activity.php                 -> list recent activity across the whole workspace (newest first)
// GET  /activity.php?project_id=...  -> list activity for one project only
// POST /activity.php                 -> log a new activity entry for the logged-in user
//      { "action_text", "project_id"?, "task_id"? }
//
// You must be logged in (see login.php) to use this endpoint. Entries persist
// in the activity_log table, so — unlike the old client-only version — they
// survive page reloads and logouts, and are visible to every teammate.

require __DIR__ . '/config.php';
session_start();

if (empty($_SESSION['user_id'])) {
    respond(['error' => 'Not logged in'], 401);
}
$userId = $_SESSION['user_id'];

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    if (!empty($_GET['project_id'])) {
        $stmt = $pdo->prepare(
            'SELECT id, user_id, project_id, task_id, action_text, created_at
             FROM activity_log
             WHERE project_id = :pid
             ORDER BY created_at DESC
             LIMIT 100'
        );
        $stmt->execute(['pid' => $_GET['project_id']]);
    } else {
        $stmt = $pdo->query(
            'SELECT id, user_id, project_id, task_id, action_text, created_at
             FROM activity_log
             ORDER BY created_at DESC
             LIMIT 100'
        );
    }
    respond($stmt->fetchAll());
}

if ($method === 'POST') {
    $body = input();

    if (empty($body['action_text'])) {
        respond(['error' => 'action_text is required'], 422);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO activity_log (user_id, project_id, task_id, action_text)
         VALUES (:user_id, :project_id, :task_id, :action_text)
         RETURNING id, user_id, project_id, task_id, action_text, created_at'
    );
    $stmt->execute([
        'user_id'     => $userId,
        'project_id'  => $body['project_id'] ?? null,
        'task_id'     => $body['task_id'] ?? null,
        'action_text' => $body['action_text'],
    ]);
    respond($stmt->fetch(), 201);
}

respond(['error' => 'Method not allowed'], 405);