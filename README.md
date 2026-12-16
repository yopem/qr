# Yopem QR

Create and scan QR codes in your browser. The app uses Laravel for Rust,
Inertia, React, Yopem UI, and PostgreSQL. It is based on `yopem/starter`
revision `d169322`.

- **Create** (`/`): Encode a website, text, email address, Wi-Fi network,
  phone number, SMS, or contact. Change the colors and download PNG or SVG.
  Static codes stay in your browser.
- **Scan** (`/scan`): Choose an image up to 10 MB and 4096 pixels per side.
  Check the decoded text before you open a link.
- **Dynamic QR**: On Create, enter a website URL, select **Dynamic QR**, and
  choose **Save dynamic QR**. The server saves the URL. Download the code
  for its stable `/r/{id}` link. Use **Saved codes** below the generator to
  rename the code, check scans, or edit the destination without
  printing a new code. Each successful redirect request adds one scan.
  Draft and trashed codes do not redirect. Restore a code as a draft or
  delete it permanently. To enable redirects again, edit the restored code
  and set its status to active.

This version starts with an empty database. It does not import old links,
accounts, or scan counts. Keep the old database and redirect service if you
need printed codes from the previous version to work.

## Run locally

Use the Rust toolchain in `rust-toolchain.toml`, Node.js 24.24.0, pnpm
12.29.0, Vite Plus, and PostgreSQL 17. Use a new database. Do not point
`DATABASE_URL` at the old QR database.

```sh
test -e .env || cp .env.example .env
chmod 600 .env
vp install --frozen-lockfile
pnpm exec lefthook install
```

Review `.env` before you run the app. Set `APP_KEY` to `base64:` followed by
the output of `openssl rand -base64 32`. Set `DATABASE_URL` to the new local
PostgreSQL database. Match `APP_URL` to the browser origin. The default is
`http://localhost:13002`. Keep `INERTIA_SSR=true`.

After you confirm the database target, run:

```sh
cargo run --locked -- migrate
vp run build:ssr
vp run ssr
```

In another terminal, run `cargo run --locked -- serve --host 127.0.0.1 --port
13002`. Keep the SSR port private. Rebuild the assets and restart the SSR
process after frontend changes.

For Docker Compose, set `POSTGRES_PASSWORD` to a new value from
`openssl rand -hex 32`. Compose uses a separate `qr-studio-data` volume.
Run `docker compose build`, then `docker compose up -d db`. When the new
database is ready, run `docker compose run --rm --no-deps app migrate` and
`docker compose up -d app`.

## Production checks

Set `APP_NAME="Yopem QR"` and set `APP_URL` to the public HTTPS origin.
Make sure the reverse proxy and HTTP probes send the host from `APP_URL`.
A request with a loopback host can return `400` even when the app is ready.
Use `/up` for liveness and `/ready` for readiness. Check that the initial
HTML for `/` and `/scan` contains the page heading. The browser loads
saved codes separately. The old `/dashboard` address redirects to `/`.

## Access

**With `AUTH_MODE=off` or unset, anyone who can reach the app can read,
change, and delete all codes in the shared workspace.** Use this mode only
on a trusted network.

For a public deployment, set `AUTH_MODE=true` and use HTTPS. Register the
exact `APP_URL` plus `/auth/callback` with [Accounts](https://accounts.yopem.com).
Set `TINYAUTH_OIDC_CLIENTS_QR_CLIENTID`, `TINYAUTH_OIDC_CLIENTS_QR_CLIENTSECRET`,
and `TINYAUTH_OIDC_REDIRECTURI` on the server. Each account has a separate
workspace. The generator, scanner, and active redirect URLs remain public.
Keep the public origin stable after you print a dynamic code.

## License

[GNU AGPL version 3](LICENSE.md). See [the upstream notice](LICENSE.starter)
for the Laravel starter files.
