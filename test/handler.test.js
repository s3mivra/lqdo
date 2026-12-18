import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

const env = { RESEND_API_KEY: 're_test', KIT_TO_EMAIL: 'trade@example.com', KIT_FROM_EMAIL: 'Kits <kits@example.com>' };
const realFetch = globalThis.fetch;
let calls;
let ip = 0;

const req = (body, headers = {}) => new Request('https://lqdo.vercel.app/api/kit', {
  method: 'POST',
  headers: { origin: 'https://lqdo.vercel.app', host: 'lqdo.vercel.app', 'content-type': 'application/json', 'x-forwarded-for': `10.0.0.${++ip}`, ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});

beforeEach(() => {
  Object.assign(process.env, env);
  calls = [];
  globalThis.fetch = async (url, init) => { calls.push({ url, init }); return new Response('{"id":"1"}', { status: 200 }); };
});
afterEach(() => { globalThis.fetch = realFetch; });

const { POST, GET } = await import('../api/kit.js');

test('sends to Resend and returns ok', async () => {
  const res = await POST(req({ email: 'buyer@cafe.ph', consent: true, items: ['Lime syrup'] }));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(calls.length, 1);
  const sent = JSON.parse(calls[0].init.body);
  assert.deepEqual(sent.to, ['trade@example.com']);
  assert.equal(sent.reply_to, 'buyer@cafe.ph');
  assert.equal(calls[0].init.headers.authorization, 'Bearer re_test');
});

test('cross-site origin is refused before anything is sent', async () => {
  const res = await POST(req({ email: 'a@b.co', consent: true }, { origin: 'https://evil.example' }));
  assert.equal(res.status, 403);
  assert.equal(calls.length, 0);
});

test('validation errors use the shared error shape', async () => {
  const res = await POST(req({ email: 'a@b.co', consent: false }));
  assert.equal(res.status, 422);
  assert.deepEqual(await res.json(), { ok: false, error: { code: 'consent_required', message: 'Consent is required before we can email you.' } });
});

test('bad JSON, wrong content type and oversized body', async () => {
  assert.equal((await POST(req('{nope'))).status, 400);
  assert.equal((await POST(req('{}', { 'content-type': 'text/plain' }))).status, 415);
  assert.equal((await POST(req(JSON.stringify({ email: 'a@b.co', consent: true, pad: 'x'.repeat(5000) })))).status, 413);
});

test('rate limits one client after five requests', async () => {
  const h = { 'x-forwarded-for': '203.0.113.9' };
  for (let i = 0; i < 5; i++) assert.equal((await POST(req({ email: 'a@b.co', consent: true }, h))).status, 200);
  const res = await POST(req({ email: 'a@b.co', consent: true }, h));
  assert.equal(res.status, 429);
  assert.ok(Number(res.headers.get('retry-after')) > 0);
});

test('provider failure maps to 502', async () => {
  globalThis.fetch = async () => new Response('bad', { status: 500 });
  const res = await POST(req({ email: 'a@b.co', consent: true }));
  assert.equal(res.status, 502);
});

test('missing configuration is 503', async () => {
  delete process.env.RESEND_API_KEY;
  assert.equal((await POST(req({ email: 'a@b.co', consent: true }))).status, 503);
});

test('GET is 405', async () => {
  const res = GET();
  assert.equal(res.status, 405);
  assert.equal(res.headers.get('allow'), 'POST');
});
