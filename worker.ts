import application from 'vinext/server/fetch-handler';
export default {
  async fetch(req: Request, env: Cloudflare.Env, ctx: ExecutionContext) {
    const path = new URL(req.url).pathname;
    if (
      !['GET', 'HEAD', 'POST'].includes(req.method) ||
      (req.method === 'POST' && !/^\/(api\/|auth\/logout$)/.test(path))
    )
      return new Response(null, { status: 405 });
    if (path.endsWith('.map') || path.includes('/.') || req.headers.has('next-action'))
      return new Response(null, { status: 404 });
    let res: Response;
    try {
      res = await application.fetch(req, env, ctx);
    } catch {
      return new Response('Request unavailable', { status: 500, headers: { 'Cache-Control': 'no-store' } });
    }
    const h = new Headers(res.headers);
    h.set('Strict-Transport-Security', 'max-age=31536000');
    h.set('X-Content-Type-Options', 'nosniff');
    h.set('Referrer-Policy', 'no-referrer');
    h.set('X-Frame-Options', 'DENY');
    h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    h.set('Cache-Control', 'private, no-store');
    h.delete('Access-Control-Allow-Origin');
    h.delete('Access-Control-Allow-Credentials');
    const nonce = crypto.randomUUID().replaceAll('-', '');
    h.set(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'self' 'nonce-" +
        nonce +
        "'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; base-uri 'none'; object-src 'none'; form-action 'self'; frame-ancestors 'none'",
    );
    const output = new Response(res.body, { status: res.status, headers: h });
    // Only app-shell HTML is rendered here. Institute content loads separately as JSON.
    if (h.get('content-type')?.startsWith('text/html') && res.status === 200)
      return new HTMLRewriter()
        .on('script', {
          element(tag) {
            tag.setAttribute('nonce', nonce);
          },
        })
        .transform(output);
    return output;
  },
};
export { Institute } from './lib/institute';
