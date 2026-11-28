use sea_orm_migration::prelude::*;

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        let db = manager.get_connection();
        db.execute_unprepared(
            "CREATE TABLE dynamic_codes (
                id TEXT PRIMARY KEY CHECK (id ~ '^[A-Za-z0-9_-]{21}$'),
                owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
                url TEXT NOT NULL CHECK (octet_length(url) BETWEEN 1 AND 2048),
                scans BIGINT NOT NULL DEFAULT 0 CHECK (scans BETWEEN 0 AND 9007199254740991)
            )",
        )
        .await?;
        db.execute_unprepared(
            "CREATE INDEX dynamic_codes_owner_id_idx ON dynamic_codes (owner_id, id)",
        )
        .await?;
        Ok(())
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .get_connection()
            .execute_unprepared("DROP TABLE dynamic_codes")
            .await?;
        Ok(())
    }
}
