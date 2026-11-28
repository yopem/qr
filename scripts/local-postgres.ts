import { spawnSync } from "node:child_process"

import { localPostgresEnvironment } from "./local-postgres/env"

const engine = process.argv[2] ?? "podman"

if (engine !== "podman" && engine !== "docker") {
  console.error("Use bun run db:local [podman|docker].")
  process.exit(1)
}

const { status } = spawnSync(
  engine,
  [
    "compose",
    "--env-file",
    "/dev/null",
    "-p",
    "qr-local",
    "-f",
    "compose.yaml",
    "up",
    "-d",
    "--no-recreate",
    "postgres",
  ],
  {
    env: localPostgresEnvironment(),
    stdio: "ignore",
  },
)

if (status !== 0) {
  console.error(
    "Could not start local PostgreSQL. Check the Compose provider, port, and container status.",
  )
  process.exit(1)
}
