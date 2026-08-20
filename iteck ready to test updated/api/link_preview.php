<?php
// api/link_preview.php
// GET /link_preview.php?url=https://example.com/article
// Fetches the page server-side and returns a small preview card:
//   { "url", "title", "description", "image" }
// Used to render Discord-style link preview cards under chat messages.
//
// You must be logged in — this endpoint makes an outbound HTTP request on
// your behalf, so it's gated the same as any other authenticated action.

require __DIR__ . '/config.php';
session_start();
requireLogin();

if (empty($_GET['url'])) {
    respond(['error' => 'url query param is required'], 422);
}

$url = $_GET['url'];
$parts = parse_url($url);

if (!$parts || !isset($parts['scheme'], $parts['host']) || !in_array($parts['scheme'], ['http', 'https'], true)) {
    respond(['error' => 'Invalid URL'], 422);
}

// Basic SSRF guard: refuse to let the server fetch internal/private network
// addresses on the caller's behalf (localhost, 127.0.0.1, private ranges,
// link-local, etc.) — a pasted link should only ever reach the public web.
$host = $parts['host'];
$ip = filter_var($host, FILTER_VALIDATE_IP) ? $host : gethostbyname($host);
$isPrivate = !filter_var(
    $ip,
    FILTER_VALIDATE_IP,
    FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
);
if ($isPrivate) {
    respond(['error' => 'That URL cannot be previewed'], 422);
}

$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_MAXREDIRS      => 3,
    CURLOPT_TIMEOUT        => 5,
    CURLOPT_CONNECTTIMEOUT => 3,
    CURLOPT_RANGE          => '0-307200', // don't pull down more than ~300KB
    CURLOPT_USERAGENT      => 'Mozilla/5.0 (compatible; ITeckLinkPreview/1.0)',
    CURLOPT_SSL_VERIFYPEER => true,
]);
$html = curl_exec($ch);
$ok = !curl_errno($ch);
curl_close($ch);

if (!$ok || !$html) {
    respond(['url' => $url, 'title' => null, 'description' => null, 'image' => null]);
}

function metaTag(string $html, string $name): ?string {
    if (preg_match('/<meta[^>]+(?:property|name)=["\']' . preg_quote($name, '/') . '["\'][^>]+content=["\']([^"\']*)["\']/i', $html, $m)) {
        return html_entity_decode($m[1], ENT_QUOTES);
    }
    if (preg_match('/<meta[^>]+content=["\']([^"\']*)["\'][^>]+(?:property|name)=["\']' . preg_quote($name, '/') . '["\']/i', $html, $m)) {
        return html_entity_decode($m[1], ENT_QUOTES);
    }
    return null;
}

$title = metaTag($html, 'og:title');
if (!$title && preg_match('/<title[^>]*>(.*?)<\/title>/is', $html, $m)) {
    $title = html_entity_decode(trim($m[1]), ENT_QUOTES);
}
$description = metaTag($html, 'og:description') ?? metaTag($html, 'description');
$image = metaTag($html, 'og:image');

// Relative image URLs resolved against the page's own origin.
if ($image && !preg_match('#^https?://#i', $image)) {
    $image = $parts['scheme'] . '://' . $parts['host'] . (str_starts_with($image, '/') ? '' : '/') . $image;
}

respond([
    'url'         => $url,
    'title'       => $title ? mb_substr($title, 0, 200) : null,
    'description' => $description ? mb_substr($description, 0, 220) : null,
    'image'       => $image,
]);
