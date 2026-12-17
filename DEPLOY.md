# Deploying LetterLoupe on Cloudflare

LetterLoupe compiles to a static Astro bundle in `dist/` with no server adapter. Security headers, immutable cache rules, and MIME types live in `public/_headers` (written to `dist/_headers` during `npm run build`), and Node `22.23.4` is pinned in `.node-version`.

## Option A — Cloudflare Workers Builds (`wrangler.jsonc`)

If you connected this repository via **Workers & Pages -> Workers Builds** (using `npx wrangler deploy`):

- **Build command:** `npm run build`
- **Deploy command:** `npx wrangler deploy`
- **Node version:** `22.23.4` (automatically read from `.node-version`)
- **Wrangler config:** `wrangler.jsonc` deploys `./dist` as Static Assets (`"not_found_handling": "404-page"`).
- **Worker name check:** Ensure `"name"` in `wrangler.jsonc` (`"letterloupe"`) matches the Worker project name in your Cloudflare dashboard. If your dashboard Worker was created as `letterlens`, either rename/recreate it as `letterloupe` or update `"name"` in `wrangler.jsonc` to match.

## Option B — Cloudflare Pages (`https://letterloupe.pages.dev`)

If deploying via **Cloudflare Pages** (`*.pages.dev`):

- **Framework preset:** Astro (or None)
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Root directory:** *(leave blank)*
- **Node version:** `22.23.4` (set `NODE_VERSION = 22.23.4` or use `.node-version`)
- Note: Cloudflare Pages manages `dist/` without Workers `"assets"` bindings. If your Pages build rejects `wrangler.jsonc`, delete `wrangler.jsonc` or replace `"assets"` with `"pages_build_output_dir": "./dist"`.
- Cloudflare automatically serves `X-Robots-Tag: noindex` on preview deployments; do **not** add `noindex` headers for production.

## Environment Variables

Configure these environment variables in Cloudflare (Production and Preview as needed):

| Variable | Required | Notes |
| --- | --- | --- |
| `PUBLIC_SITE_URL` | Recommended | Defaults to `https://letterloupe.pages.dev`. Set to your live origin (no trailing slash), e.g. `https://letterloupe.com`. |
| `PUBLIC_FORM_ENDPOINT` | For Contact form | Web3Forms (`https://api.web3forms.com/submit`) or Formspree (`https://formspree.io/f/...`). Also adds its origin to CSP `form-action` in `dist/_headers`. |
| `PUBLIC_FORM_ACCESS_KEY` | Web3Forms only | Public access key rendered as the hidden `access_key` input on `/contact/`. Leave unset for Formspree. |
| `PUBLIC_ADS_ENABLED` | Optional | Set `"true"` to render Google AdSense slots and script; omit or unset to hide all ad containers and labels. |
| `PUBLIC_ADSENSE_CLIENT` | When ads enabled | Publisher client ID (`ca-pub-...`). Writes `public/ads.txt` (`google.com, pub-..., DIRECT, f08c47fec0942fa0`) during `npm run build`. |

## Redirecting the Old Netlify Site (`letterlens.netlify.app`)

Make one final deploy on the old Netlify site containing **only** a single `_redirects` file at its publish root:

```text
/* https://letterloupe.pages.dev/:splat 301!
```

## Custom Domain Migration Checklist (`https://letterloupe.com`)

1. Add `letterloupe.com` (and `www.letterloupe.com`) as a Custom Domain in your Cloudflare Pages / Workers project.
2. Set `PUBLIC_SITE_URL=https://letterloupe.com` in Cloudflare Production environment variables and trigger a fresh deploy so canonical tags, Open Graph URLs, `robots.txt`, `llms.txt`, sitemaps, and `manifest.webmanifest` update.
3. Add a Cloudflare **Bulk Redirect** rule forwarding `letterloupe.pages.dev` (or your `*.workers.dev` URL) to `https://letterloupe.com`:
   - Enable **Preserve path suffix**
   - Enable **Subpath matching**
   - Enable **Preserve query string**
   - Enable **Include subdomains**
4. Verify `https://letterloupe.com` and submit `https://letterloupe.com/sitemap-index.xml` in **Google Search Console** and **Bing Webmaster Tools**.
5. Add `letterloupe.com` to **Google AdSense**, verify `https://letterloupe.com/ads.txt` resolves cleanly once `PUBLIC_ADSENSE_CLIENT` is set, and enable `PUBLIC_ADS_ENABLED="true"` when approved.
