<?php
// api/search.php
// GET  /search.php?q=... -> global search across projects, tasks, users, etc.

require __DIR__ . '/config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $actorId = requireLogin();
    
    if (empty($_GET['q'])) {
        respond(['error' => 'Search query required'], 422);
    }
    
    $query = '%' . $_GET['q'] . '%';
    $results = [];
    
    // Search projects
    $projectStmt = $pdo->prepare(
        'SELECT id, name as title, \'project\' as type, description 
         FROM projects 
         WHERE name ILIKE :query OR description ILIKE :query
         LIMIT 10'
    );
    $projectStmt->execute(['query' => $query]);
    $results = array_merge($results, $projectStmt->fetchAll());
    
    // Search tasks
    $taskStmt = $pdo->prepare(
        'SELECT t.id, t.title, \'task\' as type, t.status, t.priority, p.name as project_name
         FROM tasks t
         LEFT JOIN projects p ON t.project_id = p.id
         WHERE t.title ILIKE :query OR t.description ILIKE :query
         LIMIT 10'
    );
    $taskStmt->execute(['query' => $query]);
    $results = array_merge($results, $taskStmt->fetchAll());
    
    // Search users
    $userStmt = $pdo->prepare(
        'SELECT id, name as title, \'user\' as type, department 
         FROM users 
         WHERE name ILIKE :query OR username ILIKE :query
         LIMIT 10'
    );
    $userStmt->execute(['query' => $query]);
    $results = array_merge($results, $userStmt->fetchAll());
    
    // Search comments
    $commentStmt = $pdo->prepare(
        'SELECT c.id, c.content as title, \'comment\' as type, t.title as task_title
         FROM comments c
         JOIN tasks t ON c.task_id = t.id
         WHERE c.content ILIKE :query
         LIMIT 10'
    );
    $commentStmt->execute(['query' => $query]);
    $results = array_merge($results, $commentStmt->fetchAll());
    
    respond($results);
}

respond(['error' => 'Method not allowed'], 405);