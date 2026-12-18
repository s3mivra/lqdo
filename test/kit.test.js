import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS, SYRUPS, buildEmail, createRateLimiter, escapeHtml, isAllowedOrigin, parseKitRequest } from '../api/_lib/kit.js';

test('accepts a valid request and dedupes items', () => {
  const r = parseKitRequest({ email: ' a@b.co ', consent: true, items: ['Lime syrup', 'Lime syrup'] });
  assert.deepEqual(r, { ok: true, value: { email: 'a@b.co', items: ['Lime syrup'], consent: true } });
});

test('empty kit means the three syrups', () => {
  const r = parseKitRequest({ email: 'a@b.co', consent: true, items: [] });
  assert.ok(r.ok);
  assert.deepEqual(r.value.items, [...SYRUPS]);
});

test('accepts powders alongside syrups', () => {
  const r = parseKitRequest({ email: 'a@b.co', consent: true, items: ['Lime powder', 'Vanilla syrup'] });
  assert.deepEqual(r.value.items, ['Lime powder', 'Vanilla syrup']);
});

test('rejects bad input with the right codes', () => {
  const cases = [
    [null, 'invalid_body'], [[], 'invalid_body'],
    [{ email: 'nope', consent: true }, 'invalid_email'],
    [{ email: `${'a'.repeat(250)}@b.co`, consent: true }, 'invalid_email'],
    [{ email: 'a@b.co', consent: 'yes' }, 'consent_required'],
    [{ email: 'a@b.co', consent: true, items: 'Lime syrup' }, 'invalid_items'],
    [{ email: 'a@b.co', consent: true, items: ['Cola syrup'] }, 'invalid_items'],
    [{ email: 'a@b.co', consent: true, items: [...PRODUCTS, 'Lime syrup'] }, 'invalid_items'],
    [{ email: 'a@b.co', consent: true, company: 'Bots Inc' }, 'rejected'],
  ];
  for (const [body, code] of cases) assert.equal(parseKitRequest(body).code, code, JSON.stringify(body));
});

test('email HTML is escaped', () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  const mail = buildEmail({ email: 'a@b.co', items: ['Lime syrup'], consent: true }, new Date(0));
  assert.equal(mail.subject, 'Sample kit request: 1 item');
  assert.match(mail.text, /1970-01-01T00:00:00.000Z/);
});

test('origin check', () => {
  assert.equal(isAllowedOrigin('https://lqdo.vercel.app', 'lqdo.vercel.app'), true);
  assert.equal(isAllowedOrigin('http://lqdo.vercel.app', 'lqdo.vercel.app'), false);
  assert.equal(isAllowedOrigin('https://evil.example', 'lqdo.vercel.app'), false);
  assert.equal(isAllowedOrigin(null, 'lqdo.vercel.app'), false);
  assert.equal(isAllowedOrigin('garbage', 'lqdo.vercel.app'), false);
  assert.equal(isAllowedOrigin('http://localhost:3000', 'localhost:3000'), true);
  assert.equal(isAllowedOrigin('https://liquido.ph', 'lqdo.vercel.app', ['https://liquido.ph']), true);
});

test('rate limiter blocks after the limit and resets after the window', () => {
  let t = 0;
  const hit = createRateLimiter({ limit: 2, windowMs: 1000, now: () => t });
  assert.equal(hit('ip').allowed, true);
  assert.equal(hit('ip').allowed, true);
  assert.deepEqual(hit('ip'), { allowed: false, retryAfter: 1 });
  assert.equal(hit('other').allowed, true);
  t = 1000;
  assert.equal(hit('ip').allowed, true);
});
