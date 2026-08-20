<?php
// api/login.php
// POST   /login.php   -> log in a user  { "username", "password" }
// GET    /login.php   -> check if currently logged in (returns current session user)
// PUT    /login.php   -> change the logged-in user's password  { "current_password", "new_password" }
// DELETE /login.php   -> log out (clears session)

require __DIR__ . '/config.php';

session_start();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $body = input();

    if (empty($body['username']) || empty($body['password'])) {
        respond(['error' => 'username and password are required'], 422);
    }

    $stmt = $pdo->prepare(
        'SELECT id, name, username, password_hash, role, department, avatar_url, is_active
         FROM users WHERE username = :username'
    );
    $stmt->execute(['username' => $body['username']]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($body['password'], $user['password_hash'])) {
        respond(['error' => 'Invalid username or password'], 401);
    }

    if (!$user['is_active']) {
        respond(['error' => 'Your access has been blocked by the admin. Please contact your administrator.'], 403);
    }

    unset($user['password_hash']);

    $_SESSION['user_id'] = $user['id'];

    respond(['message' => 'Login successful', 'user' => $user], 200);
}

if ($method === 'GET') {
    if (empty($_SESSION['user_id'])) {
        respond(['error' => 'Not logged in'], 401);
    }

    $stmt = $pdo->prepare(
        'SELECT id, name, username, role, department, avatar_url, is_active
         FROM users WHERE id = :id'
    );
    $stmt->execute(['id' => $_SESSION['user_id']]);
    $user = $stmt->fetch();

    // Covers both "user was deleted" and "an admin deactivated this account
    // while it still had an open session" — either way, kick them out.
    if (!$user || !$user['is_active']) {
        session_destroy();
        respond(['error' => 'Not logged in'], 401);
    }

    respond(['user' => $user], 200);
}

if ($method === 'DELETE') {
    session_destroy();
    respond(['message' => 'Logged out'], 200);
}

if ($method === 'PUT') {
    if (empty($_SESSION['user_id'])) {
        respond(['error' => 'Not logged in'], 401);
    }

    $body = input();
    if (empty($body['current_password']) || empty($body['new_password'])) {
        respond(['error' => 'current_password and new_password are required'], 422);
    }
    if (strlen($body['new_password']) < 6) {
        respond(['error' => 'New password must be at least 6 characters'], 422);
    }

    $stmt = $pdo->prepare('SELECT password_hash FROM users WHERE id = :id');
    $stmt->execute(['id' => $_SESSION['user_id']]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($body['current_password'], $user['password_hash'])) {
        respond(['error' => 'Current password is incorrect'], 401);
    }

    $upd = $pdo->prepare('UPDATE users SET password_hash = :hash WHERE id = :id');
    $upd->execute([
        'hash' => password_hash($body['new_password'], PASSWORD_DEFAULT),
        'id'   => $_SESSION['user_id'],
    ]);

    respond(['message' => 'Password updated']);
}

respond(['error' => 'Method not allowed'], 405);