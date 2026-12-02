// Cloudflare Pages Function: Same-origin proxy for /api/* -> RENDER_API_ORIGIN
// Keeps frontend & backend same-origin on *.pages.dev (no cross-site cookie issues).
export async function onRequest(context) {
  const { request, env } = context;
  const origin = (env.RENDER_API_ORIGIN || '').replace(/\/$/, '');
  if (!origin) {
    return new Response(JSON.stringify({ error: 'RENDER_API_ORIGIN is not configured on Cloudflare Pages.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const incomingUrl = new URL(request.url);
  const targetUrl = `${origin}${incomingUrl.pathname}${incomingUrl.search}`;

  const headers = new Headers(request.headers);
  headers.delete('host');

  const init = {
    method: request.method,
    headers,
    redirect: 'manual',
  };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body;
  }

  const upstream = await fetch(targetUrl, init);
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: upstream.headers,
  });
}
