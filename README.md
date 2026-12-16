# Starter

Starter is a Laravel for Rust starter with an Inertia React frontend. It
includes a public welcome page and an account page.

## Start a project from Starter

From the Starter repository, export the reviewed starter into a new directory.
The export includes tracked files only. It does not copy local credentials,
build output, or Git history.

```sh
mkdir ../my-app && git archive starter-v1 | tar -x -C ../my-app
cd ../my-app
git init -b main
git grep --no-index -in starter -- .
```

Change the Cargo package name, but keep the library name `app`. Update the
binary name in Docker and CI, the Compose database names, the manifest, page
text, tests, analytics identifiers, and OIDC variable names. Use a separate
client registration and database. Keep the license and copyright notices.
Run `cargo check --offline` with cached dependencies, or `cargo check` with
registry access, to update `Cargo.lock`. Review the lockfile before commit.
Follow the local setup below. Record the source tag in the first commit.

## Local setup

Use Rust from `rust-toolchain.toml`, Node.js and pnpm from `package.json`,
Vite Plus, and a local PostgreSQL database.

1. Copy `.env.example` to `.env`. Set `DATABASE_URL` to your local database.
2. Run `vp install --frozen-lockfile` and `pnpm exec lefthook install`.
3. Run `cargo run -- key:generate` to set a local app key.
4. Run `cargo run -- migrate` against the local database.
5. Run `vp run dev`. Open <http://localhost:8000>. To use a different
   port, set `APP_PORT` in `.env`.

## Sign-in

`AUTH_MODE=off` does not require sign-in. Use this mode only on a trusted
network.

To require sign-in for the account page, set `AUTH_MODE=true` and configure
`TINYAUTH_OIDC_CLIENTS_STARTER_CLIENTID` and
`TINYAUTH_OIDC_CLIENTS_STARTER_CLIENTSECRET` in the server environment. The
Accounts registration must allow the exact value of
`TINYAUTH_OIDC_REDIRECTURI`, such as `http://localhost:8000/auth/callback`.
Do not commit client credentials.

## Local Docker Compose

Use a separate `.env` with `APP_ENV=local`, a new `APP_KEY`, and a unique
`POSTGRES_PASSWORD` from `openssl rand -hex 32`. Compose sets `DATABASE_URL`
for its own database. Check the project and database before migration.

```sh
docker compose build app
docker compose up -d --wait db
docker compose run --rm --no-deps app migrate
docker compose up -d --wait app
```

Open `APP_URL`. Only the HTTP port binds to host loopback. Check `/up`
for liveness and `/ready` for database access. Run `docker compose down` to
stop the services and keep the database volume.

## Production assets

Run `vp run build:ssr` to build the browser and SSR assets. Run `vp run ssr`
alongside Laravel on the same host. The SSR listener binds to loopback. Do not
publish its port. Use the Laravel origin for the site and its assets.

Set `APP_URL` to the public HTTPS URL, set `APP_DEBUG=false`, and use
`AUTH_MODE=true` if the site requires sign-in. Set rate limits at the edge.
If you use a reverse proxy, pass the client IP and trust only the proxy
addresses in `src/app.rs`. If you run more than one instance, use a shared
cache for the application rate limits. Enable HSTS with `includeSubDomains`
at the edge only after you verify HTTPS on the host and its subdomains.

## Analytics

Analytics is off by default. Set `PUBLIC_ANALYTICS_ENABLED=true` and set
`PUBLIC_ANALYTICS_PRIVACY_URL` to an HTTPS privacy notice for both the asset
build and the server. For Google Analytics 4, set `PUBLIC_GA_MEASUREMENT_ID`
and the server-only `GA_MEASUREMENT_PROTOCOL_SECRET`. For Umami Cloud, set
`PUBLIC_UMAMI_WEBSITE_ID` and
`PUBLIC_UMAMI_SCRIPT_URL=https://cloud.umami.is/script.js`. Rebuild assets
with `vp run build:ssr` after public settings change. Other Umami origins are
not supported.

Visitors can accept, reject, or withdraw consent. Starter sends only the welcome
page view to its own server, which relays it to configured providers. Starter does
not send page URLs, query strings, or referrers from the browser. The server
uses a session-scoped identifier for Google Analytics. Configure provider
privacy settings and disclose this processing in the privacy notice.

## Checks

Run `vp run check`, `vp run types:check`, and
`pnpm exec react-doctor . --scope full --verbose`. Run `cargo fmt -- --check`
and `cargo clippy --all-targets --locked -- -D warnings` for Rust.

Git hooks check staged files for commits and committed files for pushes to
`origin`. Run React Doctor in a clean checkout before Cargo creates build
artifacts. Use a disposable test database for HTTP tests.

## Update an existing project

Review Starter changes after the last starter tag. Compare the affected files
with the consumer. Apply one shared change at a time. If both repositories
share Git history, use `git cherry-pick -x <commit>` for a portable change.
Otherwise, review `git show <commit>` and apply only the shared parts. Keep
local access rules, app names, routes, data migrations, and analytics events.
Run the checks above and the affected HTTP tests in both projects. Record
the source commit in the consumer commit. Tag the next reviewed Starter base
before adding product features. Do not merge the entire Starter branch.

## License

[MIT](LICENSE.md)
