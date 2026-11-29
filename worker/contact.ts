// The contact form: POST /api/contact. It checks the form, verifies the
// Turnstile token, then sends the message to Pedro's mailbox through the
// Email Routing send_email binding, as a plain-text MIME message. A plain
// form post gets a 303 redirect to /contact?sent=1#sent or
// /contact?error=<code>#error-<code>; the page's script sends
// Accept: application/json and gets { "outcome": "<outcome>" }. It never logs
// or stores what people write. Ported from Pintapop's support form; see the
// README, "Contact form". worker/index.ts wires it to the Workers runtime; this
// file has no runtime imports, so the tests run in plain Node.

export interface Env {
  // Email Routing send_email binding (wrangler.jsonc). It has no fixed
  // destination; CONTACT_TO must be a verified destination address.
  EMAIL: { send(message: unknown): Promise<unknown> };
  // Rate Limiting binding (wrangler.jsonc). Optional.
  CONTACT_LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
  // Secret: the Turnstile secret key.
  TURNSTILE_SECRET: string;
  // Secrets: the sender (on a domain with Email Routing on) and the mailbox.
  // Var: the hostnames Turnstile may report (comma-separated).
  CONTACT_FROM: string;
  CONTACT_TO: string;
  ALLOWED_HOSTNAMES: string;
}

// Wraps a raw MIME message for env.EMAIL.send(): new EmailMessage(from, to, raw)
// from cloudflare:email in the Worker, a stand-in in the tests.
export type NewMessage = (from: string, to: string, raw: string) => unknown;

export interface Deps {
  newMessage: NewMessage;
  fetcher?: typeof fetch;
  // For tests: a fixed Date header and Message-ID.
  now?: () => Date;
  id?: () => string;
}

export const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
export const LIMITS = { name: 100, email: 254, message: 5000, token: 2048, body: 32 * 1024 };

// Each outcome is a fragment on the contact page; CSS (:target) shows its
// text. The page's script asks for JSON instead and shows the text itself.
export type Outcome = 'sent' | 'error-input' | 'error-check' | 'error-send' | 'error-busy';

export interface ContactFields {
  name: string;
  email: string;
  message: string;
}

// Removes CR, LF and other control characters from a value that goes into a
// mail header, so nobody can add headers of their own.
export function headerSafe(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim();
}

// A sane email shape: printable ASCII only, one @, no spaces or special
// characters, a dot in the domain.
const ADDRESS_PART = String.raw`[!#-'*+\-/-9=?A-Z^-~]+`;
const EMAIL_SHAPE = new RegExp(`^${ADDRESS_PART}(\\.${ADDRESS_PART})*@[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)+$`);

// Checks the form fields. Returns the cleaned fields, or null if any is invalid.
export function validateFields(form: FormData): ContactFields | null {
  const get = (key: string) => {
    const value = form.get(key);
    return typeof value === 'string' ? value : null;
  };
  const rawName = get('name') ?? '';
  const email = (get('email') ?? '').trim();
  const message = (get('message') ?? '').replace(/\r\n?/g, '\n').trim();
  if (rawName.length > LIMITS.name) return null;
  if (email.length === 0 || email.length > LIMITS.email || !EMAIL_SHAPE.test(email)) return null;
  if (message.length === 0 || message.length > LIMITS.message) return null;
  return { name: headerSafe(rawName), email, message };
}

// The hostnames in ALLOWED_HOSTNAMES ("a.example, b.example"), lowercased.
export function allowedHostnames(env: Env): string[] {
  return (env.ALLOWED_HOSTNAMES ?? '').split(',').map((h) => h.trim().toLowerCase()).filter(Boolean);
}

// Asks Turnstile whether the token is good and was made on one of our hostnames.
export async function verifyTurnstile(token: string, ip: string | null, env: Env, fetcher: typeof fetch): Promise<boolean> {
  const body = new FormData();
  body.append('secret', env.TURNSTILE_SECRET);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  try {
    const response = await fetcher(SITEVERIFY_URL, { method: 'POST', body });
    if (!response.ok) return false;
    const result = (await response.json()) as { success?: unknown; hostname?: unknown };
    return result.success === true && typeof result.hostname === 'string'
      && allowedHostnames(env).includes(result.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function base64(text: string): string {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

// Builds the plain-text MIME message. The headers are fixed ASCII, plus the
// visitor's address in Reply-To, which passed the printable-ASCII email shape
// check. The name goes only in the body, which is base64, so nothing the
// visitor types can add a header or end the headers early.
export function buildMime(fields: ContactFields, env: Env, date: Date, id: string): string {
  const email = headerSafe(fields.email);
  const domain = env.CONTACT_FROM.split('@')[1];
  const text = [
    `Name: ${fields.name || '(not given)'}`,
    `Email: ${email}`,
    'Sent with the contact form on pedrosousa.me.',
    '',
    ...fields.message.split('\n'),
    '',
  ].join('\r\n');
  const lines = [
    `From: "pedrosousa.me" <${env.CONTACT_FROM}>`,
    `To: <${env.CONTACT_TO}>`,
    `Reply-To: <${email}>`,
    'Subject: pedrosousa.me contact form',
    `Date: ${date.toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${id}@${domain}>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    ...(base64(text).match(/.{1,76}/g) ?? []),
    '',
  ];
  return lines.join('\r\n');
}

// The Worker's own responses don't get _headers, so they carry these.
export const securityHeaders = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
};

// The honeypot field's name (contact.astro uses the same).
export const HONEYPOT = 'x7q_k2m';

function errorCode(error: unknown): string {
  const code = (error as { code?: unknown })?.code;
  return typeof code === 'string' ? code : error instanceof Error ? error.name : 'unknown';
}

// The request body as bytes, or null if it is longer than limit bytes. Stops
// reading as soon as the limit is passed.
export async function readLimited(request: Request, limit: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

const baseHeaders = {
  ...securityHeaders,
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

// The query names the outcome for people and logs; the fragment lets CSS
// (:target) show its text without JavaScript.
export function outcomeLocation(outcome: Outcome): string {
  if (outcome === 'sent') return '/contact?sent=1#sent';
  const code = outcome.slice('error-'.length);
  return `/contact?error=${code}#${outcome}`;
}

function redirect(outcome: Outcome): Response {
  return new Response(null, { status: 303, headers: { ...baseHeaders, Location: outcomeLocation(outcome) } });
}

// The HTTP status of each outcome in a JSON answer.
export const OUTCOME_STATUS: Record<Outcome, number> = {
  'sent': 200,
  'error-input': 400,
  'error-check': 403,
  'error-busy': 429,
  'error-send': 502,
};

function json(outcome: Outcome, status = OUTCOME_STATUS[outcome]): Response {
  return new Response(`${JSON.stringify({ outcome })}\n`, {
    status,
    headers: { ...baseHeaders, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

// True when the page's script sent the form (Accept: application/json). A
// plain form post (no JavaScript) gets the 303 redirect.
export function wantsJson(request: Request): boolean {
  return (request.headers.get('Accept') ?? '').toLowerCase().includes('application/json');
}

export function plain(status: number, text: string, extra: Record<string, string> = {}): Response {
  return new Response(`${text}\n`, {
    status,
    headers: { ...baseHeaders, 'Content-Type': 'text/plain; charset=utf-8', ...extra },
  });
}

export async function handleContact(request: Request, env: Env, deps: Deps): Promise<Response> {
  const fetcher = deps.fetcher ?? fetch;
  const asJson = wantsJson(request);
  const answer = (outcome: Outcome) => (asJson ? json(outcome) : redirect(outcome));
  // With JSON, a body that is too large is an input error the page can explain.
  const tooLarge = () => (asJson ? json('error-input', 413) : plain(413, 'Message too large'));
  if (request.method !== 'POST') return plain(405, 'Method not allowed', { Allow: 'POST' });

  const contentType = request.headers.get('Content-Type') ?? '';
  const type = contentType.split(';')[0].trim().toLowerCase();
  if (type !== 'application/x-www-form-urlencoded' && type !== 'multipart/form-data') {
    return plain(415, 'Unsupported content type');
  }
  const length = Number(request.headers.get('Content-Length') ?? '0');
  if (!Number.isFinite(length) || length > LIMITS.body) return tooLarge();

  const ip = request.headers.get('CF-Connecting-IP');
  if (env.CONTACT_LIMITER) {
    try {
      const { success } = await env.CONTACT_LIMITER.limit({ key: ip ?? 'unknown' });
      if (!success) return answer('error-busy');
    } catch (error) {
      // Fail open: a broken limiter must not block the form.
      console.error(`contact: rate limit failed: ${errorCode(error)}`);
    }
  }

  // Read at most LIMITS.body bytes, whatever Content-Length says (a chunked
  // body has none).
  const body = await readLimited(request, LIMITS.body);
  if (body === null) return tooLarge();
  let form: FormData;
  try {
    form = await new Response(body, { headers: { 'Content-Type': contentType } }).formData();
  } catch {
    return answer('error-input');
  }

  // The honeypot field is hidden from people, and its name gives autofill
  // nothing to match. Bots that fill it get the success state, and nothing is sent.
  const trap = form.get(HONEYPOT);
  if (typeof trap === 'string' && trap !== '') return answer('sent');

  const fields = validateFields(form);
  if (!fields) return answer('error-input');

  const token = form.get('cf-turnstile-response');
  if (typeof token !== 'string' || token === '' || token.length > LIMITS.token) return answer('error-check');
  if (!(await verifyTurnstile(token, ip, env, fetcher))) return answer('error-check');

  try {
    const date = deps.now ? deps.now() : new Date();
    const id = deps.id ? deps.id() : crypto.randomUUID();
    const raw = buildMime(fields, env, date, id);
    await env.EMAIL.send(deps.newMessage(env.CONTACT_FROM, env.CONTACT_TO, raw));
  } catch (error) {
    // Log only the error code, never the message or the sender.
    console.error(`contact: send failed: ${errorCode(error)}`);
    return answer('error-send');
  }
  return answer('sent');
}
