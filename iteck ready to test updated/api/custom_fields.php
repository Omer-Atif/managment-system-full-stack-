<?php
// api/custom_fields.php
// GET  /custom_fields.php?project_id=... -> get custom fields for a project
// POST /custom_fields.php                 -> create custom field
// PUT  /custom_fields.php?id=...         -> update custom field
// DELETE /custom_fields.php?id=...        -> delete custom field

require __DIR__ . '/config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];

// `options` is stored as a JSON-encoded string (TEXT column) but the
// frontend always treats it as a real array (e.g. `d.options.map(...)` in
// script.js) — decode it on the way out so every response shape matches
// what POST/PUT accept on the way in.
function decodeCustomFieldRow($row){
    if ($row && array_key_exists('options', $row) && is_string($row['options'])) {
        $decoded = json_decode($row['options'], true);
        $row['options'] = (json_last_error() === JSON_ERROR_NONE) ? $decoded : null;
    }
    return $row;
}
function decodeCustomFieldRows($rows){
    return array_map('decodeCustomFieldRow', $rows);
}

if ($method === 'GET') {
    $actorId = requireLogin();
    
    if (isset($_GET['project_id'])) {
        $projectId = $_GET['project_id'];
        
        $stmt = $pdo->prepare(
            'SELECT * FROM custom_fields WHERE project_id = :project_id ORDER BY position'
        );
        $stmt->execute(['project_id' => $projectId]);
        respond(decodeCustomFieldRows($stmt->fetchAll()));
    }
    
    respond(['error' => 'project_id required'], 422);
}

if ($method === 'POST') {
    $actorId = requireLogin();
    $body = input();
    
    if (empty($body['project_id']) || empty($body['name']) || empty($body['field_type'])) {
        respond(['error' => 'project_id, name, and field_type required'], 422);
    }
    
    $stmt = $pdo->prepare(
        'INSERT INTO custom_fields (project_id, name, field_type, options, is_required, position)
         VALUES (:project_id, :name, :field_type, :options, :is_required, :position)
         RETURNING *'
    );
    $stmt->execute([
        'project_id' => $body['project_id'],
        'name' => $body['name'],
        'field_type' => $body['field_type'],
        // The frontend sends `options` as a real JS array (for dropdown
        // fields) — the column is TEXT holding a JSON array, so it has to
        // be json_encode()'d going in. Passing the PHP array straight to
        // PDO produced an "Array to string conversion" warning and stored
        // the literal string "Array".
        'options' => isset($body['options']) ? json_encode($body['options']) : null,
        // PDO's array-form execute() binds every value as PDO::PARAM_STR
        // (no type inference), so a real PHP bool `false` gets implicitly
        // cast to the empty string "" before it ever reaches pgsql — which
        // pgsql then rejects ("invalid input syntax for type boolean: ''").
        // `true` happens to survive as "1" (a valid pg boolean literal),
        // which is why this only broke when is_required was left unchecked.
        // Sending the literal strings 'true'/'false' sidesteps the implicit
        // cast entirely — pgsql accepts both directly as boolean input.
        'is_required' => !empty($body['is_required']) ? 'true' : 'false',
        'position' => $body['position'] ?? 0,
    ]);
    
    respond(decodeCustomFieldRow($stmt->fetch()), 201);
}

if ($method === 'PUT') {
    $actorId = requireLogin();
    
    if (empty($_GET['id'])) {
        respond(['error' => 'id required'], 422);
    }
    
    $body = input();
    $fields = [];
    $params = ['id' => $_GET['id']];
    
    foreach (['name', 'field_type', 'options', 'is_required', 'position'] as $col) {
        if (array_key_exists($col, $body)) {
            $fields[] = "$col = :$col";
            // Same two conversions as POST: options must go in as a JSON
            // string (frontend sends a real array), and is_required must
            // go in as the literal string 'true'/'false' — PDO's array-form
            // execute() binds everything as PDO::PARAM_STR, which silently
            // casts PHP `false` to "" and pgsql rejects that as invalid
            // boolean input (see the longer note in the POST handler above).
            if ($col === 'options') {
                $params[$col] = $body[$col] !== null ? json_encode($body[$col]) : null;
            } elseif ($col === 'is_required') {
                $params[$col] = !empty($body[$col]) ? 'true' : 'false';
            } else {
                $params[$col] = $body[$col];
            }
        }
    }
    
    if ($fields) {
        $sql = 'UPDATE custom_fields SET ' . implode(', ', $fields) . ' WHERE id = :id RETURNING *';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        respond(decodeCustomFieldRow($stmt->fetch()));
    }
    
    respond(['error' => 'No fields to update'], 400);
}

if ($method === 'DELETE') {
    $actorId = requireLogin();
    
    if (empty($_GET['id'])) {
        respond(['error' => 'id required'], 422);
    }
    
    $stmt = $pdo->prepare('DELETE FROM custom_fields WHERE id = :id RETURNING id');
    $stmt->execute(['id' => $_GET['id']]);
    
    respond(['message' => 'Deleted']);
}

respond(['error' => 'Method not allowed'], 405);