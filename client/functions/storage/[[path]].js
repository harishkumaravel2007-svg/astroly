// Cloudflare Pages Function: Same-origin proxy for /storage/* -> RENDER_API_ORIGIN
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

  const upstream = await fetch(targetUrl, {
    method: request.method,
    headers,
    redirect: 'manual',
  });
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: upstream.headers,
  });
}
