function invalidDatabaseUrl(): never {
  console.error(
    "Set DATABASE_URL to a PostgreSQL URL for qr on 127.0.0.1 with a password and an explicit port.",
  )
  process.exit(1)
}

export function localPostgresEnvironment() {
  const value = process.env.DATABASE_URL ?? ""
  const database = URL.parse(value) ?? invalidDatabaseUrl()

  if (
    (database.protocol !== "postgresql:" &&
      database.protocol !== "postgres:") ||
    database.hostname !== "127.0.0.1" ||
    database.username !== "qr" ||
    database.pathname !== "/qr" ||
    !database.port ||
    database.port === "0" ||
    database.search ||
    database.hash
  ) {
    invalidDatabaseUrl()
  }

  let password: string

  try {
    password = decodeURIComponent(database.password)
  } catch {
    invalidDatabaseUrl()
  }

  if (!password || /\p{Cc}/u.test(password)) {
    invalidDatabaseUrl()
  }

  return {
    ...process.env,
    DATABASE_URL: undefined,
    AUTH_SESSION_KEY: undefined,
    QR_POSTGRES_PORT: database.port,
    QR_POSTGRES_PASSWORD: password,
  }
}
