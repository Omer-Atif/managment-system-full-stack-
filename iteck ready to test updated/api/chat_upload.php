<?php
// api/chat_upload.php
// POST /chat_upload.php  (multipart/form-data, field name "file")
// Uploads ONE file/image for a chat message and returns:
//   { "file_url", "file_name", "file_type", "file_size", "kind": "image"|"file" }
// The frontend calls this once per attached file, then sends the returned
// objects along with the message text to messages.php.
//
// You must be logged in (see login.php).

require __DIR__ . '/config.php';
session_start();
requireLogin();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['error' => 'Method not allowed'], 405);
}

if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    respond(['error' => 'No file uploaded (or the upload failed)'], 422);
}

$file = $_FILES['file'];

$maxBytes = 15 * 1024 * 1024; // 15MB
if ($file['size'] > $maxBytes) {
    respond(['error' => 'File must be 15MB or smaller'], 422);
}

// Trust the file's actual bytes, not the client-supplied MIME type / extension.
$allowed = [
    'image/jpeg'      => 'jpg',
    'image/png'       => 'png',
    'image/webp'      => 'webp',
    'image/gif'       => 'gif',
    'application/pdf' => 'pdf',
    'application/zip' => 'zip',
    'text/plain'      => 'txt',
    'text/csv'        => 'csv',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'       => 'xlsx',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation' => 'pptx',
    'application/msword' => 'doc',
    'application/vnd.ms-excel' => 'xls',
];
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

if (!isset($allowed[$mime])) {
    respond(['error' => 'That file type is not supported'], 422);
}

$dir = __DIR__ . '/chat-uploads';
if (!is_dir($dir)) {
    mkdir($dir, 0775, true);
}

$safeExt = $allowed[$mime];
$storedName = bin2hex(random_bytes(10)) . '.' . $safeExt;
$destination = $dir . '/' . $storedName;

if (!move_uploaded_file($file['tmp_name'], $destination)) {
    respond(['error' => 'Could not save the uploaded file'], 500);
}

$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$fileUrl = $scheme . '://' . $_SERVER['HTTP_HOST'] . '/chat-uploads/' . $storedName;

respond([
    'file_url'  => $fileUrl,
    'file_name' => $file['name'],
    'file_type' => $mime,
    'file_size' => $file['size'],
    'kind'      => (strpos($mime, 'image/') === 0) ? 'image' : 'file',
]);
