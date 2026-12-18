// POST /api/kit: sends a sample-kit request to the trade inbox through Resend.
//
// Environment variables (Vercel project settings):
//   RESEND_API_KEY   required  API key from resend.com
//   KIT_TO_EMAIL     required  inbox that receives requests
//   KIT_FROM_EMAIL   required  sender on a domain verified in Resend, e.g. "Liquido <kits@yourdomain.com>"
//   ALLOWED_ORIGINS  optional  comma-separated extra origins allowed to post (e.g. a custom domain behind a proxy)
//
// Response: 200 { ok: true } | 4xx/5xx { ok: false, error: { code, message } }

import { MAX_BODY_BYTES, buildEmail, createRateLimiter, isAllowedOrigin, parseKitRequest } from './_lib/kit.js';

const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });
const RESEND_TIMEOUT_MS = 8000;

const json = (status, body, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
});
const error = (status, code, message, headers) => json(status, { ok: false, error: { code, message } }, headers);

export async function POST(request) {
  const { RESEND_API_KEY, KIT_TO_EMAIL, KIT_FROM_EMAIL, ALLOWED_ORIGINS = '' } = process.env;
  if (!RESEND_API_KEY || !KIT_TO_EMAIL || !KIT_FROM_EMAIL) {
    console.error('kit: missing RESEND_API_KEY, KIT_TO_EMAIL or KIT_FROM_EMAIL');
    return error(503, 'not_configured', 'Requests are not being accepted right now.');
  }

  const extra = ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
  if (!isAllowedOrigin(request.headers.get('origin'), request.headers.get('host'), extra)) {
    return error(403, 'forbidden_origin', 'Cross-site requests are not allowed.');
  }
  if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) {
    return error(415, 'unsupported_media_type', 'Send JSON.');
  }

  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  const rate = limiter(ip);
  if (!rate.allowed) return error(429, 'rate_limited', 'Too many requests. Try again later.', { 'retry-after': String(rate.retryAfter) });

  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return error(413, 'payload_too_large', 'Request is too large.');
  let body;
  try { body = JSON.parse(raw); } catch { return error(400, 'invalid_json', 'Body is not valid JSON.'); }

  const parsed = parseKitRequest(body);
  if (!parsed.ok) return error(parsed.status, parsed.code, parsed.message);

  const mail = buildEmail(parsed.value);
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: KIT_FROM_EMAIL, to: [KIT_TO_EMAIL], reply_to: parsed.value.email, ...mail }),
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
    });
    if (!res.ok) {
      console.error('kit: resend responded', res.status, (await res.text()).slice(0, 300));
      return error(502, 'send_failed', 'We could not send your request. Please try again.');
    }
  } catch (err) {
    console.error('kit: resend request failed', err?.name, err?.message);
    return error(502, 'send_failed', 'We could not send your request. Please try again.');
  }
  return json(200, { ok: true });
}

const notAllowed = () => error(405, 'method_not_allowed', 'Use POST.', { allow: 'POST' });
export { notAllowed as GET, notAllowed as PUT, notAllowed as PATCH, notAllowed as DELETE };
