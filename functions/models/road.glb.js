// Cloudflare Pages Function: serves the user's HD road GLB from GitHub Releases.
export async function onRequest({ request }) {
  const assetUrl = "https://github.com/ayaansep03official-svg/GenXultra-gaming-pro/releases/download/v1.0/road_hd.glb";
  try {
    const upstream = await fetch(assetUrl, {
      headers: request.headers.has("range") ? { Range: request.headers.get("range") } : {}
    });
    const headers = new Headers();
    headers.set("Content-Type", "model/gltf-binary");
    headers.set("Cache-Control", "public, max-age=86400, s-maxage=604800");
    for (const name of ["content-length", "content-range", "accept-ranges", "etag", "last-modified"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (error) {
    return new Response("Unable to retrieve the HD road model.", {
      status: 502,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
    });
  }
}
