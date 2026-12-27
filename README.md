# Yopem QR

Create and scan QR codes in your browser. Download a static code or save
a dynamic link so you can change its destination after printing.

![Yopem QR preview](./preview.png)

## Features

### Static codes

Encode text, contact details, or Wi-Fi settings without sending the
content to the server. Export the result as PNG or SVG.

### Image scanner

Choose an image and inspect the decoded text before opening a link.

### Dynamic links

Update the destination of a printed code and track redirect requests.

## Tech Stack

- **Backend**: Laravel for Rust 0.4
- **Frontend**: Inertia.js v3, React, and TypeScript
- **UI**: Yopem UI and StyleX
- **Database**: PostgreSQL
- **Authentication**: Optional Yopem Accounts sign-in via OIDC
- **Build tools**: Cargo, Vite Plus, and pnpm

## Prerequisites

### For Local Development

- Git and the Rust toolchain in `rust-toolchain.toml`
- [Vite Plus](https://viteplus.dev/) and the Node.js and pnpm versions in `package.json`
- A dedicated PostgreSQL database

### For Docker Setup

- Docker Engine with Docker Compose

## Installation

### Local Development Setup

```sh
git clone --branch refactor/migrate-to-rust https://github.com/yopem/qr.git
cd qr
```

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

### Docker Setup

Set `POSTGRES_PASSWORD` to a new value from
`openssl rand -hex 32`. Compose uses a separate `qr-studio-data` volume.
Run `docker compose build`, then `docker compose up -d db`. When the new
database is ready, run `docker compose run --rm --no-deps app migrate` and
`docker compose up -d app`.

## Environment Variables

Use `.env.example` as a template. Keep `.env` out of Git. Set `APP_URL`
to the browser origin, generate `APP_KEY` once, and check `DATABASE_URL`
before you run migrations.

### Sign in with Accounts

**With `AUTH_MODE=off` or unset, anyone who can reach the app can read,
change, and delete all codes in the shared workspace.** Use this mode only
on a trusted network.

For a public deployment, set `AUTH_MODE=true` and use HTTPS. Register the
exact `APP_URL` plus `/auth/callback` with [Accounts](https://accounts.yopem.com).
Set `OIDC_CLIENTS_CLIENT_ID`, `OIDC_CLIENTS_CLIENT_SECRET`,
and `OIDC_REDIRECT_URI` on the server. Each account has a separate
workspace. The generator, scanner, and active redirect URLs remain public.
Keep the public origin stable after you print a dynamic code.

## Usage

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

This version uses `yopem/starter` revision `d169322` as its baseline.

## Starter Template

Shared Laravel Rust code comes from [yopem/starter](https://github.com/yopem/starter).
Follow its consumer sync and browser smoke test instructions when you change
shared code. Keep this app’s routes, data, and access rules local.

## Available Commands

| Command | Purpose |
| --- | --- |
| `vp run dev` | Start local development servers. |
| `vp run build:ssr` | Build browser and server assets. |
| `vp run ssr` | Start the internal rendering server. |
| `vp run check` | Check formatting and lint rules. |
| `vp run types:check` | Check TypeScript types. |

### Production checks

Set `APP_NAME="Yopem QR"` and set `APP_URL` to the public HTTPS origin.
Make sure the reverse proxy and HTTP probes send the host from `APP_URL`.
A request with a loopback host can return `400` even when the app is ready.
Use `/up` for liveness and `/ready` for readiness. Check that the initial
HTML for `/` and `/scan` contains the page heading. The browser loads
saved codes separately. The old `/dashboard` address redirects to `/`.

## License

[GNU Affero General Public License v3.0 or later](LICENSE)
(`AGPL-3.0-or-later`).
