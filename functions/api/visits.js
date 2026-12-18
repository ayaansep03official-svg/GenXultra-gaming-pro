export async function onRequest({ request, env }) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, no-cache, must-revalidate",
    "X-Content-Type-Options": "nosniff"
  };

  if (!env.GAMING_VISITOR_DB) {
    return new Response(JSON.stringify({ error: "Visitor database is not configured." }), { status: 503, headers });
  }

  const url = new URL(request.url);
  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) {
    return new Response(JSON.stringify({ error: "Forbidden origin." }), { status: 403, headers });
  }

  const userAgent = request.headers.get("User-Agent") || "";
  if (/bot|crawler|spider|headless|lighthouse|pagespeed/i.test(userAgent)) {
    const { results } = await env.GAMING_VISITOR_DB.prepare(
      "SELECT COUNT(*) AS total FROM gaming_visitors"
    ).all();
    return new Response(JSON.stringify({ total: Number(results?.[0]?.total || 0) }), { headers });
  }

  if (request.method !== "POST") {
    if (request.method !== "GET") {
      return new Response(JSON.stringify({ error: "Method not allowed." }), {
        status: 405, headers: { ...headers, Allow: "GET, POST" }
      });
    }
    const { results } = await env.GAMING_VISITOR_DB.prepare(
      "SELECT COUNT(*) AS total FROM gaming_visitors"
    ).all();
    return new Response(JSON.stringify({ total: Number(results?.[0]?.total || 0) }), { headers });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON." }), { status: 400, headers });
  }

  const visitorId = typeof body?.visitorId === "string" ? body.visitorId : "";
  if (!/^[a-z0-9-]{20,80}$/i.test(visitorId)) {
    return new Response(JSON.stringify({ error: "Invalid visitor ID." }), { status: 400, headers });
  }

  try {
    // Count each browser once. No IP address or personal details are stored.
    await env.GAMING_VISITOR_DB.prepare(
      "INSERT OR IGNORE INTO gaming_visitors (visitor_id) VALUES (?)"
    ).bind(visitorId).run();

    const { results } = await env.GAMING_VISITOR_DB.prepare(
      "SELECT COUNT(*) AS total FROM gaming_visitors"
    ).all();

    return new Response(JSON.stringify({ total: Number(results?.[0]?.total || 0) }), { headers });
  } catch {
    return new Response(JSON.stringify({ error: "Counter database error." }), { status: 500, headers });
  }
}
