# Plan: serve the site as static files

Status: proposed, not started.

## Why

The Bun server renders little more than an empty shell: the timeline's data (`events.jsonc`,
`geologicalPeriods.jsonc`) is fetched by the browser (`src/lib/api.ts`). Rendering on
each request adds latency and keeps pages out of caches, and the deploy needs a Docker
image, a registry (ghcr.io), `docker compose` and a Bun process on the server.

What the server does today, and how each part works once static:

| Today (server) | Static |
| --- | --- |
| `/` redirects (307) to `/fr` or `/en` from the `locale` cookie, else `Accept-Language` (`src/routes/+page.server.ts`) | nginx redirects (307) the same way (step 6); a prerendered `/` that redirects in the browser stays as a fallback (step 3) |
| Link previews: `?event=<id>` or `?period=<id>` read on each request to render the card's title, description and image in the head's Open Graph tags (`src/routes/[lang=locale]/+page.server.ts`, `getLinkPreview()` in `src/lib/utils/linkPreview.ts`) | A static file cannot depend on the query: prerender one page per card, with its tags in the HTML (step 1b) |
| `<html lang>` from the path (`langHandle` in `hooks.server.ts`) | Unchanged: `handle` and `transformPageChunk` also run while prerendering |
| `/sitemap.xml` (every card's `?event=` / `?period=` link) and `/robots.txt`, built from the request's origin (`src/routes/sitemap.xml`, `src/routes/robots.txt`) | Prerendered (`export const prerender = true` in both), with `kit.prerender.origin`; the sitemap then lists the card pages of step 1b instead of the query links |
| Google tag kept in production only (`googleTagHandle`) | Unchanged, decided at build time by `PUBLIC_ENV` |
| Sentry on the server (`hooks.server.ts`) | Nothing left to watch on the server; Sentry in the browser stays |
| `.jsonc` files mounted over the image (`docker-compose.yaml`) | Copied into `build/` at each build; a data change ships with a tag, as it already does |

## Steps

### 1. Adapter and prerendering

- Replace `@sveltejs/adapter-bun` with `@sveltejs/adapter-static` in `vite.config.ts`
  (`bun remove @sveltejs/adapter-bun && bun add -d @sveltejs/adapter-static`), with
  `fallback: "404.html"` for unknown paths (`/de`).
- Prerender everything: `export const prerender = true` in `src/routes/+layout.ts` (new
  file). `/fr` and `/en` are found from the links of the locale selector and of
  `<link rel="alternate">`; if not, list them in `kit.prerender.entries`.
- Set `kit.prerender.origin` to `https://universe-timeline.adriencarpentier.com`:
  `page.url.origin` builds the `hreflang` links in `+layout.svelte`, and would
  otherwise be the prerenderer's placeholder origin.
- Check that nothing reads `page.url.searchParams` during the prerender: SvelteKit
  throws if it does. `Main.svelte` only reads it in the browser (`browser ?
  parseTimelineUrl(page.url.searchParams) : …`), which is fine.

### 1b. Link previews in the prerendered HTML

Today the server reads `?event=<id>` and `?period=<id>` on each request and writes that
card's Open Graph tags into the page. Prerendering cannot read the query (SvelteKit
throws if a prerendered load reads `url.searchParams`), and nginx serves the same
`fr.html` whatever it is, so this must move into the HTML generated at build time:

- One prerendered page per event and per geological period, in each locale (for
  example `/fr/event/<id>` and `/fr/period/<id>`), its load reading the data files at
  build time and passing the card to `getLinkPreview()`, so its tags are in the HTML.
  List their paths in `kit.prerender.entries` (or an `entries()` export), since no link
  points to them.
- Each page opens the timeline on its card, with the same view as `?event=<id>` today:
  render the timeline there directly, or redirect to `/fr?event=<id>` in the browser
  (robots read the tags before any script runs).
- Shared links must use these paths: the URL written by `Main.svelte`
  (`timelineUrl.ts`) keeps the query for the view, but the path of the open card, so
  copying the address bar gives a link with a preview. Keep reading the old
  `?event=<id>` links, which then only show the site's preview.
- Drop `+page.server.ts` in `[lang=locale]`: `/fr` and `/en` keep the site's tags.

### 2. Environment at build time

- `PUBLIC_ENV` and `PUBLIC_SENTRY_DSN` (`$app/env/public`) are then
  fixed when the site is built, not when it starts. CI passes them to `bun run build`
  (from repository variables or secrets) instead of the server's `.env`.
- The Google tag stays out of non-production builds, as now, but through the build's
  `PUBLIC_ENV`. A local `bun run build` keeps `PUBLIC_ENV=local` from `.env`.

### 3. The `/` redirect

- Replace `src/routes/+page.server.ts` with a prerendered `src/routes/+page.svelte`
  that redirects as early as possible: a small inline script in `<svelte:head>` reads
  the `locale` cookie, else `navigator.languages`, and calls `location.replace()`.
  Reuse `detectLocale()` and `LOCALE_COOKIE` from `src/lib/utils/locale.ts` (the inline
  script cannot import them: keep it a few lines, with a test that it agrees with
  `detectLocale()`).
- Without JavaScript, the page shows two links, to `/fr` and `/en`.
- It keeps `<link rel="alternate" hreflang="x-default" href="/">` and the
  `hreflang` links to both locales, so search engines still find both pages.

### 4. Server code to remove

- `src/routes/+page.server.ts` (replaced in step 3).
- In `src/hooks.server.ts`: `Sentry.init` and `sentryHandle()` serve no purpose at build
  time; keep `googleTagHandle` and `langHandle`. Keep `handleErrorWithSentry` out too:
  a prerender error fails the build, which is what we want.
- Check that the Sentry Vite plugin (`sentrySvelteKit` in `vite.config.ts`) accepts a
  static adapter; if it insists on server instrumentation, turn that part off
  (`autoInstrument: false`) and keep the source map upload.

### 5. Service worker

- `src/service-worker/index.ts` precaches `/fr` and `/en`: with `adapter-static` they
  are `fr.html` and `en.html`, served at `/fr` and `/en` by the web server (step 6),
  so nothing changes, but check offline mode after the switch.

### 6. Web server and deploy

The site stays on the self-managed VM, behind its nginx, which serves the files itself
instead of proxying to the container.

- CI builds once on a tag (`APP_VERSION` from the tag, as now, and `SENTRY_AUTH_TOKEN`
  for the source maps), then copies `build/` to the VM with `rsync` over SSH (the
  existing `SSH_PRIVATE_KEY` secret) into `releases/<tag>/`, and switches a `current`
  symlink to it (`ln -sfn`, atomic). A failed copy never leaves a half-deployed site,
  and a rollback is a symlink change. Keep the last few releases, delete the older ones.
- The nginx configuration goes in the repo (`deploy/nginx/universe-timeline.conf`), to
  be copied into nginx by hand; the deploy does not touch nginx. Roughly:

```nginx
# The locale of `/`: the cookie the selector sets, else the browser's language
map $cookie_locale $cookie_lang {
	~^(fr|en)$ $cookie_locale;
	default "";
}
# The first of its languages that is fr or en, as detectLocale() does
map $http_accept_language $header_lang {
	"~*^(?:[^,]*,)*?\s*(?<lang>fr|en)" $lang;
	default en;
}
map $cookie_lang $root_lang {
	"" $header_lang;
	default $cookie_lang;
}

server {
	server_name universe-timeline.adriencarpentier.com;
	root /srv/universe-timeline/current;
	# (listen, TLS: as today)

	gzip on;
	gzip_types text/css application/javascript application/json image/svg+xml
		application/manifest+json application/octet-stream;
	# brotli on; brotli_types …; if the module is installed

	location = / {
		add_header Vary "Cookie, Accept-Language" always;
		add_header Cache-Control "no-store" always;
		return 307 /$root_lang;
	}

	location /_app/immutable/ {
		add_header Cache-Control "public, max-age=31536000, immutable";
	}

	# A `types` block replaces the whole MIME list, so only here
	location ~ \.jsonc$ {
		types { }
		default_type application/json;
		add_header Cache-Control "no-cache";
	}

	location /images/ {
		add_header Cache-Control "public, max-age=604800";
	}

	location / {
		add_header Cache-Control "no-cache";
		try_files $uri $uri.html $uri/index.html =404;
	}

	error_page 404 /404.html;
}
```

  Like `detectLocale()`, the `Accept-Language` map takes the first language of the list
  that is French or English (`de-DE,fr;q=0.9` → `fr`), and the `q` weights are
  ignored. Check it gives the same locale as `detectLocale()` for the cases in
  `locale.test.ts` (`curl -H "Accept-Language: …"`), with and without the cookie.
- With the redirect in nginx, the page of step 3 is only a fallback (`bun run preview`,
  another host); keep it, it is small.
- CI's smoke test becomes `curl -fsSL` on `/`, `/fr` and `/en` of the production site
  after the switch, and switches the symlink back if it fails.

### 7. Files to delete or update

- Delete `Dockerfile`, `.dockerignore`, `docker-compose.yaml` (its `db`/`api` entries
  are placeholders only) and the CI's `build` (image) job.
- On the VM: stop and remove the container and the ghcr.io image once nginx serves the
  static site, and drop the `proxy_pass` to `127.0.0.1:3000`.
- Update `README.md` (Docker section, build), `AGENTS.md` (adapter, ports 3000/5173,
  Docker, the release section) and `.env.example` if a variable goes away.

## Checks before release

- `bun run check`, `bunx biome check src`, `bun test`, `bun run build`; `build/` holds
  `index.html`, `fr.html`, `en.html`, `404.html`.
- `bun run preview`, then: `/` sends to the right locale with and without the cookie;
  `/fr?at=…&zoom=…&event=…` opens the card; `/fr/event/<id>` carries that event's
  Open Graph tags in its HTML (`curl`) and opens its card; `/de` shows the 404; `<html lang>` is right
  on both pages; the `hreflang` links carry the production origin.
- No Google tag in a non-production build, present in a production one.
- Offline mode of the installed app, after one visit.
- Sentry receives a browser error from a production build, tagged with the release.

