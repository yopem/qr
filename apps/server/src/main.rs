use std::{error::Error, future::IntoFuture, io, net::SocketAddr, time::Duration};

use qr_server::{config::Config, http};
use sea_orm::{ConnectOptions, Database};
use tokio::{net::TcpListener, signal, sync::oneshot, time::timeout};
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error + Send + Sync>> {
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info")),
        )
        .json()
        .init();
    let config = Config::from_env()?;
    let mut database = ConnectOptions::new(config.database_url);
    database
        .max_connections(16)
        .acquire_timeout(Duration::from_secs(3))
        .connect_timeout(Duration::from_secs(5))
        .sqlx_logging(false);
    let db = Database::connect(database)
        .await
        .map_err(|_| io::Error::other("Could not connect to PostgreSQL"))?;
    let app = http::router(db.clone(), config.auth, config.trusted_proxy_ip)?;
    let listener = TcpListener::bind(config.bind).await?;
    tracing::info!(service = "qr-api", address = %listener.local_addr()?, "API server ready");
    let (stopping, mut stop_started) = oneshot::channel();
    let server = axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    )
    .with_graceful_shutdown(async {
        shutdown().await;
        let _ = stopping.send(());
    })
    .into_future();
    tokio::pin!(server);
    tokio::select! {
        result = &mut server => result?,
        _ = &mut stop_started => match timeout(Duration::from_secs(35), &mut server).await {
            Ok(result) => result?,
            Err(_) => tracing::warn!("HTTP drain timed out"),
        },
    }
    timeout(Duration::from_secs(5), db.close())
        .await
        .map_err(|_| io::Error::other("PostgreSQL pool close timed out"))?
        .map_err(|_| io::Error::other("Could not close PostgreSQL pool"))?;
    Ok(())
}

async fn shutdown() {
    #[cfg(unix)]
    {
        match signal::unix::signal(signal::unix::SignalKind::terminate()) {
            Ok(mut terminate) => {
                tokio::select! {
                    result = signal::ctrl_c() => if result.is_err() { tracing::warn!("Could not handle interrupt") },
                    _ = terminate.recv() => {},
                }
                return;
            }
            Err(_) => tracing::warn!("Could not register termination signal"),
        }
    }
    if signal::ctrl_c().await.is_err() {
        tracing::warn!("Could not handle interrupt");
    }
}
