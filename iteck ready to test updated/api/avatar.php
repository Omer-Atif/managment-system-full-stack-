<?php
// api/avatar.php
// POST /avatar.php  (multipart/form-data, field name "avatar")
// Uploads or replaces the logged-in user's profile photo and returns
// { "avatar_url": "http://..." } which the frontend stores on the user row.
//
// You must be logged in (see login.php) — the photo always replaces
// whoever's session cookie is sent with the request.

require __DIR__ . '/config.php';
session_start();

if (empty($_SESSION['user_id'])) {
    respond(['error' => 'Not logged in'], 401);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['error' => 'Method not allowed'], 405);
}

if (empty($_FILES['avatar']) || $_FILES['avatar']['error'] !== UPLOAD_ERR_OK) {
    respond(['error' => 'No file uploaded (or the upload failed)'], 422);
}

$file = $_FILES['avatar'];

$maxBytes = 2 * 1024 * 1024; // 2MB
if ($file['size'] > $maxBytes) {
    respond(['error' => 'Image must be 2MB or smaller'], 422);
}

// Trust the file's actual bytes, not the client-supplied MIME type / extension.
$allowed = [
    'image/jpeg' => 'jpg',
    'image/png'  => 'png',
    'image/webp' => 'webp',
    'image/gif'  => 'gif',
];
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

if (!isset($allowed[$mime])) {
    respond(['error' => 'Only JPG, PNG, WEBP or GIF images are allowed'], 422);
}

// Served as a static file, so it needs to live where the web server can hand
// it back out directly — a sibling "avatars" folder next to the other
// api/*.php files (php -S and Apache/Nginx both serve static files from here
// automatically; nothing extra to configure).
$dir = __DIR__ . '/avatars';
if (!is_dir($dir)) {
    mkdir($dir, 0775, true);
}

$userId = $_SESSION['user_id'];
$filename = $userId . '_' . bin2hex(random_bytes(6)) . '.' . $allowed[$mime];
$destination = $dir . '/' . $filename;

if (!move_uploaded_file($file['tmp_name'], $destination)) {
    respond(['error' => 'Could not save the uploaded file'], 500);
}

// Clean up this user's previous photo(s) so old uploads don't pile up on disk.
foreach (glob($dir . '/' . $userId . '_*') as $old) {
    if ($old !== $destination) {
        @unlink($old);
    }
}

$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$avatarUrl = $scheme . '://' . $_SERVER['HTTP_HOST'] . '/avatars/' . $filename;

$stmt = $pdo->prepare('UPDATE users SET avatar_url = :avatar_url WHERE id = :id');
$stmt->execute(['avatar_url' => $avatarUrl, 'id' => $userId]);

respond(['avatar_url' => $avatarUrl]);