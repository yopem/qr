# qr QA plan

Status: pending. No runtime checks have run. Run P0 before P1 and P2. Use the repository root and an isolated instance of `qr`. Record the tested revision, date, tool versions and origin in `docs/qa/run.txt`. Follow the setup instructions in README.md once available. Stop only services started for this run. Use two separate browser profiles with different issuer accounts, A and B. Never save credentials, session cookies, tokens or Wi-Fi passwords as evidence. For each case save the specified artifact under `docs/qa/<case ID>/`.

## Accounts and dynamic codes

- [ ] QA-001 P0 — Sign-in. With account A signed out, (1) visit `/auth/authorize`, (2) sign in at `auth.yopem.com`, (3) return to `qr` and reload. Expect a session for A and no tokens in the return URL, page or browser storage. Save a redacted redirect sequence. Sign out. Status: pending.
- [ ] QA-002 P0 — Callback integrity. Without starting sign-in, (1) open `/auth/callback?code=invalid&state=invalid`, (2) open `/api/codes`. Expect rejection and no authenticated session. Save status codes. No records to remove. Status: pending.
- [ ] QA-003 P0 — Ownership. As A create `QA owner` for `https://example.com/a`. (1) List codes as B, (2) try to edit and delete A's ID as B, (3) visit the public link. Expect no listing for B, rejected writes, and original destination unchanged. Save sanitized responses. Remove A's code as A. Status: pending.
- [ ] QA-004 P0 — Cross-site mutation. With A signed in, (1) submit a create request from an unrelated origin for `QA forged` and `https://example.com/b`, (2) inspect A's list. Expect no saved code. Save the rejected request status without headers containing secrets. Remove any unexpected record. Status: pending.
- [ ] QA-005 P0 — Unsafe destinations. As A, (1) try to create `QA unsafe` for `javascript:alert(1)` through the API, (2) list codes. Expect rejection and no stored destination. Save sanitized response. No cleanup expected. Status: pending.
- [ ] QA-006 P1 — Stable link and count. As A, (1) create `QA redirect` for `https://example.com/first`, (2) visit its public link, (3) change target to `https://example.com/second`, (4) visit the same link, (5) reload analytics. Expect redirects to the respective URLs, two new scans and no visitor identifiers in the report. Save redacted redirect headers and count. Delete the code. Status: pending.
- [ ] QA-007 P1 — Deletion. As A create `QA delete` for `https://example.com/delete`; (1) delete it, (2) visit its former public link. Expect no redirect and no list entry after reload. Save response status. No further cleanup. Status: pending.

## Static editor and exports

- [ ] QA-008 P1 — URL formats. Without signing in, (1) enter `https://example.com/a?x=1&y=2`, (2) export an image, (3) decode with an independent reader. Expect the exact URL, including both query fields. Repeat for each offered URL format using non-personal example values. Save decoded sample values. Delete exports. Status: pending.
- [ ] QA-009 P0 — Private Wi-Fi payload. Use a disposable WPA network named `QR;guest` and a synthetic password. (1) Open the network panel, (2) create and export its Wi-Fi QR, (3) decode locally. Expect original SSID and password, correct escaping, and no transmission or server persistence of either field. Record only network request paths and pass/fail. Delete exports and close the tab. Status: pending.
- [ ] QA-010 P1 — Contact. (1) Enter `Ada Example`, `ada@example.com` and `+12025550123` in the contact form, (2) export and scan. Expect one importable contact with the original fields. Save sanitized reader output. Discard the contact and delete the export. Status: pending.
- [ ] QA-011 P1 — Branding and file formats. (1) Generate `https://example.com/brand`, (2) set foreground to `#112233` and background to `#ffffff`, (3) apply supported branding, (4) download PNG and SVG. Expect distinct valid file formats, chosen appearance and identical decoded URL. Save sample files and decoded values. Reset editor settings. Status: pending.
- [ ] QA-012 P2 — Offline fallback. In a clean profile (1) load the studio online, (2) wait for the service worker, (3) disconnect and navigate. Expect the documented offline page and no cached private API or account data. Save a sanitized cache inventory. Clear site data and reconnect. Status: pending.

Coverage: authentication QA-001–002; ownership and CSRF QA-003–004; URL safety QA-005; dynamic codes and analytics QA-006–007; URL formats QA-008; Wi-Fi QA-009; vCard QA-010; colors, branding and exports QA-011; PWA QA-012. Reconcile exact controls, public formats, HTTP statuses, prerequisites and deployment checks with the finished implementation before QA execution.

## Web workspace and document shell

Status: pending. Run only on approval. From root, use Bun
`1.4.6-canary.1+3f3202e42` and a separate browser profile. Use
`http://localhost:3000` for development and a local HTTPS proxy with a trusted
certificate for production checks. Use `bun install --frozen-lockfile`. Save
sanitized evidence in ignored `docs/qa/web/`. Stop only processes started for
this pass. Clear storage and unregister the worker on the QA origin after use.

- [ ] **QR-WEB-01 (P1): Build and document.** Purpose: verify Bun SSR, CSS
  extraction, and accessible shell. Prerequisites: shared setup and editor
  route. Inputs: `/` and `/missing-qa-page`. Steps: (1) Run `bun run build`
  and `bun run --filter @qr/web start` from root; set `PUBLIC_ORIGIN` to the QA
  HTTPS origin before building. (2) Open both paths in Playwriter; inspect
  console and HTML response. (3) On `/`, use Tab, then Enter on the skip link.
  Expected: SSR sends page content, styles apply during hydration, missing
  route shows a 404 and a home link, and skip link moves focus to main.
  Evidence: `01-shell.txt` and `01-focus.png`. Cleanup: shared. Status: pending.
- [ ] **QR-WEB-02 (P1): Install, offline, and update.** Purpose: verify PWA
  manifest, navigation fallback, and user-controlled updates. Prerequisites:
  01 and an empty QA browser profile. Inputs: `/`, `/manifest.webmanifest`,
  `/sw.js`. Steps: (1) Open `/` online; inspect the manifest, install status,
  and worker response headers. (2) After the worker controls the tab, go
  offline and reload. (3) Go online, build a second revision with a changed
  public asset, restart SSR, then reload and accept the update prompt.
  Expected: 192/512 and maskable icons load; worker has `no-cache` and root
  scope; offline page loads; update waits for consent and removes old caches.
  Evidence: `02-pwa.txt` and `02-offline.png`. Cleanup: shared. Status: pending.
- [ ] **QR-WEB-03 (P0): Backend routing and cache exclusion.** Purpose: keep
  API and protected responses out of frontend and precache. Prerequisites:
  isolated Axum from QR-API-01, dev origin, then 01 with same-origin proxy.
  Inputs: `/health`, `/api/unknown`, `/auth/unknown`, `/r/qa-missing`,
  `/openapi.json`. Steps: (1) Request each path through the web origin with
  `curl -i`. (2) Inspect production Cache Storage after the requests. (3) Go
  offline and repeat as browser navigations. Expected: `/health` returns 200,
  backend paths never return SSR or offline HTML, and none enter Cache Storage.
  Evidence: `03-backend.txt` and `03-cache.png`. Cleanup: shared. Status: pending.
- [ ] **QR-WEB-04 (P0): Analytics consent and privacy.** Purpose: block GA
  until consent and exclude user input from both providers. Prerequisites:
  01, isolated GA and Umami properties and their public env values. Inputs:
  `/?qa=private-marker` and QR content `example-private-text`. Steps: (1) With
  analytics disabled, open the URL. (2) Rebuild with analytics enabled; open
  it in a clean profile and edit the QR input. (3) Select analytics opt-in,
  reload, then opt out and reload. Expected: no provider requests in step 1;
  only Umami before opt-in; GA after opt-in; GA stops after opt-out; neither
  provider receives the query marker or QR text. Evidence: `04-analytics.txt`
  with sanitized request-field names and counts. Cleanup: shared. Status: pending.
- [ ] **QR-WEB-05 (P2): Search metadata.** Purpose: index only the production
  public page. Prerequisites: dev origin and 01. Inputs: `/`, `/robots.txt`,
  `/sitemap.xml`, `/missing-qa-page`. Steps: (1) Use `curl -i` for each path
  on both origins. (2) Inspect HTML title, description, canonical, Open Graph,
  and Twitter tags on `/`. Expected: production sitemap lists only the
  canonical home URL; development excludes crawlers and has no canonical;
  unknown paths are not indexed. Evidence: `05-discovery.txt`. Cleanup:
  shared. Status: pending.

Coverage: build and accessibility 01; install and recovery 02; proxy and
cache isolation 03; analytics consent and privacy 04; SEO 05. Editor input and
API data workflows have separate cases. Payments are not used by this shell.

## Rust API and dynamic codes

Run only with approval on isolated PostgreSQL. Use Rust 1.97.1, `curl` and
setup in `README.md` from repository root. Set `PUBLIC_ORIGIN` to
`http://localhost:3000` and `API_BIND` to `127.0.0.1:4000`. Use two issuer test
accounts, A and B, and a fresh `AUTH_SESSION_KEY`. Use the public origin for
all requests. Save sanitized evidence under `docs/qa/backend/`; omit OAuth
codes, tokens, cookie values and secrets. Stop only processes started for QA
and remove only isolated data on completion. Run 01 first, then P0 before P1.

- [ ] **QR-API-01 (P1): Migration and readiness.** Purpose: verify migration
      history and health. Prerequisites: isolated empty PostgreSQL. Inputs:
      isolated `DATABASE_URL`. Steps: (1) Run `cargo run --locked -p
      qr-migration -- up` twice from root. (2) Start `cargo run --locked -p
      qr-server` and the web proxy from root. (3) Request `/health` and
      `/ready` with `curl -i`. Expected: the second migration applies nothing;
      both endpoints return 200. Evidence: `01-setup.txt`, migration and HTTP
      output. Cleanup: shared. Status: pending.
- [ ] **QR-API-02 (P0): OpenAuth and logout.** Purpose: verify callback,
      one-use state, return allowlist, and session invalidation. Prerequisites:
      01 and issuer approval for the exact callback. Inputs: account A,
      `/auth/authorize?return_to=%2F%3Fmode%3Ddynamic` and
      `/auth/authorize?return_to=%2F%2Fexample.org`. Steps: (1) Open the first
      route and sign in. (2) Request `/api/codes`; replay the completed callback
      locally without saving its URL. (3) Open the second authorize URL.
      (4) POST `/auth/logout` from the public origin and request `/api/codes`
      again. Expected: Google and PKCE S256; success returns to `/?mode=dynamic`
      and sets host-only HttpOnly SameSite=Lax cookies; replay and unsafe
      target give 400; logout gives 204 and clears the cookie; list gives 401.
      Evidence: `02-auth.txt`, statuses and cookie attribute names only.
      Cleanup: shared. Status: pending.
- [ ] **QR-API-03 (P0): Ownership.** Purpose: protect private codes.
      Prerequisites: 01 and separate sessions for A and B. Inputs: create as A
      with `{"name":"Private QA","url":"https://example.org/qa"}`. Steps:
      (1) From B, list, PATCH A's returned ID with the same JSON, and DELETE
      that ID. (2) From A, list. Expected: B's list excludes the ID; writes
      give 404; A retains the unchanged code. Evidence: `03-isolation.txt`,
      statuses and synthetic rows. Cleanup: delete as A. Status: pending.
- [ ] **QR-API-04 (P0): Write origin.** Purpose: prevent cross-origin writes.
      Prerequisites: 01 and a local cookie jar for A. Inputs: JSON
      `{"name":"Origin QA","url":"https://example.org/origin"}`. Steps:
      (1) POST `/api/codes` with the cookie and `Content-Type: application/json`
      using `curl`, once with no Origin, once with `Origin: https://example.org`,
      and once with two Origin headers. (2) List as A. Expected: all writes
      give 403 and no row is stored. Evidence: `04-csrf.txt`, statuses and
      list. Cleanup: delete the cookie jar; shared. Status: pending.
- [ ] **QR-API-05 (P1): Edit, scans, and delete.** Purpose: verify atomic
      counts, stable IDs and immediate redirects. Prerequisites: 01 and A's
      session. Inputs: create `{"name":"Scan QA","url":"https://example.org/first"}`
      then update to `{"name":"Scan QA edited","url":"https://example.org/second"}`.
      Steps: (1) POST `/api/codes` with matching Origin and record ID.
      (2) Without cookies, use `curl -I` for one HEAD and `curl -i` for 16
      parallel GETs to `/r/{id}` without following redirects. (3) List, PATCH
      with matching Origin, and scan again. (4) DELETE with matching Origin
      and retry GET. Expected: create gives 201 and scans 0; all redirects
      give 307 and `Cache-Control: no-store`; HEAD does not count; list gives
      scans 16; PATCH gives 200 and preserves scans; next scan uses second
      URL; DELETE gives 204 and final GET gives 404. Evidence: `05-scans.txt`,
      statuses, Locations and counts. Cleanup: remove code if needed.
      Status: pending.
- [ ] **QR-API-06 (P1): Validation and OpenAPI.** Purpose: verify boundary
      responses and specification. Prerequisites: 01 and A's session.
      Inputs: missing `name`, whitespace-only name, a 121-character name,
      `javascript:alert(1)` as URL, a URL with credentials, malformed JSON,
      unknown field, and valid `Café 東京` with `https://example.org/`. Steps:
      (1) POST each input with matching Origin. (2) List and request
      `/api/unknown` and `/openapi.json`. (3) Run `cargo run --locked -p
      qr-server --bin export-openapi` from root; compare parsed JSON with the
      served specification. Expected: invalid inputs give 400 and no writes;
      valid input returns 201 with `id`, `name`, `url`, `scans`; unknown path
      gives 404 JSON; both specifications agree and include cookie and Origin
      requirements. Evidence: `06-contract.txt`, statuses and comparison.
      Cleanup: delete Unicode row. Status: pending.
- [ ] **QR-API-07 (P0): Refresh and revocation.** Purpose: verify rotation
      and rejection of an invalid refresh grant. Prerequisites: 01 and an
      issuer operator who can revoke a test grant and confirm access expiry.
      Inputs: test session A. Steps: (1) Sign in and wait for access expiry.
      (2) In parallel, make two authenticated GETs to `/api/codes`.
      (3) Revoke the grant, wait for next access expiry, and repeat the list.
      Expected: both first requests give 200; after revocation requests give
      401 and no code data. Evidence: `07-refresh.txt`, times and statuses
      only. Cleanup: shared. Status: pending; requires test-grant support.

Coverage: setup 01; auth and isolation 02–04, 07; codes and API 03–06;
concurrency 05 and 07. QA-001–007 cover the related product workflows. PWA,
payments, client analytics, and UI accessibility are outside the Rust API
scope. Builds, database changes, endpoint probes, browser checks, and deploys
need separate approval.
