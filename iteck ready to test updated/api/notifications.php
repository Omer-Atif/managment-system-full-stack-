<?php
// api/notifications.php
// GET    /notifications.php             -> list the logged-in user's notifications (newest first)
// PUT    /notifications.php?id=...      -> mark one notification as read
// PUT    /notifications.php?read_all=1  -> mark ALL of the logged-in user's notifications as read
// DELETE /notifications.php?id=...      -> delete one notification
//
// You must be logged in (see login.php) to use this endpoint — notifications
// are always scoped to whoever's session cookie is sent with the request.

require __DIR__ . '/config.php';

session_start();

if (empty($_SESSION['user_id'])) {
    respond(['error' => 'Not logged in'], 401);
}
$userId = $_SESSION['user_id'];

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = $pdo->prepare(
        'SELECT id, type, content, is_read, related_task_id, related_project_id, created_at
         FROM notifications
         WHERE user_id = :uid
         ORDER BY created_at DESC
         LIMIT 100'
    );
    $stmt->execute(['uid' => $userId]);
    respond($stmt->fetchAll());
}

if ($method === 'PUT') {
    if (isset($_GET['read_all'])) {
        $stmt = $pdo->prepare('UPDATE notifications SET is_read = true WHERE user_id = :uid');
        $stmt->execute(['uid' => $userId]);
        respond(['message' => 'All notifications marked as read']);
    }

    if (empty($_GET['id'])) {
        respond(['error' => 'id query param is required'], 422);
    }

    $stmt = $pdo->prepare(
        'UPDATE notifications SET is_read = true
         WHERE id = :id AND user_id = :uid
         RETURNING id'
    );
    $stmt->execute(['id' => $_GET['id'], 'uid' => $userId]);
    $row = $stmt->fetch();
    if (!$row) respond(['error' => 'Not found'], 404);
    respond(['message' => 'Marked as read', 'id' => $row['id']]);
}

if ($method === 'DELETE') {
    if (empty($_GET['id'])) {
        respond(['error' => 'id query param is required'], 422);
    }
    $stmt = $pdo->prepare(
        'DELETE FROM notifications WHERE id = :id AND user_id = :uid RETURNING id'
    );
    $stmt->execute(['id' => $_GET['id'], 'uid' => $userId]);
    $row = $stmt->fetch();
    if (!$row) respond(['error' => 'Not found'], 404);
    respond(['message' => 'Deleted', 'id' => $row['id']]);
}

respond(['error' => 'Method not allowed'], 405);
