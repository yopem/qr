use sea_orm_migration::prelude::*;

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        let db = manager.get_connection();
        for sql in [
            "CREATE TABLE users (
                id TEXT PRIMARY KEY CHECK (id ~ '^[A-Za-z0-9_-]{21}$'),
                issuer TEXT NOT NULL, subject TEXT NOT NULL, name TEXT,
                UNIQUE (issuer, subject)
            )",
            "CREATE TABLE auth_sessions (
                id_hash TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                sealed_tokens TEXT NOT NULL, expires_at_ms BIGINT NOT NULL
            )",
            "CREATE INDEX auth_sessions_user_id_idx ON auth_sessions (user_id)",
            "CREATE INDEX auth_sessions_expires_at_idx ON auth_sessions (expires_at_ms)",
            "CREATE TABLE oauth_challenges (
                state_hash TEXT PRIMARY KEY, expires_at_ms BIGINT NOT NULL
            )",
            "CREATE INDEX oauth_challenges_expires_at_idx ON oauth_challenges (expires_at_ms)",
        ] {
            db.execute_unprepared(sql).await?;
        }
        Ok(())
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        let db = manager.get_connection();
        for sql in [
            "DROP TABLE oauth_challenges",
            "DROP TABLE auth_sessions",
            "DROP TABLE users",
        ] {
            db.execute_unprepared(sql).await?;
        }
        Ok(())
    }
}
