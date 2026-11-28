# Yopem QR

Create QR codes in the browser, or sign in to save dynamic QR codes. A dynamic
code keeps its scan URL when you change its destination. The studio exports PNG
and SVG images, and the dashboard shows scan counts for saved codes.

The web app uses React, TanStack Start, and Bun. The API uses Rust, Axum, and
PostgreSQL. They run as separate processes on one browser origin.

## Local development

Use Bun `1.4.6-canary.1+3f3202e42` (`bun --revision`), Rust from
[`rust-toolchain.toml`](rust-toolchain.toml), and rootless Podman with
`podman-compose` or Docker Compose v2. Run the commands from the repository
root.

```sh
bun install --frozen-lockfile
test -e .env || cp .env.example .env
chmod 600 .env
```

Set `DATABASE_URL` in `.env`. Axum and the migration use this same setting
locally and in production. For the local Compose database, use
`postgresql://qr:PASSWORD@127.0.0.1:5433/qr`. Use a random password for a new
volume and percent-encode its special characters. Set a free loopback port in
the URL for a new container. For an existing container, keep its port and
password. Remove obsolete `LOCAL_POSTGRES_PASSWORD` and `LOCAL_POSTGRES_PORT`
entries from an existing `.env` after you confirm that `DATABASE_URL` matches
the container. Do not replace other values in the file.

Set `AUTH_SESSION_KEY` to the Base64 encoding of 32 random bytes
(`openssl rand -base64 32`). Keep the key stable; changing it invalidates
existing sessions. Do not commit local settings or keys. Use shell-safe quoting
for values if you source `.env`.

Use the existing `https://auth.yopem.com` issuer. Confirm `AUTH_CLIENT_ID` with
the issuer operator and obtain approval for the exact callback,
`http://localhost:13002/auth/callback`, before testing sign-in.

Check `podman ps -a`, `podman volume ls`, and `ss -ltn` before startup. Do not
stop another project's database to free a port. With Podman, run these commands
as your normal user:

```sh
bun run db:local
podman ps -a --filter name=qr-local_postgres_1
podman exec qr-local_postgres_1 pg_isready -h 127.0.0.1 -U qr -d qr
```

The bootstrap takes the host port and password from `DATABASE_URL`. It starts
PostgreSQL without replacing an existing container or volume. The password only
sets credentials when PostgreSQL initializes an empty volume. A URL change does
not change a running database's port or password. Wait for
`accepting connections` before you continue. PostgreSQL listens only on
loopback. Stop it with `podman stop qr-local_postgres_1`. Do not remove its
volume. If startup fails, check `podman info` and `podman compose version`. Do
not use `sudo`; root uses separate container and volume storage. Do not print
the resolved Compose configuration because it contains the password. With Docker
Compose v2, use `bun run db:local docker` and use `qr-local-postgres-1` for the
status, readiness, and stop commands.

Run the migration only after confirming the isolated database target:

```sh
set -a
. ./.env
set +a
cargo run --locked -p qr-migration -- up
cargo run --locked -p qr-server
```

In a second terminal, run `bun run dev`. Open `http://localhost:13002`, not the
Axum listener at `127.0.0.1:18002`. The development proxy sends API requests to
Axum. Keep the web URL and `PUBLIC_ORIGIN` identical, including host and port.

For local QR generation only, run `bun run dev` without PostgreSQL or Axum.
Sign-in and saved dynamic codes need both services.

Run `bun run lint`, `bun run format:check`, and `bun run typecheck` for the web
workspaces. Run `cargo fmt --all -- --check` and
`cargo clippy --workspace --all-targets --locked` for Rust.

## Routing

The development web proxy and production Caddy use the same public paths:

| Requests                             | Service                       |
| ------------------------------------ | ----------------------------- |
| `/api`, `/api/*`                     | Axum JSON API                 |
| `/auth/login`, `/auth/login/`        | Bun SSR sign-in page          |
| Other `/auth` paths                  | Axum OpenAuth flow            |
| `/r`, `/r/*`                         | Axum dynamic-code redirects   |
| `/openapi.json`, `/health`, `/ready` | Axum specification and probes |
| `/`, `/login`, `/dashboard`          | Bun SSR                       |
| Other web paths, including `/sw.js`  | Bun SSR and public assets     |

The proxy preserves the request path and query. Browser API requests use the web
origin. Axum checks that the `Origin` header on protected writes matches
`PUBLIC_ORIGIN`. Do not add a separate public API host or enable CORS for this
setup. Unknown API paths stay with Axum and do not return frontend HTML.

### Web pages

- [`/`](http://localhost:13002/): QR studio for local generation and export.
- [`/auth/login`](http://localhost:13002/auth/login): log in with Yopem. The
  page sends users to Axum's `/auth/authorize` endpoint. The callback returns
  users to `/dashboard`. Old `/login` links redirect to `/auth/login`.
- [`/dashboard`](http://localhost:13002/dashboard): saved dynamic codes and scan
  counts. Sign-in is required.

Use the same paths on the HTTPS deployment origin. The production sitemap lists
only the studio. Login and dashboard responses tell crawlers not to index them
and use `Cache-Control: no-store`. The service worker precaches static files and
the public offline page, not login or dashboard HTML.

### API contract

- `bun run openapi:export` prints the same Rust specification that Axum serves
  at `/openapi.json`. It does not start Axum or connect to PostgreSQL.
- `bun run openapi:generate` updates the tracked TypeScript declaration at
  `packages/api/src/schema.gen.d.ts`. Run it after a Rust API contract change.
- `bun run openapi:check` fails if the declaration differs from the Rust
  contract without rewriting the declaration. Use this command as a CI step.

The web workspace uses `@qr/api/client` for dynamic codes. The browser adds
`Origin` on writes; the client does not set it. Web builds use the tracked
declaration and do not need to run the generator.

## Web SSR and analytics

For a standalone web build, set `PUBLIC_ORIGIN` to the HTTPS address of the
public proxy, then run `bun run build` and `bun run --filter @qr/web start` from
the repository root. The proxy must send backend paths to Axum. For a local
smoke check, you can build with an HTTP loopback origin such as
`http://localhost:13002`. Keep HTTPS for deployments. The service worker runs
only in production mode and needs a secure browser context.

Analytics is off by default. To use it, set `PUBLIC_ANALYTICS_ENABLED=true`
before the web build. Set `PUBLIC_GA_MEASUREMENT_ID` for GA4, or set both
`PUBLIC_UMAMI_SCRIPT_URL` and `PUBLIC_UMAMI_WEBSITE_ID` for Umami. The GA4 tag
loads only after the visitor selects **Allow Google Analytics**. Turn off
Enhanced Measurement in the GA4 property so only app-defined page views are
sent. Use an HTTPS Umami script that sends to its own origin. Analytics starts
only on the studio and sends no page views for login or dashboard. The app sends
neither QR content nor URL queries to either provider. Disclose Umami in the
site privacy policy before you enable it. The default container build passes
only `PUBLIC_ORIGIN`, so it leaves analytics off.

## Production containers

[`compose.production.yaml`](compose.production.yaml) runs Axum and Bun SSR in
separate Linux amd64 containers. Caddy serves the HTTPS origin and publishes
only ports 80 and 443. Point the public hostname to this host. Keep those ports
available for Caddy and certificate validation. Keep the Caddy data volume to
retain its certificates. The database is external to this stack and must be
reachable from the API container. Do not use `localhost` for that database.
Caddy connects to Axum on port `18002` and Bun SSR on port `13002`.

Set these values in a private `.env.production` file or inject them from the
platform's secret store:

| Setting            | Value                                                       |
| ------------------ | ----------------------------------------------------------- |
| `PUBLIC_ORIGIN`    | HTTPS origin with no path, such as `https://qr.example.com` |
| `DATABASE_URL`     | PostgreSQL URL for the approved deployment target           |
| `AUTH_CLIENT_ID`   | Client approved for `<PUBLIC_ORIGIN>/auth/callback`         |
| `AUTH_SESSION_KEY` | Stable Base64 key containing 32 random bytes                |

Set permissions on the environment file to `600`. Only `PUBLIC_ORIGIN` goes to
the web build. Do not put database or session values in build arguments. If the
Compose subnet `172.31.247.0/24` overlaps an existing network, change it and
update both Caddy's `ipv4_address` and Axum's `TRUSTED_PROXY_IP` together. Caddy
replaces `X-Real-IP` with the address of its direct client. Axum trusts this
header only from Caddy. Do not put another proxy in front of Caddy without a
trusted-proxy review.

### Build and release

Run these commands only after build and release approval. Use the reviewed
commit and a trusted Linux amd64 Bun binary at the pinned revision. This
prepares a build context without local `.env` files or dependency caches:

```sh
export CONTAINER_CONTEXT="$(mktemp -d)"
git archive --format=tar -o "$CONTAINER_CONTEXT/source.tar" HEAD &&
  tar -xf "$CONTAINER_CONTEXT/source.tar" -C "$CONTAINER_CONTEXT" &&
  rm "$CONTAINER_CONTEXT/source.tar"
install -D -m 755 "$(bun --no-env-file -p process.execPath)" \
  "$CONTAINER_CONTEXT/.container/bun"

docker compose --env-file .env.production -f compose.production.yaml build
```

The web image checks the Bun revision. Keep the build context path available
when you use this Compose file. Use the Caddy configuration from the same
reviewed revision.

Back up the database and confirm the migration target before applying schema
changes. Migrations do not run on API startup. After approval, run:

```sh
docker compose --env-file .env.production -f compose.production.yaml \
  run --rm --no-deps api qr-migration up
docker compose --env-file .env.production -f compose.production.yaml \
  up -d --no-build
```

`/health` checks the API process. `/ready` checks database readiness. Use the
isolated preview checks in [`QA.md`](QA.md) before live release. Reverting an
image does not revert a database migration.

## License

[AGPL-3.0-or-later](LICENSE.md).
