// The Worker behind the contact form. It runs only for /api/* (run_worker_first
// in wrangler.jsonc); every page is a static asset served without it.
import { EmailMessage } from "cloudflare:email";
import { handleContact, plain, type Env } from "./contact.ts";

const newMessage = (from: string, to: string, raw: string) =>
  new EmailMessage(from, to, raw);

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/contact")
      return handleContact(request, env, { newMessage });
    return plain(404, "Not found");
  },
};
