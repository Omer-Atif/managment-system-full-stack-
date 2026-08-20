<?php
// api/custom_fields.php
// Custom fields let a project define its own extra fields on tasks
// (text / number / date / dropdown / checkbox) without touching the schema.
//
// GET    /custom_fields.php?project_id=...  -> list field DEFS visible to a project
//        (project-specific defs + global ones where project_id IS NULL)
// GET    /custom_fields.php?task_id=...     -> list field DEFS for that task's
//        project, each with its current `value` for this task (or null)
// POST   /custom_fields.php                 -> [Login required] create a field def
//        { "name", "field_type": "text|number|date|dropdown|checkbox",
//          "options"?: ["A","B"] (dropdown only), "project_id"? (omit for global) }
// PUT    /custom_fields.php?task_id=...      -> [Login required] set/replace values
//        { "values": { "<field_id>": "<value>", ... } }
// DELETE /custom_fields.php?id=...           -> [Login required] delete a field def
//        (cascades: also removes its values from every task)

require __DIR__ . '/config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];

// Fetches all field defs visible to a project (its own + global ones),
// ordered so global fields come first, then by position.
function getDefsForProject(PDO $pdo, ?string $projectId): array {
    $stmt = $pdo->prepare(
        'SELECT * FROM custom_field_defs
         WHERE project_id IS NULL OR project_id = :pid
         ORDER BY (project_id IS NULL) DESC, position, created_at'
    );
    $stmt->execute(['pid' => $projectId]);
    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        $row['options'] = $row['options'] ? json_decode($row['options'], true) : null;
    }
    return $rows;
}

if ($method === 'GET') {
    if (isset($_GET['task_id'])) {
        $stmt = $pdo->prepare('SELECT project_id FROM tasks WHERE id = :id');
        $stmt->execute(['id' => $_GET['task_id']]);
        $task = $stmt->fetch();
        if (!$task) respond(['error' => 'Task not found'], 404);

        $defs = getDefsForProject($pdo, $task['project_id']);

        $valStmt = $pdo->prepare('SELECT field_id, value FROM task_custom_field_values WHERE task_id = :task_id');
        $valStmt->execute(['task_id' => $_GET['task_id']]);
        $values = [];
        foreach ($valStmt->fetchAll() as $v) {
            $values[$v['field_id']] = $v['value'];
        }

        foreach ($defs as &$def) {
            $def['value'] = $values[$def['id']] ?? null;
        }
        respond($defs);
    }

    // project_id may be omitted to just fetch the global defs
    respond(getDefsForProject($pdo, $_GET['project_id'] ?? null));
}

if ($method === 'POST') {
    $actorId = requireLogin();
    $body = input();

    if (empty($body['name'])) {
        respond(['error' => 'name is required'], 422);
    }
    $type = $body['field_type'] ?? 'text';
    if (!in_array($type, ['text','number','date','dropdown','checkbox'], true)) {
        respond(['error' => 'invalid field_type'], 422);
    }
    $options = null;
    if ($type === 'dropdown') {
        $opts = $body['options'] ?? [];
        if (!is_array($opts) || count($opts) < 1) {
            respond(['error' => 'dropdown fields need an options array'], 422);
        }
        $options = json_encode(array_values($opts));
    }

    $stmt = $pdo->prepare(
        'INSERT INTO custom_field_defs (project_id, name, field_type, options, created_by)
         VALUES (:project_id, :name, :field_type, :options, :created_by)
         RETURNING *'
    );
    $stmt->execute([
        'project_id'  => $body['project_id'] ?? null,
        'name'        => $body['name'],
        'field_type'  => $type,
        'options'     => $options,
        'created_by'  => $actorId,
    ]);
    $def = $stmt->fetch();
    $def['options'] = $def['options'] ? json_decode($def['options'], true) : null;
    respond($def, 201);
}

if ($method === 'PUT') {
    requireLogin();
    if (empty($_GET['task_id'])) {
        respond(['error' => 'task_id query param is required'], 422);
    }
    $taskId = $_GET['task_id'];
    $body = input();
    $values = $body['values'] ?? [];
    if (!is_array($values)) {
        respond(['error' => 'values must be an object'], 422);
    }

    $upsert = $pdo->prepare(
        'INSERT INTO task_custom_field_values (task_id, field_id, value)
         VALUES (:task_id, :field_id, :value)
         ON CONFLICT (task_id, field_id) DO UPDATE SET value = EXCLUDED.value'
    );
    foreach ($values as $fieldId => $value) {
        $upsert->execute([
            'task_id'  => $taskId,
            'field_id' => $fieldId,
            'value'    => ($value === '' || $value === null) ? null : $value,
        ]);
    }
    respond(['message' => 'Saved']);
}

if ($method === 'DELETE') {
    requireLogin();
    if (empty($_GET['id'])) {
        respond(['error' => 'id query param is required'], 422);
    }
    $stmt = $pdo->prepare('DELETE FROM custom_field_defs WHERE id = :id RETURNING id');
    $stmt->execute(['id' => $_GET['id']]);
    $deleted = $stmt->fetch();
    if (!$deleted) respond(['error' => 'Not found'], 404);
    respond(['message' => 'Deleted', 'id' => $deleted['id']]);
}

respond(['error' => 'Method not allowed'], 405);
