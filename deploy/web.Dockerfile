FROM debian:bookworm-slim@sha256:c67e92c8099ba22853ab4cfda7cfb494d253d6012ca82dee98ba8976772af018 AS runtime
COPY --chmod=755 .container/bun /usr/local/bin/bun
WORKDIR /app

FROM rust:1.97.1-bookworm@sha256:408fe88047cef61a2087653b0c5255fa51c0f2d6d94ddedd7a2562a9b91a46f6 AS build
COPY --from=runtime /usr/local/bin/bun /usr/local/bin/bun
RUN test "$(bun --revision)" = "1.4.6-canary.1+3f3202e42"
WORKDIR /app
COPY package.json bun.lock bunfig.toml tsconfig.json turbo.json ./
COPY apps/server/package.json ./apps/server/package.json
COPY apps/web ./apps/web
COPY packages ./packages
RUN bun install --frozen-lockfile
ARG PUBLIC_ORIGIN
RUN NODE_ENV=production bun run --cwd apps/web build

FROM runtime
COPY --from=build /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
COPY --from=build /lib/x86_64-linux-gnu/libgcc_s.so.1 /lib/x86_64-linux-gnu/libgcc_s.so.1
COPY --from=build /app/apps/web/.output ./.output
USER 65532:65532
CMD ["bun", "--no-env-file", ".output/server/index.mjs"]
