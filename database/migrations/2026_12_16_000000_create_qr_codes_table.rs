use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("qr_codes", |table| {
            table.string("id").primary();
            table.text("owner").index();
            table.string("name");
            table.text("destination");
            table.string("status");
            table.big_integer("scans").default(0);
            table.timestamps();
        })
        .await
}
