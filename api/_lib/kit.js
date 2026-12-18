// Pure request handling for the sample-kit form. No I/O here, so it is unit-testable;
// api/kit.js wires it to the network.

export const SYRUPS = Object.freeze(['Raspberry syrup', 'Vanilla syrup', 'Lime syrup']);
export const POWDERS = Object.freeze(['Raspberry powder', 'Vanilla powder', 'Lime powder']);
export const PRODUCTS = Object.freeze([...SYRUPS, ...POWDERS]);
export const MAX_BODY_BYTES = 4096;
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

/** @typedef {{ email: string, items: string[], consent: true }} KitRequest */
/** @typedef {{ ok: true, value: KitRequest } | { ok: false, status: number, code: string, message: string }} Parsed */

const fail = (status, code, message) => ({ ok: false, status, code, message });

/**
 * Validate an untrusted JSON body.
 * @param {unknown} body
 * @returns {Parsed}
 */
export function parseKitRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400, 'invalid_body', 'Expected a JSON object.');
  const { email, items, consent, company } = /** @type {Record<string, unknown>} */ (body);

  // Honeypot: real visitors never see or fill this field.
  if (typeof company === 'string' && company.trim() !== '') return fail(400, 'rejected', 'Request rejected.');

  if (typeof email !== 'string') return fail(422, 'invalid_email', 'Enter your work email.');
  const cleanEmail = email.trim();
  if (cleanEmail.length > 254 || !EMAIL_RE.test(cleanEmail)) return fail(422, 'invalid_email', 'That email address does not look valid.');

  if (consent !== true) return fail(422, 'consent_required', 'Consent is required before we can email you.');

  if (items !== undefined && !Array.isArray(items)) return fail(422, 'invalid_items', 'Items must be a list.');
  const list = /** @type {unknown[]} */ (items ?? []);
  if (list.length > PRODUCTS.length) return fail(422, 'invalid_items', 'Too many items.');
  const picked = new Set();
  for (const item of list) {
    if (typeof item !== 'string' || !PRODUCTS.includes(item)) return fail(422, 'invalid_items', 'Unknown product in the kit.');
    picked.add(item);
  }

  return { ok: true, value: { email: cleanEmail, items: picked.size ? [...picked] : [...SYRUPS], consent: true } };
}

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);

/**
 * The email sent to the trade inbox.
 * @param {KitRequest} req
 * @param {Date} now
 */
export function buildEmail(req, now = new Date()) {
  const lines = req.items.map((i) => `- ${i}`).join('\n');
  return {
    subject: `Sample kit request: ${req.items.length} item${req.items.length > 1 ? 's' : ''}`,
    text: `New sample kit request\n\nFrom: ${req.email}\nItems:\n${lines}\nMarketing consent: yes\nReceived: ${now.toISOString()}\n`,
    html: `<p>New sample kit request</p><p><strong>From:</strong> ${escapeHtml(req.email)}</p>`
      + `<p><strong>Items:</strong></p><ul>${req.items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`
      + `<p>Marketing consent: yes<br>Received: ${escapeHtml(now.toISOString())}</p>`,
  };
}

/**
 * CSRF guard: browsers always send Origin on cross-site POSTs, so require it to match the host.
 * @param {string | null} origin
 * @param {string | null} host
 * @param {string[]} extraAllowed origins allowed in addition to the request's own host
 */
export function isAllowedOrigin(origin, host, extraAllowed = []) {
  if (!origin) return false;
  let url;
  try { url = new URL(origin); } catch { return false; }
  if (extraAllowed.includes(url.origin)) return true;
  return !!host && url.host === host && (url.protocol === 'https:' || url.hostname === 'localhost');
}

/**
 * Fixed-window limiter. In-memory, so per function instance: it stops bursts from one
 * client, not a distributed attack. Swap for Vercel KV / Upstash if that matters.
 */
export function createRateLimiter({ limit, windowMs, now = () => Date.now(), maxKeys = 5000 }) {
  const hits = new Map();
  return (key) => {
    const t = now();
    const entry = hits.get(key);
    if (!entry || t - entry.start >= windowMs) {
      if (hits.size >= maxKeys) hits.delete(hits.keys().next().value);
      hits.set(key, { start: t, count: 1 });
      return { allowed: true, retryAfter: 0 };
    }
    entry.count += 1;
    if (entry.count > limit) return { allowed: false, retryAfter: Math.ceil((entry.start + windowMs - t) / 1000) };
    return { allowed: true, retryAfter: 0 };
  };
}
