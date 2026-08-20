<?php
// api/files.php
// GET  /files.php?task_id=...       -> get files for task
// GET  /files.php?project_id=...    -> get files for project
// POST /files.php                   -> upload file
// DELETE /files.php?id=...          -> delete file

require __DIR__ . '/config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $actorId = requireLogin();
    
    if (isset($_GET['task_id'])) {
        $stmt = $pdo->prepare('SELECT * FROM attachments WHERE task_id = :task_id ORDER BY created_at DESC');
        $stmt->execute(['task_id' => $_GET['task_id']]);
        respond($stmt->fetchAll());
    }
    
    if (isset($_GET['project_id'])) {
        $stmt = $pdo->prepare('SELECT * FROM attachments WHERE project_id = :project_id ORDER BY created_at DESC');
        $stmt->execute(['project_id' => $_GET['project_id']]);
        respond($stmt->fetchAll());
    }
    
    respond(['error' => 'task_id or project_id required'], 422);
}

if ($method === 'POST') {
    $actorId = requireLogin();
    
    if (!isset($_FILES['file'])) {
        respond(['error' => 'No file uploaded'], 422);
    }
    
    $file = $_FILES['file'];
    $taskId = $_POST['task_id'] ?? null;
    $projectId = $_POST['project_id'] ?? null;
    
    if (!$taskId && !$projectId) {
        respond(['error' => 'task_id or project_id required'], 422);
    }
    
    // Validate file
    if ($file['error'] !== UPLOAD_ERR_OK) {
        respond(['error' => 'File upload error'], 400);
    }
    
    $fileSize = $file['size'];
    
    // Simple file size limit (10MB)
    if ($fileSize > 10 * 1024 * 1024) {
        respond(['error' => 'File too large (max 10MB)'], 400);
    }
    
    // Trust the file's actual bytes, not the client-supplied MIME type / extension
    // (same pattern as avatar.php / chat_upload.php).
    $allowed = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp',
        'image/gif'  => 'gif',
        'application/pdf' => 'pdf',
        'application/zip' => 'zip',
        'text/plain' => 'txt',
        'text/csv'   => 'csv',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'       => 'xlsx',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation' => 'pptx',
        'application/msword' => 'doc',
        'application/vnd.ms-excel' => 'xls',
    ];
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $fileMime = finfo_file($finfo, $file['tmp_name']);
    finfo_close($finfo);

    if (!isset($allowed[$fileMime])) {
        respond(['error' => 'That file type is not supported'], 422);
    }
    $fileType = $allowed[$fileMime];

    // Actually save the file to disk — this was previously missing, so every
    // "uploaded" file got a database row pointing at a file that was never
    // written anywhere (404 on download).
    $dir = __DIR__ . '/uploads';
    if (!is_dir($dir)) {
        mkdir($dir, 0775, true);
    }
    $storedName = bin2hex(random_bytes(10)) . '.' . $fileType;
    $destination = $dir . '/' . $storedName;

    if (!move_uploaded_file($file['tmp_name'], $destination)) {
        respond(['error' => 'Could not save the uploaded file'], 500);
    }

    $fileUrl = 'uploads/' . $storedName;
    
    $stmt = $pdo->prepare(
        'INSERT INTO attachments (task_id, project_id, file_name, file_url, file_size, file_type, file_mime, uploaded_by)
         VALUES (:task_id, :project_id, :file_name, :file_url, :file_size, :file_type, :file_mime, :uploaded_by)
         RETURNING *'
    );
    $stmt->execute([
        'task_id' => $taskId,
        'project_id' => $projectId,
        'file_name' => $file['name'],
        'file_url' => $fileUrl,
        'file_size' => $fileSize,
        'file_type' => $fileType,
        'file_mime' => $fileMime,
        'uploaded_by' => $actorId,
    ]);
    
    $attachment = $stmt->fetch();
    
    // Log activity
    $activityStmt = $pdo->prepare(
        'INSERT INTO activity_log (user_id, task_id, project_id, action_text)
         VALUES (:user_id, :task_id, :project_id, :action_text)'
    );
    $activityStmt->execute([
        'user_id' => $actorId,
        'task_id' => $taskId,
        'project_id' => $projectId,
        'action_text' => "uploaded file \"{$file['name']}\"",
    ]);
    
    respond($attachment, 201);
}

if ($method === 'DELETE') {
    $actorId = requireLogin();
    
    if (empty($_GET['id'])) {
        respond(['error' => 'id required'], 422);
    }
    
    $stmt = $pdo->prepare('DELETE FROM attachments WHERE id = :id RETURNING id');
    $stmt->execute(['id' => $_GET['id']]);
    
    respond(['message' => 'Deleted']);
}

respond(['error' => 'Method not allowed'], 405);