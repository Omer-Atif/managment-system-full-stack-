<?php
// api/messages.php
// GET    /messages.php?project_id=...                -> full message history for that PROJECT's
//                                                         overall discussion channel (creates it
//                                                         if it doesn't exist yet), newest 200 msgs
// GET    /messages.php?task_id=...                    -> full message history for that TASK's own
//                                                         channel (creates it if it doesn't exist
//                                                         yet). This is always a separate channel
//                                                         from its project's channel, even when the
//                                                         task belongs to a project. Tasks with no
//                                                         project (solo tasks) get one too.
// GET    /messages.php?(project_id|task_id)=...&since=<ISO ts>
//                                                      -> only messages created after that
//                                                         timestamp (used for polling/"live" updates)
// POST   /messages.php                                -> send a message. Pass EXACTLY ONE of
//        { "project_id" | "task_id", "content"?, "message_type"?: "text"|"sticker"|"gif",
//          "reply_to_id"?: "uuid of another message in the same channel",
//          "attachments"?: [{ "kind":"file"|"image"|"gif", "file_name"?, "file_url",
//                              "file_type"?, "file_size"? }, ... up to 5 ] }
//        user_id is always the logged-in user — never trust a client-supplied one.
// DELETE /messages.php?id=...                         -> delete your own message (or, if you're
//                                                         an Admin, anyone's)
//
// This is what actually persists chat to the database (the "channels" and
// "messages" tables already existed in schema.sql but had no endpoint — this
// file is what makes the Discussion tab a real, shared, reloadable chat
// instead of an in-browser-memory-only mock).
//
// Project chat vs task chat are kept as two completely separate channels
// (see schema.sql: channels.project_id XOR channels.task_id). A task that
// belongs to a project still gets its own private task channel — it is never
// merged into that project's general channel. A task with no project gets a
// task channel too, same as any other task.

require __DIR__ . '/config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];
$MAX_ATTACHMENTS = 5;

// Every project gets exactly one "general" channel, and every task gets its
// own separate channel — created lazily on first use, never shared with each
// other. Pass exactly one of $projectId / $taskId; $taskId wins if somehow
// both are given.
function getOrCreateChannel(PDO $pdo, ?string $projectId, ?string $taskId): array {
    if ($taskId) {
        $stmt = $pdo->prepare('SELECT * FROM channels WHERE task_id = :tid LIMIT 1');
        $stmt->execute(['tid' => $taskId]);
        $channel = $stmt->fetch();
        if ($channel) return $channel;

        $ins = $pdo->prepare(
            "INSERT INTO channels (task_id, name) VALUES (:tid, 'task') RETURNING *"
        );
        $ins->execute(['tid' => $taskId]);
        return $ins->fetch();
    }

    $stmt = $pdo->prepare('SELECT * FROM channels WHERE project_id = :pid LIMIT 1');
    $stmt->execute(['pid' => $projectId]);
    $channel = $stmt->fetch();
    if ($channel) return $channel;

    $ins = $pdo->prepare(
        "INSERT INTO channels (project_id, name) VALUES (:pid, 'general') RETURNING *"
    );
    $ins->execute(['pid' => $projectId]);
    return $ins->fetch();
}

// Reads project_id / task_id out of a request (either $_GET or the decoded
// JSON body) and makes sure exactly one channel-selecting id was given.
function resolveChannelOwner(array $src): array {
    $taskId    = !empty($src['task_id']) ? $src['task_id'] : null;
    $projectId = !empty($src['project_id']) ? $src['project_id'] : null;
    if (!$taskId && !$projectId) {
        respond(['error' => 'project_id or task_id query param is required'], 422);
    }
    return [$projectId, $taskId];
}

function fetchAttachments(PDO $pdo, array $messageIds): array {
    if (!$messageIds) return [];
    $placeholders = implode(',', array_fill(0, count($messageIds), '?'));
    $stmt = $pdo->prepare(
        "SELECT * FROM message_attachments WHERE message_id IN ($placeholders) ORDER BY position"
    );
    $stmt->execute($messageIds);
    $byMessage = [];
    foreach ($stmt->fetchAll() as $row) {
        $byMessage[$row['message_id']][] = $row;
    }
    return $byMessage;
}

function shapeMessages(PDO $pdo, array $rows): array {
    $ids = array_column($rows, 'id');
    $attachmentsByMessage = fetchAttachments($pdo, $ids);
    return array_map(function ($row) use ($attachmentsByMessage) {
        return [
            'id'            => $row['id'],
            'user_id'       => $row['user_id'],
            'user_name'     => $row['user_name'],
            'user_avatar'   => $row['avatar_url'],
            'content'       => $row['content'],
            'message_type'  => $row['message_type'],
            'created_at'    => $row['created_at'],
            'attachments'   => $attachmentsByMessage[$row['id']] ?? [],
            'reply_to'      => $row['reply_to_id'] ? [
                'id'           => $row['reply_to_id'],
                'user_name'    => $row['reply_user_name'],
                'content'      => $row['reply_content'],
                'message_type' => $row['reply_message_type'],
            ] : null,
        ];
    }, $rows);
}

if ($method === 'GET') {
    requireLogin();
    [$projectId, $taskId] = resolveChannelOwner($_GET);
    $channel = getOrCreateChannel($pdo, $projectId, $taskId);

    if (!empty($_GET['since'])) {
        $stmt = $pdo->prepare(
            'SELECT m.*, u.name AS user_name, u.avatar_url,
                    rm.content AS reply_content, rm.message_type AS reply_message_type, ru.name AS reply_user_name
             FROM messages m
             LEFT JOIN users u ON u.id = m.user_id
             LEFT JOIN messages rm ON rm.id = m.reply_to_id
             LEFT JOIN users ru ON ru.id = rm.user_id
             WHERE m.channel_id = :cid AND m.created_at > :since
             ORDER BY m.created_at ASC'
        );
        $stmt->execute(['cid' => $channel['id'], 'since' => $_GET['since']]);
    } else {
        $stmt = $pdo->prepare(
            'SELECT m.*, u.name AS user_name, u.avatar_url,
                    rm.content AS reply_content, rm.message_type AS reply_message_type, ru.name AS reply_user_name
             FROM messages m
             LEFT JOIN users u ON u.id = m.user_id
             LEFT JOIN messages rm ON rm.id = m.reply_to_id
             LEFT JOIN users ru ON ru.id = rm.user_id
             WHERE m.channel_id = :cid
             ORDER BY m.created_at DESC LIMIT 200'
        );
        $stmt->execute(['cid' => $channel['id']]);
    }
    $rows = $stmt->fetchAll();
    if (empty($_GET['since'])) $rows = array_reverse($rows); // oldest first for initial load

    respond([
        'channel_id' => $channel['id'],
        'messages'   => shapeMessages($pdo, $rows),
        'server_time'=> gmdate('Y-m-d\TH:i:s.v\Z'),
    ]);
}

if ($method === 'POST') {
    $actorId = requireLogin();
    $body = input();

    [$projectId, $taskId] = resolveChannelOwner($body);
    $content = isset($body['content']) ? trim((string)$body['content']) : '';
    $attachments = is_array($body['attachments'] ?? null) ? array_slice($body['attachments'], 0, $MAX_ATTACHMENTS) : [];
    // Bug: the old version checked `$body['message_type'] ?? 'text'` against
    // the allow-list, but then read `$body['message_type']` (not the
    // defaulted value) for the actual assignment. When message_type was
    // omitted, the check passed (defaulted to 'text', which is allowed) but
    // the assignment then read the still-undefined array key -> null ->
    // NOT NULL violation on insert. Store the defaulted value once and
    // reuse it for both the check and the assignment.
    $requestedMessageType = $body['message_type'] ?? 'text';
    $messageType = in_array($requestedMessageType, ['text', 'sticker', 'gif'], true)
        ? $requestedMessageType : 'text';

    if ($content === '' && !$attachments) {
        respond(['error' => 'Message needs text or at least one attachment'], 422);
    }

    $channel = getOrCreateChannel($pdo, $projectId, $taskId);

    // If replying, make sure the target message actually exists in this same
    // channel — otherwise silently ignore a bogus/foreign id rather than
    // erroring the whole send.
    $replyToId = null;
    if (!empty($body['reply_to_id'])) {
        $check = $pdo->prepare('SELECT id FROM messages WHERE id = :id AND channel_id = :cid');
        $check->execute(['id' => $body['reply_to_id'], 'cid' => $channel['id']]);
        if ($check->fetch()) $replyToId = $body['reply_to_id'];
    }

    $stmt = $pdo->prepare(
        'INSERT INTO messages (channel_id, user_id, content, message_type, reply_to_id)
         VALUES (:cid, :uid, :content, :type, :reply_to)
         RETURNING *'
    );
    $stmt->execute([
        'cid'      => $channel['id'],
        'uid'      => $actorId,
        'content'  => $content !== '' ? $content : null,
        'type'     => $messageType,
        'reply_to' => $replyToId,
    ]);
    $message = $stmt->fetch();

    $insAtt = $pdo->prepare(
        'INSERT INTO message_attachments (message_id, kind, file_name, file_url, file_type, file_size, position)
         VALUES (:mid, :kind, :name, :url, :type, :size, :pos)'
    );
    foreach (array_values($attachments) as $i => $a) {
        if (empty($a['file_url'])) continue;
        $insAtt->execute([
            'mid'  => $message['id'],
            'kind' => in_array($a['kind'] ?? 'file', ['file', 'image', 'gif'], true) ? $a['kind'] : 'file',
            'name' => $a['file_name'] ?? null,
            'url'  => $a['file_url'],
            'type' => $a['file_type'] ?? null,
            'size' => isset($a['file_size']) ? (int)$a['file_size'] : null,
            'pos'  => $i,
        ]);
    }

    $userStmt = $pdo->prepare('SELECT name, avatar_url FROM users WHERE id = :id');
    $userStmt->execute(['id' => $actorId]);
    $user = $userStmt->fetch();
    $message['user_name'] = $user['name'] ?? null;
    $message['avatar_url'] = $user['avatar_url'] ?? null;

    if ($replyToId) {
        $replyStmt = $pdo->prepare(
            'SELECT rm.content AS reply_content, rm.message_type AS reply_message_type, ru.name AS reply_user_name
             FROM messages rm LEFT JOIN users ru ON ru.id = rm.user_id WHERE rm.id = :id'
        );
        $replyStmt->execute(['id' => $replyToId]);
        $replyRow = $replyStmt->fetch() ?: [];
        $message = array_merge($message, $replyRow);
    }

    respond(shapeMessages($pdo, [$message])[0], 201);
}

if ($method === 'DELETE') {
    $actorId = requireLogin();
    if (empty($_GET['id'])) {
        respond(['error' => 'id query param is required'], 422);
    }

    $stmt = $pdo->prepare('SELECT role FROM users WHERE id = :id');
    $stmt->execute(['id' => $actorId]);
    $isAdmin = ($stmt->fetch()['role'] ?? null) === 'Admin';

    if ($isAdmin) {
        $del = $pdo->prepare('DELETE FROM messages WHERE id = :id RETURNING id');
        $del->execute(['id' => $_GET['id']]);
    } else {
        $del = $pdo->prepare('DELETE FROM messages WHERE id = :id AND user_id = :uid RETURNING id');
        $del->execute(['id' => $_GET['id'], 'uid' => $actorId]);
    }
    $row = $del->fetch();
    if (!$row) respond(['error' => 'Not found (or not yours to delete)'], 404);
    respond(['message' => 'Deleted', 'id' => $row['id']]);
}

respond(['error' => 'Method not allowed'], 405);