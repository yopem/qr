#[tokio::main]
async fn main() {
    sea_orm_migration::cli::run_cli(qr_migration::Migrator).await;
}
