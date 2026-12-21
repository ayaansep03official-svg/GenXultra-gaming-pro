function json(data, status=200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function videoIdFromUrl(value) {
  try {
    const u = new URL(value);
    if (!["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"].includes(u.hostname)) return null;
    let id = "";
    if (u.hostname === "youtu.be") id = u.pathname.split("/").filter(Boolean)[0] || "";
    else if (u.pathname.startsWith("/shorts/") || u.pathname.startsWith("/embed/")) id = u.pathname.split("/")[2] || "";
    else id = u.searchParams.get("v") || "";
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}
export async function onRequest({ request, env }) {
  const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  const db = env.GAMING_VISITOR_DB;
  if (!db) return json({ error: "Gaming database is not configured." }, 503);
  const url = new URL(request.url);
  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return json({ error: "Forbidden origin." }, 403);
  if (request.method === "GET") {
    try {
      const { results } = await db.prepare("SELECT id, kind, title, video_id, created_at FROM gaming_videos ORDER BY created_at DESC, id DESC").all();
      return json({ videos: results || [] });
    } catch { return json({ error: "Video database table is not ready. Run gaming-videos-schema.sql in D1." }, 503); }
  }
  if (request.method !== "POST" && request.method !== "DELETE") {
    return new Response(JSON.stringify({ error: "Method not allowed." }), { status: 405, headers: { ...headers, Allow: "GET, POST, DELETE" } });
  }
  const expected = env.GAMING_ADMIN_PASSWORD;
  const supplied = request.headers.get("X-Admin-Password") || "";
  if (!expected || !safeEqual(supplied, expected)) return json({ error: "Admin authentication failed." }, 401);
  if (request.method === "POST") {
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON." }, 400); }
    if (body?.action === "auth") return json({ ok: true });
    const kind = body?.kind;
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const videoUrl = typeof body?.url === "string" ? body.url.trim() : "";
    const videoId = videoIdFromUrl(videoUrl);
    if (!["video", "short"].includes(kind) || !title || title.length > 100 || !videoId) {
      return json({ error: "Enter a title (max 100 characters) and a valid YouTube video/Short link." }, 400);
    }
    const isShortUrl = /\/shorts\//.test(new URL(videoUrl).pathname);
    if ((kind === "short") !== isShortUrl) return json({ error: "The link type does not match the selected category." }, 400);
    try {
      await db.prepare("INSERT INTO gaming_videos (kind, title, video_id) VALUES (?, ?, ?)").bind(kind, title, videoId).run();
      await db.prepare("DELETE FROM gaming_videos WHERE kind = ? AND id NOT IN (SELECT id FROM gaming_videos WHERE kind = ? ORDER BY created_at DESC, id DESC LIMIT 3)").bind(kind, kind).run();
      return json({ ok: true });
    } catch { return json({ error: "Could not save video. Check the D1 table setup." }, 500); }
  }
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON." }, 400); }
  const id = Number(body?.id);
  if (!Number.isSafeInteger(id) || id < 1) return json({ error: "Invalid item ID." }, 400);
  try {
    await db.prepare("DELETE FROM gaming_videos WHERE id = ?").bind(id).run();
    return json({ ok: true });
  } catch { return json({ error: "Could not delete item." }, 500); }
}
