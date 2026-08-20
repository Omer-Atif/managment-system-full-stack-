<?php
// api/checkpoints.php
// GET  /checkpoints.php?project_id=... -> get project checkpoints
// POST /checkpoints.php                 -> create checkpoint
// PUT  /checkpoints.php?id=...         -> update checkpoint
// DELETE /checkpoints.php?id=...        -> delete checkpoint

require __DIR__ . '/config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $actorId = requireLogin();
    
    if (isset($_GET['project_id'])) {
        $projectId = $_GET['project_id'];
        
        $stmt = $pdo->prepare(
            'SELECT * FROM project_checkpoints WHERE project_id = :project_id ORDER BY position'
        );
        $stmt->execute(['project_id' => $projectId]);
        respond($stmt->fetchAll());
    }
    
    respond(['error' => 'project_id required'], 422);
}

if ($method === 'POST') {
    $actorId = requireLogin();
    $body = input();
    
    if (empty($body['project_id']) || empty($body['name'])) {
        respond(['error' => 'project_id and name required'], 422);
    }
    
    $stmt = $pdo->prepare(
        'INSERT INTO project_checkpoints (project_id, name, description, target_date, position)
         VALUES (:project_id, :name, :description, :target_date, :position)
         RETURNING *'
    );
    $stmt->execute([
        'project_id' => $body['project_id'],
        'name' => $body['name'],
        'description' => $body['description'] ?? null,
        'target_date' => $body['target_date'] ?? null,
        'position' => $body['position'] ?? 0,
    ]);
    
    respond($stmt->fetch(), 201);
}

if ($method === 'PUT') {
    $actorId = requireLogin();
    
    if (empty($_GET['id'])) {
        respond(['error' => 'id required'], 422);
    }
    
    $body = input();
    $fields = [];
    $params = ['id' => $_GET['id']];
    
    foreach (['name', 'description', 'target_date', 'is_completed', 'position'] as $col) {
        if (array_key_exists($col, $body)) {
            $fields[] = "$col = :$col";
            // Same PDO array-execute() gotcha as custom_fields.php: a real
            // PHP `false` gets implicitly cast to "" (PDO::PARAM_STR by
            // default) and pgsql rejects that as invalid boolean input.
            // Send the literal string instead so it survives intact.
            $params[$col] = ($col === 'is_completed') ? (!empty($body[$col]) ? 'true' : 'false') : $body[$col];
        }
    }
    
    if ($body['is_completed'] ?? false) {
        $fields[] = 'completed_at = now()';
    }
    
    if ($fields) {
        $sql = 'UPDATE project_checkpoints SET ' . implode(', ', $fields) . ' WHERE id = :id RETURNING *';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        respond($stmt->fetch());
    }
    
    respond(['error' => 'No fields to update'], 400);
}

if ($method === 'DELETE') {
    $actorId = requireLogin();
    
    if (empty($_GET['id'])) {
        respond(['error' => 'id required'], 422);
    }
    
    $stmt = $pdo->prepare('DELETE FROM project_checkpoints WHERE id = :id RETURNING id');
    $stmt->execute(['id' => $_GET['id']]);
    
    respond(['message' => 'Deleted']);
}

respond(['error' => 'Method not allowed'], 405);