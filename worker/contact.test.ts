// Run with: npm run test:worker
import assert from "node:assert/strict";
import { test } from "node:test";
import { HONEYPOT, handleContact, type Env } from "./contact.ts";

const sent: unknown[] = [];
const env = (): Env => ({
  EMAIL: { send: async (m: unknown) => void sent.push(m) },
  TURNSTILE_SECRET: "secret",
  CONTACT_FROM: "form@example.com",
  CONTACT_TO: "inbox@example.com",
  ALLOWED_HOSTNAMES: "pedrosousa.me",
});

const turnstile = (success: boolean, hostname = "pedrosousa.me") =>
  (async () => Response.json({ success, hostname })) as unknown as typeof fetch;

const post = (fields: Record<string, string>, accept?: string) =>
  new Request("https://pedrosousa.me/api/contact", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      ...(accept ? { Accept: accept } : {}),
    },
    body: new URLSearchParams(fields),
  });

const good = {
  name: "Ada",
  email: "ada@example.com",
  message: "Hello",
  "cf-turnstile-response": "token",
};

const deps = (success = true) => ({
  newMessage: (from: string, to: string, raw: string) => ({ from, to, raw }),
  fetcher: turnstile(success),
  now: () => new Date("2026-11-29T12:00:00Z"),
  id: () => "id",
});

test("a good post sends one message and redirects to ?sent=1#sent", async () => {
  sent.length = 0;
  const res = await handleContact(post(good), env(), deps());
  assert.equal(res.status, 303);
  assert.equal(res.headers.get("Location"), "/contact?sent=1#sent");
  assert.equal(sent.length, 1);
  const { to, raw } = sent[0] as { to: string; raw: string };
  assert.equal(to, "inbox@example.com");
  assert.match(raw, /Reply-To: <ada@example.com>/);
});

test("a failed spam check redirects to the check error and sends nothing", async () => {
  sent.length = 0;
  const res = await handleContact(post(good), env(), deps(false));
  assert.equal(res.headers.get("Location"), "/contact?error=check#error-check");
  assert.equal(sent.length, 0);
});

test("a bad email is an input error", async () => {
  const res = await handleContact(post({ ...good, email: "nope" }), env(), deps());
  assert.equal(res.headers.get("Location"), "/contact?error=input#error-input");
});

test("a filled honeypot looks sent but sends nothing", async () => {
  sent.length = 0;
  const res = await handleContact(post({ ...good, [HONEYPOT]: "x" }), env(), deps());
  assert.equal(res.headers.get("Location"), "/contact?sent=1#sent");
  assert.equal(sent.length, 0);
});

test("the page's script gets JSON instead of a redirect", async () => {
  const res = await handleContact(post(good, "application/json"), env(), deps());
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { outcome: "sent" });
});

test("only POST is allowed", async () => {
  const res = await handleContact(
    new Request("https://pedrosousa.me/api/contact"),
    env(),
    deps()
  );
  assert.equal(res.status, 405);
});
