<?php
// api/custom_field_values.php
// GET  /custom_field_values.php?task_id=... -> get custom field values for a task
// POST /custom_field_values.php                 -> set custom field value
// PUT  /custom_field_values.php?id=...         -> update custom field value
// DELETE /custom_field_values.php?id=...        -> delete custom field value

require __DIR__ . '/config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];

// Mirrors decodeCustomFieldRow() in custom_fields.php: the joined cf.options
// column is a JSON-encoded string in the DB but callers expect a real array.
function decodeOptionsField($row){
    if ($row && array_key_exists('options', $row) && is_string($row['options'])) {
        $decoded = json_decode($row['options'], true);
        $row['options'] = (json_last_error() === JSON_ERROR_NONE) ? $decoded : null;
    }
    return $row;
}

if ($method === 'GET') {
    $actorId = requireLogin();
    
    if (isset($_GET['task_id'])) {
        $taskId = $_GET['task_id'];
        
        $stmt = $pdo->prepare(
            'SELECT cfv.*, cf.name, cf.field_type, cf.options
             FROM custom_field_values cfv
             JOIN custom_fields cf ON cfv.custom_field_id = cf.id
             WHERE cfv.task_id = :task_id'
        );
        $stmt->execute(['task_id' => $taskId]);
        respond(array_map('decodeOptionsField', $stmt->fetchAll()));
    }
    
    respond(['error' => 'task_id required'], 422);
}

if ($method === 'POST') {
    $actorId = requireLogin();
    $body = input();
    
    if (empty($body['custom_field_id']) || empty($body['task_id'])) {
        respond(['error' => 'custom_field_id and task_id required'], 422);
    }
    
    $stmt = $pdo->prepare(
        'INSERT INTO custom_field_values (custom_field_id, task_id, value)
         VALUES (:custom_field_id, :task_id, :value)
         ON CONFLICT (custom_field_id, task_id) 
         DO UPDATE SET value = EXCLUDED.value
         RETURNING *'
    );
    $stmt->execute([
        'custom_field_id' => $body['custom_field_id'],
        'task_id' => $body['task_id'],
        'value' => $body['value'] ?? null,
    ]);
    
    respond($stmt->fetch(), 201);
}

if ($method === 'PUT') {
    $actorId = requireLogin();
    
    if (empty($_GET['id'])) {
        respond(['error' => 'id required'], 422);
    }
    
    $body = input();
    
    $stmt = $pdo->prepare(
        'UPDATE custom_field_values SET value = :value WHERE id = :id RETURNING *'
    );
    $stmt->execute([
        'value' => $body['value'] ?? null,
        'id' => $_GET['id'],
    ]);
    
    respond($stmt->fetch());
}

if ($method === 'DELETE') {
    $actorId = requireLogin();
    
    if (empty($_GET['id'])) {
        respond(['error' => 'id required'], 422);
    }
    
    $stmt = $pdo->prepare('DELETE FROM custom_field_values WHERE id = :id RETURNING id');
    $stmt->execute(['id' => $_GET['id']]);
    
    respond(['message' => 'Deleted']);
}

respond(['error' => 'Method not allowed'], 405);