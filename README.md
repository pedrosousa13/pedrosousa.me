# pedrosousa.me

Pedro Sousa's site: the Projects he builds and the blog where he writes about them. `GLOSSARY.md` defines the words used here and in the code (Project, Post, Scene, Type card and the rest).

It is an Astro site built to static HTML in `dist/`, hosted on Cloudflare as a Worker with static assets. A small Worker script runs only for `/api/*`, for the contact form.

## Develop

```sh
npm ci
npm run dev        # http://localhost:4321
npm run build      # astro check, astro build, then pagefind over dist
npx astro preview  # serves dist (search works only after a full build)
npm run test:worker
```

Node 24. Scheduled Posts (a `pubDatetime` in the future) show in `npm run dev` and stay hidden in a build until that time.

## Add a Project

1. Add one file, `src/content/projects/<slug>.mdx`. The slug becomes `/work/<slug>`. Copy an existing Project with the same kind of cover; `src/content.config.ts` has the schema with a comment on every field. The body is the Project page's prose.
2. Put its images in `src/assets/projects/<slug>/` and point `cover` and `gallery` at them. Each item has a `type`: `screenshot` (with a `frame` and an optional `focus` crop), `scene`, `artwork` or `type-card`. Every image needs a real `alt`.
3. To put it in the home gallery, give it `featured: 1` to `6` and move the others so each number is used once.
4. If it has public repos, list them under `repos:` and refresh its Decisions:

   ```sh
   GITHUB_TOKEN=$(gh auth token) node scripts/sync-decisions.mjs
   ```

   This rewrites `src/data/decisions.json` from `docs/adr` in every listed repo. A Project without `repos` shows no Decisions.

5. `post:` links its Post. The link shows only once that Post is published.

## Old URLs

The blog moved from `psousa.dev/posts/<slug>` to `pedrosousa.me/blog/<slug>`. `public/_redirects` answers `/posts`, `/posts/<slug>` and `/tags/*` on this site with 301s to `/blog`. Comments stay on the same giscus threads: Post pages map them by the term `posts/<slug>/`, the pathname the old site used.

## Hosting

`wrangler.jsonc` serves `dist/` as static assets (`not_found_handling: 404-page`) and runs `worker/index.ts` first only for `/api/*`. Request logs, the `workers.dev` URL and preview URLs are off, and `pedrosousa.me` is the custom domain. Don't let wrangler add an Astro adapter: the pages stay static. `public/_headers` sets security headers and long caching for `/_astro/*`.

### Deploy

`.github/workflows/deploy.yml` builds, runs the Worker tests and deploys on every push to `main`, by hand (Run workflow), and each morning when a scheduled Post became due. It needs, in the repository settings:

- Secret `CLOUDFLARE_API_TOKEN`: a token with Account > Workers Scripts: Edit, and on the pedrosousa.me zone Workers Routes: Edit and DNS: Edit (for the custom domain).
- Secret `CLOUDFLARE_ACCOUNT_ID`.
- Variable `TURNSTILE_SITEKEY`: the contact form widget's public sitekey.

Without the token, the workflow builds and checks, and deploys nothing.

By hand, from a clean checkout:

```sh
npm ci
PUBLIC_TURNSTILE_SITEKEY=<sitekey> npm run build
npm run test:worker
WRANGLER_SEND_METRICS=false npx wrangler@4.166.0 deploy
```

### Worker secrets

Set each once with `npx wrangler@4.166.0 secret put <NAME>`. None of them is in the repository.

- `TURNSTILE_SECRET`: the Turnstile widget's secret key.
- `CONTACT_TO`: the mailbox that receives contact messages. It must be a verified destination address under Email Routing in the same Cloudflare account.
- `CONTACT_FROM`: the sender address. It must be on a domain where Email Routing is on. The pedrosousa.me mailbox stays on Proton, so don't turn on Email Routing for pedrosousa.me; use an address on a domain that already has it (pintapop.app does).

`ALLOWED_HOSTNAMES` (a var in `wrangler.jsonc`) lists the hostnames Turnstile may report: `pedrosousa.me`. The Turnstile widget must allow the same hostname. A build without `PUBLIC_TURNSTILE_SITEKEY` uses Cloudflare's test sitekey, whose tokens fail against a real secret, so such a build can't send mail.

### psousa.dev redirects

Create these in the Cloudflare dashboard for the psousa.dev zone (Rules > Redirect Rules), in this order, each a 301. The hostname needs a proxied DNS record (for example `AAAA` `100::`) so Cloudflare answers it.

1. Wildcard pattern: request URL `https://psousa.dev/posts/*`, target `https://pedrosousa.me/blog/${1}`, so `/posts/deck-cool` goes to `https://pedrosousa.me/blog/deck-cool`.
2. When the URI path equals `/rss.xml`: static redirect to `https://pedrosousa.me/rss.xml`.
3. Everything else on psousa.dev: static redirect to `https://pedrosousa.me/`.

Check afterwards with `curl -sI https://psousa.dev/posts/deck-cool` (301 to the new Post).

## Contact form

There is no email address on the site; `/contact` has a form instead. It posts name, email and message to `/api/contact` and works without JavaScript: the Worker answers with a 303 to `/contact?sent=1#sent` or `/contact?error=<input|check|busy|send>#error-<code>`, and the page's CSS (`:target`) shows the matching text. With JavaScript, the page loads Turnstile, waits for its token, sends the form with `fetch` and keeps what was typed on an error.

`worker/contact.ts` checks the method, content type and size (32 KB), a rate limit (5 a minute per IP), a honeypot field, the fields, then the Turnstile token, and sends a plain-text email through the `EMAIL` `send_email` binding. It never logs or stores messages. It is a port of Pintapop's support form.

To test it locally, put Cloudflare's test values in `.dev.vars` (ignored by git): `TURNSTILE_SECRET=1x0000000000000000000000000000000AA`, `CONTACT_FROM=...`, `CONTACT_TO=...` and `ALLOWED_HOSTNAMES=example.com`, then `npm run build && npx wrangler@4.166.0 dev`. Wrangler writes the message to a local file instead of sending it.

## What ships to the browser

Content pages (Project pages, Posts, Blog, Work) ship no JavaScript of ours. Scripts run only on the home page (the Selected work gallery), About (the loop story), Contact (the form and Turnstile) and Search (Pagefind, self-hosted). Posts load giscus and any MDX demo islands. Page transitions are the browser's own cross-document view transitions (`docs/adr/0001`). There is no analytics.
