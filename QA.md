# qr QA plan

Status: pending. No runtime checks have run. Run P0 before P1 and P2. Use the
repository root and an isolated instance of `qr`. Record the tested revision,
date, tool versions and origin in `docs/qa/run.txt`. Follow the setup
instructions in README.md once available. Stop only services started for this
run. Use two separate browser profiles with different issuer accounts, A and B.
Never save credentials, session cookies, tokens or Wi-Fi passwords as evidence.
For each case save the specified artifact under `docs/qa/<case ID>/`.

## Accounts and dynamic codes

- [ ] QA-001 P0 — Sign-in. With account A signed out, (1) visit
      `/auth/authorize`, (2) sign in at `auth.yopem.com`, (3) return to `qr` and
      reload. Expect a session for A and no tokens in the return URL, page or
      browser storage. Save a redacted redirect sequence. Sign out. Status:
      pending.
- [ ] QA-002 P0 — Callback integrity. Without starting sign-in, (1) open
      `/auth/callback?code=invalid&state=invalid`, (2) open `/api/codes`. Expect
      rejection and no authenticated session. Save status codes. No records to
      remove. Status: pending.
- [ ] QA-003 P0 — Ownership. As A create `QA owner` for `https://example.com/a`.
      (1) List codes as B, (2) try to edit and delete A's ID as B, (3) visit the
      public link. Expect no listing for B, rejected writes, and original
      destination unchanged. Save sanitized responses. Remove A's code as A.
      Status: pending.
- [ ] QA-004 P0 — Cross-site mutation. With A signed in, (1) submit a create
      request from an unrelated origin for `QA forged` and
      `https://example.com/b`, (2) inspect A's list. Expect no saved code. Save
      the rejected request status without headers containing secrets. Remove any
      unexpected record. Status: pending.
- [ ] QA-005 P0 — Unsafe destinations. As A, (1) try to create `QA unsafe` for
      `javascript:alert(1)` through the API, (2) list codes. Expect rejection
      and no stored destination. Save sanitized response. No cleanup expected.
      Status: pending.
- [ ] QA-006 P1 — Stable link and count. As A, (1) create `QA redirect` for
      `https://example.com/first`, (2) visit its public link, (3) change target
      to `https://example.com/second`, (4) visit the same link, (5) reload
      analytics. Expect redirects to the respective URLs, two new scans and no
      visitor identifiers in the report. Save redacted redirect headers and
      count. Delete the code. Status: pending.
- [ ] QA-007 P1 — Deletion. As A create `QA delete` for
      `https://example.com/delete`; (1) delete it, (2) visit its former public
      link. Expect no redirect and no list entry after reload. Save response
      status. No further cleanup. Status: pending.

## Static editor and exports

- [ ] QA-008 P1 — URL formats. Without signing in, (1) enter
      `https://example.com/a?x=1&y=2`, (2) export an image, (3) decode with an
      independent reader. Expect the exact URL, including both query fields.
      Repeat for each offered URL format using non-personal example values. Save
      decoded sample values. Delete exports. Status: pending.
- [ ] QA-009 P0 — Private Wi-Fi payload. Use a disposable WPA network named
      `QR;guest` and a synthetic password. (1) Open the network panel, (2)
      create and export its Wi-Fi QR, (3) decode locally. Expect original SSID
      and password, correct escaping, and no transmission or server persistence
      of either field. Record only network request paths and pass/fail. Delete
      exports and close the tab. Status: pending.
- [ ] QA-010 P1 — Contact. (1) Enter `Ada Example`, `ada@example.com` and
      `+12025550123` in the contact form, (2) export and scan. Expect one
      importable contact with the original fields. Save sanitized reader output.
      Discard the contact and delete the export. Status: pending.
- [ ] QA-011 P1 — Branding and file formats. (1) Generate
      `https://example.com/brand`, (2) set foreground to `#112233` and
      background to `#ffffff`, (3) apply supported branding, (4) download PNG
      and SVG. Expect distinct valid file formats, chosen appearance and
      identical decoded URL. Save sample files and decoded values. Reset editor
      settings. Status: pending.
- [ ] QA-012 P2 — Offline fallback. In a clean profile (1) load the studio
      online, (2) wait for the service worker, (3) disconnect and navigate.
      Expect the documented offline page and no cached private API or account
      data. Save a sanitized cache inventory. Clear site data and reconnect.
      Status: pending.

## Deployment and same-origin routing

Use the commands in `README.md` from the repository root. Use a local test
installation and a separate HTTPS preview with DNS, free ports 80/443, an
approved callback, and isolated PostgreSQL. Use only preview credentials and
store sanitized evidence in `docs/qa/<case ID>/`. Do not run builds, migrations,
or deployment until the target and QA scope have approval.

- [ ] **QR-DEPLOY-01 (P0): Production routing and isolation.** Purpose: keep
      Axum and SSR private and preserve the HTTPS public origin. Prerequisites:
      preview stack with migrations applied. Inputs: `/`, `/health`, `/ready`,
      `/openapi.json`, `/api/codes`, `/api/missing`, `/auth/authorize`, and
      `/r/missing`. Steps: (1) Request `/` over HTTP and HTTPS with `curl -i`.
      (2) Request the other paths anonymously over HTTPS without following
      redirects. Repeat authorization with `curl -i -H 'X-Real-IP: invalid'`.
      (3) Run
      `docker compose --env-file .env.production -f compose.production.yaml ps`.
      Expected: HTTP redirects to HTTPS; `/` returns SSR HTML; health and
      readiness return 200; OpenAPI returns JSON; code list returns 401; missing
      API and redirect paths return 404, not SSR HTML. Authorization redirects
      to the issuer with the HTTPS preview `/auth/callback` even with the
      supplied header; only Caddy publishes ports. Caddy sends API requests to
      `api:18002` and web requests to `web:13002`. Evidence: `routing.txt` with
      statuses, content types, sanitized redirect scheme/host/path and published
      ports. Cleanup: stop only the preview stack; preserve its volumes until
      the operator confirms removal. Status: pending.
- [ ] **QR-DEPLOY-02 (P1): Local browser origin.** Purpose: verify the
      Vite/Nitro dev proxy reaches the API without CORS or client access to the
      API port. Prerequisites: local setup from README, migrated isolated
      database, and issuer callback approval for localhost. Inputs: `/health`,
      `/api/codes`, account A, `Proxy QA`, and `https://example.org/proxy`.
      Steps: (1) Request `/health` and `/api/codes` at `http://localhost:13002`
      while signed out. (2) Sign in from the studio and create the named dynamic
      code. (3) Open its `/r/` link without following the redirect. Expected:
      health 200 and anonymous list 401; sign-in returns to localhost:13002;
      create succeeds with a same-origin request; link returns a 307 to the
      input URL. No browser API requests use port 18002. Evidence:
      `dev-proxy.txt` with sanitized statuses, request origins and redirect
      destination. Cleanup: delete the code and stop only processes started for
      this case. Status: pending.

- [ ] **QR-DEPLOY-03 (P1): Build and serve the browser assets.** Purpose: verify
      the pinned Bun build, Nitro output, static files and worker headers.
      Prerequisites: approved preview build and the README's clean Linux amd64
      context. Inputs: preview `/`, `/sw.js`, and one JavaScript asset URL from
      the HTML. Steps: (1) Build both images with the README command. (2) Start
      the migrated preview stack. (3) Request the three URLs with `curl -i`.
      Expected: both builds succeed; HTML and JavaScript return 200 with the
      correct content types; `/sw.js` returns JavaScript,
      `Cache-Control: no-cache`, and `Service-Worker-Allowed: /`. Evidence:
      `build-and-assets.txt` with successful build steps, statuses and headers.
      Cleanup: same as QR-DEPLOY-01. Status: pending.

- [ ] **QR-DEPLOY-04 (P1): Rootless PostgreSQL restart.** Purpose: check that
      local Podman uses a private port and retains the database volume.
      Prerequisites: rootless Podman with `podman-compose` 1.6.0, the local
      setup in `README.md`, and an isolated QR database that no app is using.
      Inputs: `DATABASE_URL` for the isolated `qr` database on loopback
      port 5433. Steps from the repository root: (1) Run the Podman start and
      status commands in `README.md`; record the container ID and volume name.
      (2) Run the documented Podman stop and start commands. (3) Repeat the
      status and readiness commands. Expected: PostgreSQL accepts connections,
      only `127.0.0.1:5433` is published, and the same container and named
      volume remain. Evidence: `postgres-restart.txt` with status, port,
      container ID, volume name, and readiness output. Do not record
      credentials. Cleanup: stop only the QR database started for this case;
      keep the volume. Status: pending.

- [x] **QR-DEPLOY-05 (P0): Reject unsafe bootstrap URLs.** Purpose: prevent
      local bootstrap from using an external database URL or incomplete
      credentials. Prerequisites: pinned Bun and a rootless Podman test host.
      Inputs: empty URL, `postgresql://qr:example@192.0.2.1:5433/qr`, and
      `postgresql://qr@127.0.0.1:5433/qr`. Steps from the repository root: (1)
      Record container IDs with `podman ps -a --format '{{.ID}}'`. (2) Run
      `DATABASE_URL='<input>' bun run db:local` for each input. (3) Repeat the
      container ID listing. Expected: each run exits nonzero with a generic
      `DATABASE_URL` error and no credential values; container IDs do not
      change. Evidence: `docs/qa/deploy/postgres-invalid.txt` records all three
      nonzero exits and matching container IDs. Cleanup: none. Status: passed.

Deployment coverage: production HTTPS, path routing and service exposure
(QR-DEPLOY-01); development path routing, cookies and write Origin
(QR-DEPLOY-02); image compatibility, SSR, and static assets (QR-DEPLOY-03);
rootless PostgreSQL setup and restart (QR-DEPLOY-04); bootstrap URL validation
(QR-DEPLOY-05). QA-001–007 cover application behavior; QA-012 covers offline
behavior. No live release or rollback is part of this preview plan.

Coverage: authentication QA-001–002; ownership and CSRF QA-003–004; URL safety
QA-005; dynamic codes and analytics QA-006–007; URL formats QA-008; Wi-Fi
QA-009; vCard QA-010; colors, branding and exports QA-011; PWA QA-012. Reconcile
exact controls, public formats, HTTP statuses, prerequisites and deployment
checks with the finished implementation before QA execution.

## Web workspace and document shell

Status: pending. Run only on approval. From root, use Bun
`1.4.6-canary.1+3f3202e42` and a separate browser profile. Use
`http://localhost:13002` for development and a local HTTPS proxy with a trusted
certificate for production checks. Use `bun install --frozen-lockfile`. Save
sanitized evidence in ignored `docs/qa/web/`. Stop only processes started for
this pass. Clear storage and unregister the worker on the QA origin after use.

- [ ] **QR-SHELL-01 (P1): Build and document.** Purpose: verify Bun SSR, CSS
      extraction, and accessible shell. Prerequisites: shared setup and editor
      route. Inputs: `/` and `/missing-qa-page`. Steps: (1) Run `bun run build`
      and `bun run --filter @qr/web start` from root; set `PUBLIC_ORIGIN` to the
      QA HTTPS origin before building. (2) Open both paths in Playwriter;
      inspect console and HTML response. (3) On `/`, use Tab, then Enter on the
      skip link. Expected: SSR sends page content, styles apply during
      hydration, missing route shows a 404 and a home link, and skip link moves
      focus to main. Evidence: `01-shell.txt` and `01-focus.png`. Cleanup:
      shared. Status: pending.
- [ ] **QR-SHELL-02 (P1): Install, offline, and update.** Purpose: verify PWA
      manifest, navigation fallback, and user-controlled updates. Prerequisites:
      01 and an empty QA browser profile. Inputs: `/`, `/manifest.webmanifest`,
      `/sw.js`. Steps: (1) Open `/` online; inspect the manifest, install
      status, and worker response headers. (2) After the worker controls the
      tab, go offline and reload. (3) Go online, build a second revision with a
      changed public asset, restart SSR, then reload and accept the update
      prompt. Expected: 192/512 and maskable icons load; worker has `no-cache`
      and root scope; offline page loads; update waits for consent and removes
      old caches. Evidence: `02-pwa.txt` and `02-offline.png`. Cleanup: shared.
      Status: pending.
- [ ] **QR-SHELL-03 (P0): Backend routing and cache exclusion.** Purpose: keep
      API and protected responses out of frontend and precache. Prerequisites:
      isolated Axum from QR-API-01, dev origin, then 01 with same-origin proxy.
      Inputs: `/health`, `/api/unknown`, `/auth/unknown`, `/r/qa-missing`,
      `/openapi.json`. Steps: (1) Request each path through the web origin with
      `curl -i`. (2) Inspect production Cache Storage after the requests. (3) Go
      offline and repeat as browser navigations. Expected: `/health` returns
      200, backend paths never return SSR or offline HTML, and none enter Cache
      Storage. Evidence: `03-backend.txt` and `03-cache.png`. Cleanup: shared.
      Status: pending.
- [ ] **QR-SHELL-04 (P0): Analytics consent and privacy.** Purpose: block GA
      until consent and exclude user input from both providers. Prerequisites:
      01, isolated GA and Umami properties and their public env values. Inputs:
      `/?qa=private-marker` and QR content `example-private-text`. Steps: (1)
      With analytics disabled, open the URL. (2) Rebuild with analytics enabled;
      open it in a clean profile and edit the QR input. (3) Select analytics
      opt-in, reload, then opt out and reload. Expected: no provider requests in
      step 1; only Umami before opt-in; GA after opt-in; GA stops after opt-out;
      neither provider receives the query marker or QR text. Evidence:
      `04-analytics.txt` with sanitized request-field names and counts. Cleanup:
      shared. Status: pending.
- [ ] **QR-SHELL-05 (P2): Search metadata.** Purpose: index only the production
      public page. Prerequisites: dev origin and 01. Inputs: `/`, `/robots.txt`,
      `/sitemap.xml`, `/missing-qa-page`. Steps: (1) Use `curl -i` for each path
      on both origins. (2) Inspect HTML title, description, canonical, Open
      Graph, and Twitter tags on `/`. Expected: production sitemap lists only
      the canonical home URL; development excludes crawlers and has no
      canonical; unknown paths are not indexed. Evidence: `05-discovery.txt`.
      Cleanup: shared. Status: pending.

Coverage: build and accessibility 01; install and recovery 02; proxy and cache
isolation 03; analytics consent and privacy 04; SEO 05. Editor input and API
data workflows have separate cases. Payments are not used by this shell.

## Login and dashboard integration

Use the pinned tools and repository-root commands in `README.md`. Use a local
Vite/Nitro origin, then an approved isolated HTTPS Caddy preview of the same
revision. Use Playwriter with a clean QA profile and an approved issuer test
account for signed-in steps. Use only isolated analytics properties. Save
sanitized evidence under `docs/qa/<case ID>/`. Do not save credentials, redirect
queries from the issuer, or cookie values. Run P0 cases first.

- [ ] **QR-ROUTES-01 (P0): Same-origin route split.** Purpose: check the
      frontend and Axum boundary in dev and built SSR behind Caddy.
      Prerequisites: QR-DEPLOY-01 and QR-DEPLOY-02 setup; both routes present.
      Inputs: `/auth/login`, `/dashboard`, `/api/codes`, `/api/qa-missing`,
      `/auth/authorize?return_to=%2Fdashboard`, `/health`. Steps: (1) From root,
      use `curl` without redirect following on each origin and path. (2) Follow
      the anonymous dashboard redirect in Playwriter and sign in with the test
      account. (3) Reload `/dashboard` and inspect same-origin requests.
      Expected: login returns SSR HTML (200); dashboard returns a web shell
      (200) with no account data. On hydration it sends signed-out users to
      login and shows saved codes to signed-in users. Axum returns 401 for
      anonymous `/api/codes`, a JSON 404 for the missing API path, 303 to the
      issuer for authorize, and 200 for health. The issuer callback uses the
      browser origin. Dashboard API requests do not use a separate origin.
      Evidence: `routing.txt` with statuses, content types, and redirect paths.
      Cleanup: sign out and stop only services started for this case. Status:
      pending.
- [ ] **QR-ROUTES-02 (P0): Private HTML stays out of caches.** Purpose: prevent
      offline disclosure of signed-in HTML. Prerequisites: QR-SHELL-02 setup and
      an approved issuer test account. Inputs: `/auth/login`, `/dashboard`,
      `/api/codes`, and `/auth/`. Steps: (1) Load `/` online and wait for the
      worker to control the page. (2) In the QA profile, visit the login page
      while signed out, then sign in and reload the dashboard. Inspect response
      headers and Cache Storage in Playwriter. (3) Go offline and reload
      `/dashboard`. Expected: login and dashboard navigation responses have
      `Cache-Control: no-store`. No cache contains any input route or its
      response. Offline reload does not show signed-in HTML or account data; the
      public offline fallback can appear. Evidence: `cache.txt` with header and
      cache key summaries, and `offline.png`. Cleanup: go online, sign out, and
      remove only the QA profile's site data. Status: pending.
- [ ] **QR-ROUTES-03 (P0): Analytics stays on the studio.** Purpose: exclude
      login and dashboard paths, queries, and referrers from provider requests.
      Prerequisites: preview build with both isolated providers enabled and
      QR-SHELL-04 consent setup. Inputs: `/auth/login?qa=qa-login-marker`,
      `/dashboard?qa=qa-dashboard-marker`, and `/`. Steps: (1) Grant GA consent
      on `/`. (2) Direct-load login while signed out and dashboard while signed
      in; check the Network panel in Playwriter. (3) Use in-app links from the
      studio to the two routes and back; inspect provider request fields.
      Expected: direct private loads do not load either provider. In-app private
      visits send no page view. Studio page views contain only `/` (or its
      absolute URL), the public title, and an empty referrer. No provider
      request includes a private path, a marker, or an account value. Evidence:
      `analytics.txt` with sanitized field names and counts. Cleanup: sign out
      and clear analytics consent in the QA profile. Status: pending.
- [ ] **QR-ROUTES-04 (P1): Search discovery.** Purpose: keep sign-in and the
      dashboard out of search while retaining studio discovery. Prerequisites:
      local dev and isolated HTTPS preview with both routes. Inputs: `/`,
      `/auth/login`, `/dashboard`, `/robots.txt`, and `/sitemap.xml`. Steps: (1)
      From root, use `curl` without redirect following on both origins and
      inspect the login and dashboard responses. (2) As the preview test
      account, inspect the dashboard title after hydration in Playwriter. (3)
      Read both discovery files on each origin. Expected: login and dashboard
      emit `X-Robots-Tag: noindex, nofollow` and `Referrer-Policy: no-referrer`;
      rendered pages have distinct titles and no canonical link to the studio.
      The HTTPS sitemap lists only `/`; HTTPS robots permits crawlers to read
      `noindex`. Dev robots disallows all, and the dev sitemap has no URLs.
      Evidence: `discovery.txt` with headers, titles, and discovery bodies.
      Cleanup: sign out. Status: pending.

- [ ] **QR-ROUTES-05 (P0): Exact callback destination.** Purpose: allow the
      dashboard return without widening OAuth redirects. Prerequisites:
      QR-ROUTES-01 origins and the approved issuer test account. Inputs: the
      `return_to` query values `%2Fdashboard`, `%2F%2Fexample.org`,
      `%2Fdashboard%3Fx%3D1`, and duplicate `return_to=%2Fdashboard` keys.
      Steps: (1) From root, use `curl` on `/auth/authorize` with each input,
      without following redirects or storing cookies. (2) In Playwriter, use the
      `/auth/login` sign-in control and complete issuer sign-in. Expected: the
      exact dashboard value returns 303 to the issuer; all other listed inputs
      return 400 with no redirect or auth cookie. The real callback returns to
      the same-origin `/dashboard` after validation and sets a session cookie.
      Evidence: `callback.txt` with statuses, redirect paths, and cookie
      presence only. Cleanup: sign out. Status: pending.

Coverage: proxy and session boundary QR-ROUTES-01; PWA and HTTP cache isolation
QR-ROUTES-02; analytics privacy QR-ROUTES-03; metadata and robots QR-ROUTES-04;
exact callback destination QR-ROUTES-05. Payments, schema changes, and new
background work do not apply.

## Rust API and dynamic codes

Run only with approval on isolated PostgreSQL. Use Rust 1.97.1, `curl` and setup
in `README.md` from repository root. Set `PUBLIC_ORIGIN` to
`http://localhost:13002` and `API_BIND` to `127.0.0.1:18002`. Use two issuer
test accounts, A and B, and a fresh `AUTH_SESSION_KEY`. Use the public origin
for all requests. Save sanitized evidence under `docs/qa/backend/`; omit OAuth
codes, tokens, cookie values and secrets. Stop only processes started for QA and
remove only isolated data on completion. Run 01 first, then P0 before P1.

- [ ] **QR-API-01 (P1): Migration and readiness.** Purpose: verify migration
      history and health. Prerequisites: isolated empty PostgreSQL. Inputs:
      isolated `DATABASE_URL`. Steps: (1) Run
      `cargo run --locked -p     qr-migration -- up` twice from root. (2) Start
      `cargo run --locked -p     qr-server` and the web proxy from root. (3)
      Request `/health` and `/ready` with `curl -i`. Expected: the second
      migration applies nothing; both endpoints return 200. Evidence:
      `01-setup.txt`, migration and HTTP output. Cleanup: shared. Status:
      pending.
- [ ] **QR-API-02 (P0): OpenAuth and logout.** Purpose: verify callback, one-use
      state, return allowlist, and session invalidation. Prerequisites: 01 and
      issuer approval for the exact callback. Inputs: account A,
      `/auth/authorize?return_to=%2F%3Fmode%3Ddynamic` and
      `/auth/authorize?return_to=%2F%2Fexample.org`. Steps: (1) Open the first
      route and sign in. (2) Request `/api/codes`; replay the completed callback
      locally without saving its URL. (3) Open the second authorize URL. (4)
      POST `/auth/logout` from the public origin and request `/api/codes` again.
      Expected: Google and PKCE S256; success returns to `/?mode=dynamic` and
      sets host-only HttpOnly SameSite=Lax cookies; replay and unsafe target
      give 400; logout gives 204 and clears the cookie; list gives 401.
      Evidence: `02-auth.txt`, statuses and cookie attribute names only.
      Cleanup: shared. Status: pending.
- [ ] **QR-API-03 (P0): Ownership.** Purpose: protect private codes.
      Prerequisites: 01 and separate sessions for A and B. Inputs: create as A
      with `{"name":"Private QA","url":"https://example.org/qa"}`. Steps: (1)
      From B, list, PATCH A's returned ID with the same JSON, and DELETE that
      ID. (2) From A, list. Expected: B's list excludes the ID; writes give 404;
      A retains the unchanged code. Evidence: `03-isolation.txt`, statuses and
      synthetic rows. Cleanup: delete as A. Status: pending.
- [ ] **QR-API-04 (P0): Write origin.** Purpose: prevent cross-origin writes.
      Prerequisites: 01 and a local cookie jar for A. Inputs: JSON
      `{"name":"Origin QA","url":"https://example.org/origin"}`. Steps: (1) POST
      `/api/codes` with the cookie and `Content-Type: application/json` using
      `curl`, once with no Origin, once with `Origin: https://example.org`, and
      once with two Origin headers. (2) List as A. Expected: all writes give 403
      and no row is stored. Evidence: `04-csrf.txt`, statuses and list. Cleanup:
      delete the cookie jar; shared. Status: pending.
- [ ] **QR-API-05 (P1): Edit, scans, and delete.** Purpose: verify atomic
      counts, stable IDs and immediate redirects. Prerequisites: 01 and A's
      session. Inputs: create
      `{"name":"Scan QA","url":"https://example.org/first"}` then update to
      `{"name":"Scan QA edited","url":"https://example.org/second"}`. Steps: (1)
      POST `/api/codes` with matching Origin and record ID. (2) Without cookies,
      use `curl -I` for one HEAD and `curl -i` for 16 parallel GETs to `/r/{id}`
      without following redirects. (3) List, PATCH with matching Origin, and
      scan again. (4) DELETE with matching Origin and retry GET. Expected:
      create gives 201 and scans 0; all redirects give 307 and
      `Cache-Control: no-store`; HEAD does not count; list gives scans 16; PATCH
      gives 200 and preserves scans; next scan uses second URL; DELETE gives 204
      and final GET gives 404. Evidence: `05-scans.txt`, statuses, Locations and
      counts. Cleanup: remove code if needed. Status: pending.
- [ ] **QR-API-06 (P1): Validation and OpenAPI.** Purpose: verify boundary
      responses and specification. Prerequisites: 01 and A's session. Inputs:
      missing `name`, whitespace-only name, a 121-character name,
      `javascript:alert(1)` as URL, a URL with credentials, malformed JSON,
      unknown field, and valid `Café 東京` with `https://example.org/`. Steps:
      (1) POST each input with matching Origin. (2) List and request
      `/api/unknown` and `/openapi.json`. (3) Run
      `cargo run --locked -p     qr-server --bin export-openapi` from root;
      compare parsed JSON with the served specification. Expected: invalid
      inputs give 400 and no writes; valid input returns 201 with `id`, `name`,
      `url`, `scans`; unknown path gives 404 JSON; both specifications agree and
      include cookie and Origin requirements. Evidence: `06-contract.txt`,
      statuses and comparison. Cleanup: delete Unicode row. Status: pending.
- [ ] **QR-API-07 (P0): Refresh and revocation.** Purpose: verify rotation and
      rejection of an invalid refresh grant. Prerequisites: 01 and an issuer
      operator who can revoke a test grant and confirm access expiry. Inputs:
      test session A. Steps: (1) Sign in and wait for access expiry. (2) In
      parallel, make two authenticated GETs to `/api/codes`. (3) Revoke the
      grant, wait for next access expiry, and repeat the list. Expected: both
      first requests give 200; after revocation requests give 401 and no code
      data. Evidence: `07-refresh.txt`, times and statuses only. Cleanup:
      shared. Status: pending; requires test-grant support.

Coverage: setup 01; auth and isolation 02–04, 07; codes and API 03–06;
concurrency 05 and 07. QA-001–007 cover the related product workflows. PWA,
payments, client analytics, and UI accessibility are outside the Rust API scope.
Builds, database changes, endpoint probes, browser checks, and deploys need
separate approval.

### Editor-specific checks

Setup: isolated web and Axum services on the configured same-origin web URL,
with `/api`, `/auth` and `/r` forwarded to Axum. Use QA.md backend setup for
isolated PostgreSQL and test accounts A and B. Work from the repository root.
Save sanitized evidence under ignored `docs/qa/qr-editor/`. Do not save real
contact details, Wi-Fi credentials or session data. Run P0 first. Build and
browser/HTTP work require QA approval.

- [ ] QR-EDITOR-01 (P0), local payload and privacy. Inputs: URL
      `https://example.org/qr`, text `Café 東京\nQR`, Email `qa@example.org`,
      Phone `+12025550123`, SMS to that number with `Café & tea`, Wi-Fi `QA;net`
      with test password `pa:ss`, and contact `QA, Example` with that phone and
      email. Open `/`, select each kind, enter its values and press Generate QR.
      Decode each saved image independently. Expect exact text or the
      corresponding escaped standard payload. After the page loads, network
      activity must not include local payloads or require API access. Save
      `01-payloads.txt` with synthetic decoded values and observed request
      paths. Remove local downloads.
- [ ] QR-EDITOR-02 (P1), validation and exports. At `/`, submit an empty text,
      `javascript:alert(1)` as a website, and an over-limit local payload.
      Expect field or capacity feedback, no incorrect download, and focus on the
      first invalid field for field errors. Generate `https://example.org/qr`,
      set dark `#17304A`, light `#FFFFFF`, and label `Example & Co`; download
      SVG and PNG. Decode both and compare the payload and label; check the
      four-module quiet zone. Set equal colors and confirm downloads are
      unavailable until corrected. Save `02-exports.txt` and synthetic SVG/PNG.
      Remove local downloads.
- [ ] QR-EDITOR-03 (P0), private management. In a signed-out browser open `/`
      and choose Dynamic codes. Expect a sign-in action and no list or write
      controls. Sign in as A; create `Private QR QA` pointing to
      `https://example.org/qr`. Open the editor as B in a separate profile.
      Expect A's row is not present; the browser cannot edit or delete it. Check
      backend isolation in QR-API-03. Save `03-isolation.txt` with observed UI
      states, no cookies. Delete as A.
- [ ] QR-EDITOR-04 (P1), dynamic identity and counts. As A open Dynamic codes;
      create `Scan QA` at `https://example.org/first`. Expect 0 scans and a QR
      that decodes to the web origin `/r/{id}`. Copy its scan URL without
      opening it and confirm the count stays at 0. Open it once in a signed-out
      profile; expect the first destination. Refresh counts, expect 1. Edit the
      destination to `https://example.org/second`; decode a new export and
      compare to the first. Reopen the scan URL; expect the second destination,
      then 2 after refresh. Cancel deletion, confirm the row remains, then
      confirm deletion. Expect the row and preview to clear and the previous
      scan URL to return 404. Save `04-lifecycle.txt` with scan URLs, counts,
      and destinations. Delete any row left behind.
- [ ] QR-EDITOR-05 (P1), network failure and navigation. As A open Dynamic codes
      with API/network unavailable. Expect retry feedback, not an empty list or
      sign-in error. Restore connectivity and press Refresh codes. Enter an
      invalid destination and confirm no write; interrupt a valid write and
      verify the UI reports failure without automatic write retries. Refresh to
      reconcile before repeating. At a 320 CSS pixel viewport and 200% zoom,
      navigate both editor modes by keyboard; check labels, focus, form errors,
      status messages and no horizontal page overflow. Save `05-recovery.txt`
      and sanitized screenshots. Restore network, zoom and viewport; delete QA
      data if a write reached Axum.

- [x] QR-EDITOR-06 (P1), keyboard content selection. Passed on 2026-11-28 with
      the form control changes in this revision and Chrome on local Vite
      (`http://localhost:3030`). Enter, arrow keys, Space, Escape, and Tab
      worked. The draft stayed intact, and changing type cleared the preview.
  - **Purpose:** Confirm the Yopem UI Select changes content type only on
    selection. Confirm keyboard focus and local drafts survive these changes.
  - **Prerequisites:** Run the current web source in an isolated local browser
    tab. From `apps/web`, run `bun run dev --port 3030 --strictPort` when no
    development server is running. Open `/`. No account or stored data is
    needed.
  - **Inputs:** `https://example.org/qr`, `QR keyboard draft`.
  - **Steps:** 1. Tab to Content type. Press Enter, ArrowDown, and Enter to
    choose Text. 2. Tab to the text field and enter the draft. 3. Return to
    Content type. Open it with Space, highlight another choice, then press
    Escape. 4. Use the keyboard to choose URL. Enter the URL and activate
    Generate QR. 5. Choose Text again with the keyboard.
  - **Expected:** The trigger has the name Content type. It opens a list of
    seven options, returns focus on close, and keeps Text on Escape. The QR
    preview appears for the URL, then clears when the type changes. The text
    area still has the draft.
  - **Evidence:** Save observed values, focus, and preview states in
    `docs/qa/qr-editor/06-keyboard-select.txt`.
  - **Cleanup:** Close the isolated tab. Stop only the server for this case.
    There are no downloads or records to delete.
- [ ] QR-EDITOR-07 (P1), form field validation. Pending.
  - **Purpose:** Confirm Yopem UI fields keep TanStack validation, accessible
    error text, and first-invalid focus in both editors.
  - **Prerequisites:** Use the setup above. Use account A only for the dynamic
    editor. Start with a fresh local editor and a new dynamic code form.
  - **Inputs:** Empty text, empty code name, `not-a-url`, `Field QA`.
  - **Steps:** 1. Choose Text and activate Generate QR with the field empty. 2.
    Enter `Field QA` and generate again. 3. In Dynamic codes, open New code,
    leave Code name empty, enter `not-a-url` in Destination URL, and activate
    Create code. 4. Fill Code name and activate Create code again. Cancel
    without saving.
  - **Expected:** Empty text focuses the textarea and links its visible error.
    Valid text clears its error and generates a QR. Invalid dynamic values show
    linked errors and focus Code name first, then Destination URL. The failed
    submissions do not create a code.
  - **Evidence:** Save accessible names, focus, linked error messages, and
    editor outcomes in `docs/qa/qr-editor/07-fields.txt`.
  - **Cleanup:** Cancel the form and close the isolated tab. No records should
    have been created.

Coverage: payloads/privacy 01; branding/export/validation 02; auth/isolation 03;
CRUD, redirect identity, scan counts, delete confirmation 04; recovery and
accessible layout 05; keyboard selection 06; field validation 07. PWA,
deployment and payment behavior are outside the editor change.

### Generated QR contract

- [x] **QR-CONTRACT-01 (P1): Offline generation and drift.** Passed on `07e8338`
      in a disposable local checkout with frozen dependencies. The clean check
      passed. The drift check exited 1 and kept the edit. Regeneration restored
      the exact file. Evidence: `docs/qa/qr-contract/01-drift.txt`.
  - Purpose: check that the committed browser declaration matches the Rust
    contract and that drift fails without rewriting the file.
  - Prerequisites: disposable checkout, frozen Bun dependencies, pinned Bun and
    Rust from `README.md` and `rust-toolchain.toml`, and cached locked Cargo
    dependencies. No app configuration or running services are necessary.
  - Inputs: `packages/api/src/schema.gen.d.ts`; use `// QA drift` as the edit.
  - Steps from the repository root: (1) Run `bun run openapi:generate`, then
    `bun run openapi:check`. (2) Append the edit to the declaration, then run
    `bun run openapi:check`. (3) Run `bun run openapi:generate` again.
  - Expected: step 1 passes with no Git diff. Step 2 fails with a regeneration
    instruction and leaves the edit in place. Step 3 restores the tracked bytes.
    The declaration includes list 200, create 201, edit 200, and delete 204 for
    `/api/codes` and `/api/codes/{id}`.
  - Evidence: save output, exit codes, and the final diff for the declaration to
    `docs/qa/qr-contract/01-drift.txt`. Inspect all three results.
  - Cleanup: remove the disposable checkout.
- [ ] **QR-CONTRACT-02 (P0): Same-origin browser transport.** Status: pending.
  - Purpose: verify the generated client keeps dynamic QR data on the web origin
    and does not reuse cached responses or retry writes.
  - Prerequisites: editor setup above, isolated account A, and browser Network
    tools on `http://localhost:13002`. Run this case before QR-CONTRACT-01.
  - Inputs: name `Contract QA`, destination `https://example.org/first`, then
    `https://example.org/second`.
  - Steps: (1) Sign in, open Dynamic codes at `/?mode=dynamic`, and create,
    update, refresh, and delete the record. (2) Select a slow network profile
    and leave Dynamic codes while a list request is in flight. (3) With an
    isolated proxy that can delay API responses, delay a list response for more
    than 30 seconds and keep Dynamic codes open.
  - Expected: same-origin list/create/edit/delete return 200/201/200/204; writes
    carry the browser's matching `Origin` and reach only Axum through the web
    origin. The list reflects edits and excludes deleted records. No `/api`
    response or `/r` redirect comes from the service-worker cache. The in-flight
    list cancels on navigation; the delayed list times out with retry feedback.
    No writes retry automatically.
  - Evidence: save statuses, request names, cache and cancellation outcomes, and
    retry UI to `docs/qa/qr-contract/02-transport.txt`. Do not save cookies,
    tokens, or raw HAR files.
  - Cleanup: delete any remaining QA code, remove the delay, and reset network
    settings.

Coverage: offline spec and type drift QR-CONTRACT-01 and QR-API-06; same-origin
transport QR-CONTRACT-02 and QR-API-04; CRUD QR-EDITOR-04; error recovery
QR-EDITOR-05. No changes to sessions, routes, or deployment configuration.

## QR workspace design

- [ ] QR-DESIGN-01 (P1, pending): Responsive local preview and export.
  - Purpose: Check the workspace, empty and generated previews, and export
    controls at their new layout boundaries.
  - Prerequisites: Local web app at `http://127.0.0.1:13002/` (or its verified
    existing development origin); browser downloads enabled. No account needed.
  - Inputs: `https://example.org/qr-workspace`; SVG and PNG exports.
  - Steps: (1) Open `/` at 1440, 1024, 820, 768, 390, and 320 CSS pixels. (2) At
    desktop and phone widths, enter the URL and select Generate QR. (3) Download
    both formats. (4) At 390 pixels, switch to Dynamic codes and back using the
    keyboard. Reload `/?mode=dynamic` without signing in.
  - Expected: No horizontal scroll or clipped controls. The local and dynamic
    panels stack in reading order on a phone. Only a generated code enables
    downloads; both files contain the displayed code. Local input remains after
    a mode switch. The direct dynamic URL shows sign-in when no session exists.
  - Evidence: Save screenshots, gate stdout, and observed interaction results in
    `docs/qa/qr-redesign/`. Note the tested origin and revision.
  - Cleanup: Remove browser downloads and close only the QA tab.
  - Partial result (2026-11-28, web development server on port 13002): Reviewed
    first-screen captures at all six widths. The layout checker found no
    horizontal overflow. Generated a QR at phone width and resized to desktop.
    Saved both downloads and verified the SVG view box and PNG dimensions.
    Keyboard mode changes preserved the input and generated QR. The new API port
    was not listening, so the dynamic sign-in check is still pending. The design
    gate reported `GATE: OPEN 23 (rounds used up)`. Its full output, layout
    report, and screenshots are in `docs/qa/qr-redesign/`.

Coverage: workspace layout and local preview, QR-DESIGN-01; authenticated QR
creation and management, QR-EDITOR-04/05. No API or persistence change.

## Long local QR content

Use the local web app on a loopback HTTP origin in Chrome. Open `/` signed out.
No API or account is required. Use only synthetic content. Save evidence under
`docs/qa/long-text/`. See `docs/qr-long-text.md` for replay instructions.

- [x] **QR-LONG-01 (P1): Single-line Input.** Passed on `31c3bb3` in Chrome 158
      on Linux at 320 and 390 CSS px, `http://127.0.0.1:13002/`, 2026-11-28. All
      28 checks passed. The 5,020-code-unit paste stayed intact. Invalid submit
      restored focus and blocked export.
  - Purpose: Check horizontal caret scrolling, paste and URL validation.
  - Prerequisites: Shared setup above. Select Website. Use widths 320 and 390.
  - Inputs: `https://example.org/` followed by 900 `a` characters; then the same
    prefix followed by 5,000 `9` characters.
  - Steps: (1) Paste the first URL into Website URL. Use End and Home to check
    caret scrolling. Press End, Left twice, then B. Verify the value. (2)
    Submit. (3) Replace the value with the second URL. Tab away, then submit.
    (4) Replace it with the first URL and submit again.
  - Expected: Input stays one line. Only its internal scroll affects the caret.
    The page and control do not widen. A valid URL enables downloads. The
    over-limit URL remains intact and gets a linked error on blur or submit.
    Invalid submit returns focus to the input and disables download. A corrected
    URL clears the error and enables download again.
  - Evidence: Save value comparisons, dimensions, focus, errors and download
    states in `docs/qa/long-text/input-integrated.json`.
  - Cleanup: Clear the synthetic clipboard value and close only the QA tab.
- [x] **QR-LONG-02 (P1): Multiline Textarea.** Passed on `31c3bb3` in Chrome 158
      on Linux at 320 and 390 CSS px, `http://127.0.0.1:13002/`, 2026-11-28. All
      48 checks passed. A long word wrapped without horizontal page scroll. The
      5,000-code-unit paste stayed intact and could not export.
  - Purpose: Check unbroken wrapping, caret edits, length and QR capacity.
  - Prerequisites: Shared setup above. Select Text. Use widths 320 and 390.
  - Inputs: 900 `w` characters, 4,096 `9` characters, 5,000 `9` characters,
    3,000 `w` characters, `Café\n東京`, and three spaces.
  - Steps: (1) Paste the 900-character word. Press Left twice, then B. Verify
    the value and submit. (2) Submit each remaining value in order. (3) Select
    SMS, enter `+12025550123`, and check an empty message and the 5,000-digit
    paste.
  - Expected: The word wraps without horizontal page or control overflow. Edits
    preserve surrounding characters and the caret. The 4,096 digits fit; the
    5,000 digits stay intact, fail validation, and cannot export. The
    3,000-letter value fails QR capacity, not field validation. Unicode and a
    newline stay intact. Whitespace-only Text fails as before. SMS permits an
    empty message and rejects the over-limit message without clipping.
  - Evidence: Save scroll dimensions, height, value comparisons, errors and
    download states in `docs/qa/long-text/textarea-integrated.json`.
  - Cleanup: Clear the synthetic clipboard value and close only the QA tab.

Coverage: Website Input and local validation QR-LONG-01; Text and SMS Textarea,
field length and QR capacity QR-LONG-02. Dynamic writes and QR image contents
remain covered by QR-EDITOR-01/02/04.

## Dedicated sign-in

Use an isolated Chrome profile and the existing local frontend at
`http://localhost:13002` with Axum on port 18002. For production routing, use an
isolated Caddy preview at its configured HTTPS origin. Save sanitized artifacts
in the ignored `docs/qa/login/` directory. Do not save cookies, OAuth state,
authorization codes, or complete issuer redirect URLs.

- [ ] **QR-LOGIN-01 (P1, pending): Standalone login and legacy redirect.**
  - Purpose: Check the Pomodoro layout and canonical route on both proxies.
  - Prerequisites: Shared sign-in setup; signed-out profile.
  - Inputs: `/auth/login`, `/auth/login/`,
    `/login?return_to=https%3A%2F%2Fexample.org`, and 1440 and 320 CSS px.
  - Steps: 1. Open each URL directly on each origin. 2. At each width, use Tab
    to reach **Log in with Yopem** without activating it.
  - Expected: `/auth/login` serves HTML. Both the trailing-slash form and the
    legacy route redirect to `/auth/login`. The legacy query is discarded. One
    centered card has a **Welcome** heading, one focusable outline action, and
    no app shell, artwork, credential fields, overflow, or `/api/codes` request.
    The canonical HTML has `no-store` and `noindex`.
  - Evidence: Save sanitized headers and desktop and phone captures in
    `01-routing.txt`, `01-desktop.png`, and `01-phone.png`.
  - Cleanup: Close the QA tab. No data to remove.

- [ ] **QR-LOGIN-02 (P0, pending): Issuer handoff and dashboard return.**
  - Purpose: Verify Axum starts OAuth and stores a session after the callback.
  - Prerequisites: Shared sign-in setup, approved local callback and QA account.
  - Inputs: `/auth/login?return_to=%2F%2Fexample.org`.
  - Steps: 1. Open the input URL signed out and activate **Log in with
    Yopem**. 2. Inspect the issuer origin and sanitized handoff. 3. Sign in on
    the issuer. 4. Reload `/dashboard`. 5. Sign out.
  - Expected: The first request is `GET /auth/authorize?return_to=%2Fdashboard`.
    Axum returns 303 to `https://auth.yopem.com` with S256 PKCE. The issuer
    returns to `/auth/callback`; Axum redirects to `/dashboard` and sets an
    HTTP-only `qr_session`. Reload keeps dashboard access. Sign-out returns to
    `/auth/login`. The input return target has no effect.
  - Evidence: Save paths, statuses, and cookie names and attributes only in
    `02-session.txt`.
  - Cleanup: Sign out the QA account and close the QA tab.

- [ ] **QR-LOGIN-03 (P0, pending): Auth requests stay on Axum.**
  - Purpose: Check proxy boundaries and rejection of invalid auth requests.
  - Prerequisites: Shared sign-in setup, curl, no session cookies.
  - Inputs: `/auth/authorize?return_to=%2F%2Fexample.org`, `/auth/callback`, and
    `/auth/missing`.
  - Steps: 1. From the repository root, use `curl -i` without `-L` to GET each
    input on each origin. 2. Check the statuses, content types, and headers.
  - Expected: The first two requests return Axum JSON 400, without issuing a
    session or redirect. Unknown auth paths return JSON 404, never login HTML.
  - Evidence: Save sanitized statuses and header names in `03-boundary.txt`.
  - Cleanup: None.

- [ ] **QR-LOGIN-04 (P2, pending): Offline navigation.**
  - Purpose: Check the existing service worker fallback on the canonical page.
  - Prerequisites: Shared sign-in setup and active preview service worker.
  - Inputs: `/auth/login` and `/auth/authorize` with browser network offline.
  - Steps: 1. Enable offline mode. 2. Open each input as a document navigation.
  - Expected: Login shows the offline fallback. The Axum path remains outside
    the fallback and does not show cached sign-in content.
  - Evidence: Save the offline views in `04-offline.txt`.
  - Cleanup: Restore network access and close the QA tab.

Coverage: layout, accessibility, alias, and proxy routing QR-LOGIN-01; issuer
and session QR-LOGIN-02; error contracts QR-LOGIN-03; service worker
QR-LOGIN-04; dashboard guard and sign-out QA-DASH-01/03. No database or API
contract changes are in scope.

## Private QR dashboard

Use the shared setup and isolated accounts A and B at `http://localhost:13002`.
Run from the repository root. Use the existing same-origin frontend, Axum,
PostgreSQL, and OpenAuth setup. Use separate browser profiles with no saved
codes. Run cases in order: P0, P1, then P2. Save artifacts only in the ignored
`docs/qa/dashboard/` directory. The release scope is browser access, owner data,
and existing QR actions. No new API, schema, payment, migration, or PWA cache
policy is in scope.

- [ ] QA-DASH-01 P0 — Private route guard. Start signed out in A. (1) Open
      `/dashboard` directly. (2) Reload and use Back/Forward. Expect
      `/auth/login` after `GET /api/codes` returns `401`. No list, totals, or
      edit controls appear before the redirect or in the dashboard HTML. Save
      the sanitized route and status sequence in `guard.txt`. No records to
      remove. Status: pending.
- [ ] QA-DASH-02 P0 — Owner isolation. In A, create `QA dash private` for
      `https://example.com/private` at `/dashboard`. In B, open `/dashboard`
      after sign-in. Expect zero saved codes and scans, no A name or URL in the
      UI or API list, and no A record change. Save both account views with only
      the synthetic test data in `owners.txt`. Delete the record in A. Status:
      pending.
- [ ] QA-DASH-03 P0 — Sign-out and expiry. In A, create `QA dash session` for
      `https://example.com/session`. Click **Sign out** on `/dashboard`. Expect
      `POST /auth/logout` to return `204`, then `/auth/login`. Use Back and open
      `/dashboard` again; expect no private data. Sign in, open two dashboard
      tabs, sign out in one, then choose **Refresh codes** in the other if it
      has not redirected on focus. Expect `401` to return the second tab to
      `/auth/login` without leaving QR data visible. Save the status and route
      sequence, with no cookie values, in `sign-out.txt`. Sign in to delete the
      record; sign out again. Status: pending.
- [ ] QA-DASH-04 P1 — Manage codes and totals. In empty A, open `/dashboard`.
      Expect zero totals and a **New code** action. Create `QA dash one` for
      `https://example.com/first` and `QA dash two` for
      `https://example.com/two`. Use **Preview** and **Copy scan URL** for the
      first code; keep its URL. Open the first scan URL twice and the second
      once. Choose **Refresh codes**. Expect totals of 2 saved codes and 3
      scans, with row counts 2 and 1. Edit the first destination to
      `https://example.com/next` and open its unchanged scan URL. Expect the new
      destination. Choose **Delete** then **Cancel** for the first record;
      expect no change. Confirm deletion and expect 1 code and 1 scan. Reload to
      confirm. Save totals, the redirect results, and the final list in
      `actions.txt`. Delete the second record. Status: pending.
- [ ] QA-DASH-05 P1 — Loading, failure, and recovery. Start in signed-in A with
      no records. Use the browser network tools to delay `GET /api/codes` on
      direct dashboard entry. Expect “Checking your session…” while the request
      is pending, with no counts or management UI. Block the request and reload.
      Expect a retry action, no zero totals, and no redirect to `/auth/login`.
      Unblock and select **Retry**. Expect the empty list and zero totals. Block
      `POST /auth/logout` and choose **Sign out**. Expect a visible error and a
      retryable action, not a success redirect. Save `recovery.txt` with the
      status text and request outcomes. Restore the network settings and sign
      out. Status: pending.
- [ ] QA-DASH-06 P2 — Keyboard, narrow layout, and editor regression. In A, use
      the keyboard on `/dashboard` at 1440px and 320px. Create `QA dash layout`
      for `https://example.com/qr?label=averylongdestinationvalue`. Check
      visible focus on the create form and return to **New code** after save.
      Tab to **Preview**, activate it, and check focus on the preview heading.
      Export a QR image for the displayed scan URL. Expect no horizontal
      overflow, clipped controls, or inaccessible action names. Open
      `/?mode=dynamic` and check the legacy link still shows the same record and
      actions. Open `/` and check the local editor needs no session. Save
      `layout-wide.png`, `layout-narrow.png`, and the focus sequence in
      `keyboard.txt`. Delete the code and exports. Status: pending.

Coverage: private route and session lifecycle (QA-DASH-01, QA-DASH-03), server
owner scope (QA-DASH-02), real data and reuse of CRUD/scan behavior
(QA-DASH-04), loading and errors (QA-DASH-05), and responsive and accessible
management plus the existing editor (QA-DASH-06).

## QR Studio homepage and navigation

Coverage: STUDIO-01 covers editor presentation, the demo and exports; STUDIO-02
covers signed-out navigation and old dynamic links; STUDIO-03 covers signed-in
navigation and loss of session; STUDIO-04 covers malformed URLs and preview
contrast. Use the local web origin in README.md or the configured Vite origin at
`http://localhost:13002` for editor checks. Record the origin, browser, date and
revision in `docs/qa/studio-v2/report.md`. Keep sensitive session evidence out
of screenshots.

- [x] STUDIO-01 P1 — See and export a QR code. **Purpose:** Check the real
      preview and local workflow at 1440×900 and 390×844. **Setup:** Use Chrome
      with no session. Open `/` from a clean document at each width. **Inputs:**
      empty URL, then `https://example.org/qr-studio`. **Steps:** 1. Inspect the
      demo and the disabled exports. 2. Submit the empty URL and check focus and
      the error. 3. Enter the URL and select Generate QR. 4. Download SVG and
      PNG. 5. Check keyboard access and rerun under reduced motion.
      **Expected:** The first view shows the QR preview with no sideways scroll;
      the demo cannot be exported. Empty input keeps exports disabled and
      focuses the URL. Valid input produces new artwork and both file formats.
      Reduced motion leaves all content visible. **Evidence:** Save desktop,
      mobile and generated screenshots and both exports under
      `docs/qa/studio-v2/`. **Cleanup:** Close only QA tabs and remove browser
      copies of the exports. **Status:** Passed in the isolated production
      build; see `docs/qa/studio-v2/report.md`.
- [ ] STUDIO-02 P1 — Open account routes as a guest. **Purpose:** Check visible
      links and the former dynamic entry point. **Setup:** Use local web, Axum
      and a signed-out browser; enable no production resources. **Inputs:** `/`,
      `/auth/login`, `/login`, `/dashboard`, `/?mode=dynamic`. **Steps:** 1.
      Open Studio and select Sign in. 2. Return and select Dashboard. 3. Open
      the old URL as a direct link. 4. Open `/login`. **Expected:** Studio shows
      both links and its local editor. Sign in and `/login` lead to
      `/auth/login`. Dashboard and the old URL lead to the guarded dashboard,
      then to sign-in. Select Continue with Yopem. Check that the browser
      reaches `https://auth.yopem.com` without submitting credentials. No
      dynamic data appears. **Evidence:** Save paths and visible headings to
      `docs/qa/studio-v2/navigation.txt`. Do not save OAuth query values.
      **Cleanup:** Close QA tabs. **Status:** Blocked. The guest HTTP check at
      `http://localhost:13002` returned Nitro 500 for `/`, `/login`,
      `/dashboard`, and `/?mode=dynamic`. A stale Vite proxy sent `/auth/login`
      to Axum, which returned JSON 404. The session check (`GET /api/codes`)
      returned the expected JSON 401. The old Axum process rejected the
      Dashboard return path with 400. See
      `docs/qa/studio-v2/dev-origin-http.txt`. Have the process owner restart
      Vite and replace the TCP bridge with current Axum on port 18002. Repeat
      the HTTP check before the browser steps.
- [ ] STUDIO-03 P1 — Update navigation with the session. **Purpose:** Check the
      authenticated header and loss of session. **Setup:** Use an isolated local
      app and the test issuer account. **Inputs:** `/`, `/dashboard` and
      `/?mode=dynamic`. **Steps:** 1. Sign in with the test account. 2. Return
      to Studio. 3. Follow the old URL. 4. Sign out in Dashboard, then return to
      Studio. **Expected:** The authenticated header highlights Dashboard and
      does not offer Sign in. The old URL opens Dashboard and does not show a
      dynamic tab in Studio. After sign-out, Studio offers Sign in again and has
      no private data. **Evidence:** Save sanitized headings and paths to
      `docs/qa/studio-v2/navigation.txt`. **Cleanup:** End the test session and
      close QA tabs. **Status:** Blocked. Complete STUDIO-02 first and use an
      approved test issuer account.
- [x] STUDIO-04 P1 — Reject an invalid URL and keep the preview readable.
      **Purpose:** Check URL validation and light and dark preview states.
      **Setup:** Use local web in Chrome at `/` with no session. **Inputs:**
      `https://` and `https://name:pass@example.org`, then
      `https://example.org/qr-studio`. **Steps:** 1. Submit each invalid URL;
      check the field error and focus. 2. Submit the valid URL in light mode. 3.
      Switch to dark mode. Open Content type and choose Text, then generate
      1,000 `🙂` characters to trigger the capacity message. **Expected:**
      Invalid URLs do not generate artwork or enable export; valid input
      generates a QR code. The dark preview keeps the capacity message legible
      and exports disabled. Keyboard focus stays visible. **Evidence:** Save
      sanitized screenshots and results under `docs/qa/studio-v2/`. **Cleanup:**
      Restore theme and close QA tabs. **Status:** Passed in the isolated
      production build; see `docs/qa/studio-v2/report.md`.

## QR Studio theme preference

Scope: shared navigation and document (`apps/web/src/routes/__root.tsx`), theme
control (`apps/web/src/components/theme-switcher.tsx`), and theme runtime
(`apps/web/src/themes/`). Applies to anonymous Studio and sign-in visitors and
signed-in dashboard users. No API, cookie, or account setting changes.

Shared setup: use existing Vite at `http://localhost:13002` with pinned Bun and
Chrome. Use an isolated browser context or retain and restore the prior
`yopem-ui-theme` local storage value. Save sanitized evidence under
`docs/qa/<case-id>/`. Run P1 cases before P2. Dashboard checks need a local
session or an isolated mock of the existing session contract. If the local
server is not available, build a disposable copy with `PUBLIC_ORIGIN` set to
`https://qr.example.com`. Capture the production Nitro fetch handler through
`srvx` without opening another listener. Serve these responses and the built
public assets in a page-scoped Chrome route at `https://qr-theme-qa.test`. Use
`401` on `GET /api/codes` for sign-in and `200` with `[]` for dashboard.

- [x] **QR-THEME-01 (P1): Keyboard selection and route persistence.**
  - **Purpose:** Check accessible selection and preference across Studio,
    sign-in, and dashboard.
  - **Prerequisites:** Shared setup. Start on `/` with no theme preference.
  - **Inputs:** `Dark`, `Light`; `/`, `/auth/login`, `/dashboard`.
  - **Steps:** 1. Tab to the Theme control and open it with Enter. 2. Select
    Dark with arrow keys and Enter. 3. Use the Sign in link, reload
    `/auth/login`, and check the theme. 4. Open `/dashboard` in a local
    signed-in session; check the theme, select Light, and return to Studio. 5.
    Reload `/`.
  - **Expected:** Trigger has a visible focus ring and accessible Theme name.
    Options have names and selection state. Focus returns to the trigger. Pages
    keep the active theme after navigation and reload. The local storage key
    changes to `dark` or `light`. No auth state changes.
  - **Evidence:** Save focus, selected option, URLs, and root theme to
    `docs/qa/QR-THEME-01/browser.json`. Do not save account data.
  - **Cleanup:** Restore the prior local storage value or close the context.
  - **Status:** Passed on 2026-11-28 in Chrome with the isolated build. Dark
    persisted through sign-in reload and the dashboard with a simulated session.
    Light persisted on return to Studio. No live login was used.

- [x] **QR-THEME-02 (P1): Apply theme before hydration.**
  - **Purpose:** Check no light frame on a dark reload and allow the bootstrap
    under the current CSP.
  - **Prerequisites:** Shared setup. Use Chrome to block app modules only; keep
    document scripts and CSS enabled.
  - **Inputs:** `yopem-ui-theme=dark`, then `light`; `/` and `/auth/login`.
  - **Steps:** 1. Store Dark with the Theme control. 2. Block app modules and
    reload each route. 3. Inspect the inline head script, CSP nonce, root
    `data-theme`, computed `color-scheme`, and page background. 4. Repeat with
    Light. 5. Unblock modules, reload, and inspect hydration messages.
  - **Expected:** The first styled document uses the saved palette and color
    scheme with no app modules. The script uses the document CSP nonce.
    Hydration does not change the palette or report a theme mismatch.
  - **Evidence:** Save theme, scheme, background, and CSP outcome to
    `docs/qa/QR-THEME-02/bootstrap.json`; omit the nonce itself.
  - **Cleanup:** Remove module blocks and restore the prior theme preference.
  - **Status:** Passed on 2026-11-28 in Chrome with the isolated build. Both
    palettes and nonce checks passed on both routes with modules blocked. No
    hydration or CSP errors appeared when the modules loaded again.

- [x] **QR-THEME-03 (P2): Follow the OS and keep the mobile control usable.**
  - **Purpose:** Check System, explicit override, and mobile header fit.
  - **Prerequisites:** Shared setup. Chrome can emulate `prefers-color-scheme`
    and a 320 CSS pixel viewport.
  - **Inputs:** `system`, `dark`, `light`, and invalid saved `other`.
  - **Steps:** 1. Select System and alternate OS emulation from light to dark
    and back without reloading. 2. Select Dark, switch the OS to light, and
    reload; then select System again. 3. Set the key to `other`, reload, and
    check fallback. 4. Set a 320 pixel viewport, open the picker, and check
    Escape, focus return, visible icon, and header overflow.
  - **Expected:** System tracks the OS; explicit Dark ignores OS changes.
    Invalid storage falls back to System. Picker remains visible and usable with
    no horizontal page overflow. Escape does not change the preference.
  - **Evidence:** Save mode, media values, responsive dimensions, and focus
    results to `docs/qa/QR-THEME-03/browser.json`.
  - **Cleanup:** Restore media, viewport, and local storage settings.
  - **Status:** Passed on 2026-11-28 in Chrome with the isolated build. System
    tracked both OS values, explicit Dark overrode the OS, and an invalid value
    fell back to System. At 320 px, the header and page had no horizontal
    overflow. Escape kept the selection and returned focus.

Coverage: named keyboard control and persistence → QR-THEME-01; early paint,
CSP, and hydration → QR-THEME-02; live system changes, fallback, and narrow
navigation → QR-THEME-03. API and data integrity are not applicable because only
a browser display preference changes.

Tested revision: base `4ffb7c3` plus the shared worktree snapshot. Tested blob
IDs: root `71a0f86`, picker `48e53c6`, runtime `a729111`, bootstrap `82084f0`,
and stylesheet `ecbb0c8`. See the evidence paths above.

## Web app redesign

Shared setup: From the repo root, follow README.md for the pinned Bun and local
services. Open `http://localhost:13002` in Chrome. Use only local data and an
approved test issuer account. Save evidence in `docs/qa/app-redesign/`. Run
P1 cases in order, then the P2 case. Visual work changes the document shell,
Studio and QR preview, Dashboard and its code list, and dedicated sign-in.
No API or data contract changes. REDESIGN-01 covers Studio and exports;
REDESIGN-02 covers navigation and sign-in; REDESIGN-03 covers private codes;
REDESIGN-04 covers responsive layouts, motion, and themes.

- [ ] REDESIGN-01 P1 — Create and export a local QR code. **Purpose:** Check
      the split editor and print reveal. **Prerequisites:** Guest Studio.
      **Inputs:** Empty Website URL, then `https://example.org/redesign`.
      **Steps:** 1. Open `/` and inspect the demo and export buttons.
      2. Submit the empty form with Generate QR code. 3. Enter the URL and
      submit. 4. Select Download SVG, then Download PNG. **Expected:** The
      form reports the missing URL and focuses it. A valid URL moves focus
      to QR preview, changes the demo to Your code, and enables both
      exports. Scan either export and confirm the URL. **Evidence:** Save
      `studio.png`, `studio.svg`, and `studio-export.png` under the shared
      evidence path. **Cleanup:** Close the tab and remove browser copies of
      the downloads. **Status:** Pending.
- [ ] REDESIGN-02 P1 — Reach sign-in and return to Studio. **Purpose:** Check
      guest navigation and the OAuth link after the layout change.
      **Prerequisites:** Guest browser, local web and Axum. **Inputs:** `/`,
      `/dashboard`, `/login`, and `/?mode=dynamic`. **Steps:** 1. Tab from the
      top of Studio to Skip to content; press Enter. 2. Open `/dashboard`,
      then repeat with `/login` and `/?mode=dynamic`. 3. Select Back to Studio
      from sign-in. 4. Choose Sign in and select Sign in with Yopem.
      **Expected:** Skip moves focus to main. Guest visits end at
      `/auth/login` without showing owner data. Back returns to `/`. The
      OAuth action reaches `https://auth.yopem.com` without requiring any
      password in the QR app. **Evidence:** Save `guest-navigation.txt` and
      `signin.png`; omit OAuth query values. **Cleanup:** Close test tabs.
      **Status:** Pending.
- [ ] REDESIGN-03 P1 — Use the saved-code dashboard. **Purpose:** Confirm
      the new metrics and selected preview do not change private workflows.
      **Prerequisites:** Isolated account with no codes. **Inputs:** Name
      `Redesign QA`, initial destination `https://example.org/one`, new
      destination `https://example.org/two`. **Steps:** 1. Open `/dashboard`.
      2. Use New code to save the input. 3. Open its Preview and copy the
      Scan URL. 4. Edit the destination and open that scan URL once.
      5. Refresh codes. 6. Delete the code, then sign out. **Expected:** Saved
      codes goes from zero to one to zero. The scan URL stays the same after
      the edit, leads to the new destination, and adds one to Total scans.
      The preview uses the real saved scan URL. Delete removes the preview
      and its row. Sign-out opens sign-in and clears private content.
      **Evidence:** Save `dashboard.png` and sanitized counts and redirects
      in `dashboard.txt`. **Cleanup:** Remove the test code if still present
      and sign out. **Status:** Pending.
- [ ] REDESIGN-04 P2 — Read and operate all three layouts in both themes.
      **Purpose:** Check visual and keyboard behavior at narrow widths.
      **Prerequisites:** Chrome, isolated account, and one saved code named
      `Redesign QA` from the previous case inputs. **Inputs:** 1440×900,
      1024×768, 768×1024, 390×844, and 320×720; Light, Dark, and reduced
      motion. **Steps:** 1. Open Studio and Dashboard and select the saved QR.
      2. Visit `/auth/login` directly. 3. Repeat at all widths and in both
      themes. 4. Tab through each view at 320 px. 5. Enable reduced motion
      and generate a local code. **Expected:** Main surfaces share their
      outer edges; no content overlaps or scrolls horizontally. QR artwork is
      visible, labels and focus stay legible, and reduced motion does not hide
      UI. **Evidence:** Save width and theme screenshots and observations in
      `visual/` under the shared evidence path. **Cleanup:** Remove the test
      code, sign out, restore theme and motion settings, and close the test
      tabs. **Status:** Pending.
