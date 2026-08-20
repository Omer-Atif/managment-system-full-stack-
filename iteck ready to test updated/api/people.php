<?php
// api/people.php
// GET    /people.php                 -> list all users (includes is_active)
// GET    /people.php?id=...          -> get one user
// POST   /people.php                 -> [Admin only] create a user
//        { "name", "username", "password", "role"?, "department"? }
// PUT    /people.php                 -> update the LOGGED-IN user's own profile
//        { "name"?, "department"?, "avatar_url"? }  (any subset — NOT role/is_active, see below)
// PUT    /people.php?id=...          -> [Admin only] update another user
//        { "name"?, "role"?, "department"?, "is_active"? }  (any subset)
// DELETE /people.php?id=...          -> [Admin only] permanently delete a user
//
// Deactivating a user (is_active = false) is NOT the same as deleting them:
// their row, projects, tasks, comments, messages, and activity history all
// stay exactly as they are — login.php just refuses to log them in while
// is_active is false. Flip it back to true and they log back in normally.
//
// Role/is_active changes can ONLY happen through the ?id=... admin path,
// which re-checks the caller's own role in the database first. The
// self-service path (no ?id=) deliberately does not accept "role" or
// "is_active" — otherwise any logged-in user could PUT {"role":"Admin"} on
// their own account and grant themselves admin access.

require __DIR__ . '/config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];

// Returns the caller's role from the DB (never trust a role stored in the
// session/cookie — always re-check against the users table).
function requireAdmin(PDO $pdo): string {
    if (empty($_SESSION['user_id'])) {
        respond(['error' => 'Not logged in'], 401);
    }
    $stmt = $pdo->prepare('SELECT role FROM users WHERE id = :id');
    $stmt->execute(['id' => $_SESSION['user_id']]);
    $row = $stmt->fetch();
    if (!$row || $row['role'] !== 'Admin') {
        respond(['error' => 'Admin access required'], 403);
    }
    return $_SESSION['user_id'];
}

if ($method === 'GET') {
    requireLogin();
    if (isset($_GET['id'])) {
        $stmt = $pdo->prepare(
            'SELECT id, name, username, role, department, avatar_url, is_active, created_at
             FROM users WHERE id = :id'
        );
        $stmt->execute(['id' => $_GET['id']]);
        $row = $stmt->fetch();
        respond($row ?: ['error' => 'Not found'], $row ? 200 : 404);
    }

    $rows = $pdo->query(
        'SELECT id, name, username, role, department, avatar_url, is_active, created_at
         FROM users ORDER BY created_at'
    )->fetchAll();
    respond($rows);
}

if ($method === 'POST') {
    requireAdmin($pdo); // there's no public signup form — only an admin creates accounts
    $body = input();

    if (empty($body['name']) || empty($body['username']) || empty($body['password'])) {
        respond(['error' => 'name, username and password are required'], 422);
    }
    if (strlen($body['password']) < 6) {
        respond(['error' => 'Password must be at least 6 characters'], 422);
    }

    try {
        $stmt = $pdo->prepare(
            'INSERT INTO users (name, username, password_hash, role, department)
             VALUES (:name, :username, :password_hash, :role, :department)
             RETURNING id, name, username, role, department, avatar_url, is_active, created_at'
        );
        $stmt->execute([
            'name'          => $body['name'],
            'username'      => $body['username'],
            'password_hash' => password_hash($body['password'], PASSWORD_DEFAULT),
            'role'          => $body['role'] ?? 'Member',
            'department'    => $body['department'] ?? null,
        ]);
        respond($stmt->fetch(), 201);
    } catch (PDOException $e) {
        // e.g. duplicate username violates the UNIQUE constraint
        respondError('Could not create user', 409, $e);
    }
}

if ($method === 'PUT') {
    $body = input();

    // ---- Admin path: managing SOMEONE ELSE'S account ----
    if (isset($_GET['id'])) {
        $adminId = requireAdmin($pdo);
        $targetId = $_GET['id'];

        $fields = [];
        $params = ['id' => $targetId];
        foreach (['name', 'role', 'department'] as $col) {
            if (array_key_exists($col, $body)) {
                $fields[] = "$col = :$col";
                $params[$col] = $body[$col];
            }
        }
        if (array_key_exists('is_active', $body)) {
            $fields[] = 'is_active = :is_active';
            // Postgres accepts the text 'true'/'false' as a boolean literal, so this
            // stays in the same $params array as everything else — no bindValue()
            // needed. Mixing bindValue() with execute($array) on one statement is
            // what caused the "supplies N parameters, but requires N+1" crash.
            $params['is_active'] = $body['is_active'] ? 'true' : 'false';
        }
        if (!$fields) {
            respond(['error' => 'No fields to update'], 422);
        }
        if ($targetId === $adminId && array_key_exists('role', $body) && $body['role'] !== 'Admin') {
            respond(['error' => "You can't remove your own Admin role."], 422);
        }
        if ($targetId === $adminId && array_key_exists('is_active', $body) && !$body['is_active']) {
            respond(['error' => "You can't deactivate your own account."], 422);
        }

        $sql = 'UPDATE users SET ' . implode(', ', $fields) . '
                WHERE id = :id
                RETURNING id, name, username, role, department, avatar_url, is_active, created_at';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $row = $stmt->fetch();
        if (!$row) respond(['error' => 'Not found'], 404);
        respond($row);
    }

    // ---- Self-service path: the logged-in user editing their OWN profile ----
    if (empty($_SESSION['user_id'])) {
        respond(['error' => 'Not logged in'], 401);
    }
    $userId = $_SESSION['user_id'];

    // Deliberately no "role" here — see the note at the top of this file.
    $fields = [];
    $params = ['id' => $userId];
    foreach (['name', 'department', 'avatar_url'] as $col) {
        if (array_key_exists($col, $body)) {
            $fields[] = "$col = :$col";
            $params[$col] = $body[$col];
        }
    }

    if (!$fields) {
        respond(['error' => 'No fields to update'], 422);
    }

    $sql = 'UPDATE users SET ' . implode(', ', $fields) . '
            WHERE id = :id
            RETURNING id, name, username, role, department, avatar_url, created_at';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $row = $stmt->fetch();
    if (!$row) respond(['error' => 'Not found'], 404);
    respond($row);
}

if ($method === 'DELETE') {
    if (empty($_GET['id'])) {
        respond(['error' => 'id query param is required'], 422);
    }
    $adminId = requireAdmin($pdo);
    if ($_GET['id'] === $adminId) {
        respond(['error' => "You can't delete your own account."], 422);
    }
    $stmt = $pdo->prepare('DELETE FROM users WHERE id = :id RETURNING id');
    $stmt->execute(['id' => $_GET['id']]);
    $row = $stmt->fetch();
    if (!$row) respond(['error' => 'Not found'], 404);
    respond(['message' => 'Deleted', 'id' => $row['id']]);
}

respond(['error' => 'Method not allowed'], 405);