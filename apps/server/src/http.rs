use std::{
    collections::HashMap,
    net::{IpAddr, SocketAddr},
    sync::{Arc, Mutex},
    time::Duration,
};

use axum::{
    Json, Router,
    extract::{ConnectInfo, DefaultBodyLimit, MatchedPath, Request, State},
    http::{HeaderMap, HeaderValue, Method, StatusCode, header},
    middleware::{self, Next},
    response::{IntoResponse, Response},
    routing::{get, patch},
};
use nid::Nanoid;
use sea_orm::{ConnectionTrait, DatabaseConnection};
use tokio::{
    sync::Semaphore,
    time::{Instant, timeout},
};
use tracing::Instrument;

use crate::{
    contract::{self, ErrorResponse},
    features::codes,
    platform::auth::{self, AuthService},
};

pub(crate) struct AppState {
    pub(crate) db: DatabaseConnection,
    auth: Arc<AuthService>,
    origin: String,
    trusted_proxy_ip: Option<IpAddr>,
    limits: Mutex<RateLimits>,
    capacity: Semaphore,
}

#[derive(Hash, PartialEq, Eq)]
enum RateKey {
    Address(IpAddr, bool),
    Account(String),
}

struct RateLimits {
    window_start: Instant,
    counts: HashMap<RateKey, u16>,
}

impl AppState {
    fn allow(&self, key: RateKey, limit: u16) -> Result<(), Failure> {
        let mut limits = self
            .limits
            .lock()
            .map_err(|_| Failure(StatusCode::SERVICE_UNAVAILABLE, "Rate limit is unavailable"))?;
        if limits.window_start.elapsed() >= Duration::from_secs(60) {
            limits.window_start = Instant::now();
            limits.counts.clear();
        }
        if limits.counts.len() >= 16_384 && !limits.counts.contains_key(&key) {
            return Err(Failure(
                StatusCode::TOO_MANY_REQUESTS,
                "Retry in one minute",
            ));
        }
        let count = limits.counts.entry(key).or_default();
        if *count >= limit {
            return Err(Failure(
                StatusCode::TOO_MANY_REQUESTS,
                "Retry in one minute",
            ));
        }
        *count += 1;
        Ok(())
    }
}

pub fn router(
    db: DatabaseConnection,
    config: crate::config::AuthConfig,
    trusted_proxy_ip: Option<IpAddr>,
) -> Result<Router, auth::AuthError> {
    let origin = config.public_origin.origin().ascii_serialization();
    let auth = Arc::new(AuthService::new(db.clone(), config)?);
    let state = Arc::new(AppState {
        db,
        auth: auth.clone(),
        origin,
        trusted_proxy_ip,
        limits: Mutex::new(RateLimits {
            window_start: Instant::now(),
            counts: HashMap::new(),
        }),
        capacity: Semaphore::new(128),
    });
    let protected = Router::new()
        .route("/api/codes", get(codes::list).post(codes::create))
        .route(
            "/api/codes/{id}",
            patch(codes::update).delete(codes::delete),
        )
        .route_layer(middleware::from_fn_with_state(state.clone(), account));
    Ok(Router::new()
        .merge(protected)
        .route("/r/{id}", get(codes::scan).head(codes::preview))
        .route("/health", get(health))
        .route("/ready", get(ready))
        .route("/openapi.json", get(contract::spec))
        .with_state(state.clone())
        .merge(auth::router(auth))
        .fallback(not_found)
        .method_not_allowed_fallback(method_not_allowed)
        .layer(DefaultBodyLimit::max(12 * 1024))
        .layer(middleware::from_fn_with_state(state, request_boundary)))
}

pub(crate) struct Failure(pub(crate) StatusCode, pub(crate) &'static str);

impl From<sea_orm::DbErr> for Failure {
    fn from(_: sea_orm::DbErr) -> Self {
        Self(StatusCode::SERVICE_UNAVAILABLE, "Database is unavailable")
    }
}

impl IntoResponse for Failure {
    fn into_response(self) -> Response {
        let mut response = (
            self.0,
            Json(ErrorResponse {
                error: self.1.to_owned(),
                request_id: None,
            }),
        )
            .into_response();
        if self.0 == StatusCode::TOO_MANY_REQUESTS {
            response
                .headers_mut()
                .insert(header::RETRY_AFTER, HeaderValue::from_static("60"));
        }
        response
    }
}

pub(crate) fn same_origin(headers: &HeaderMap, origin: &str) -> bool {
    let origins = headers.get_all(header::ORIGIN);
    let mut values = origins.iter();
    values.next().and_then(|value| value.to_str().ok()) == Some(origin) && values.next().is_none()
}

async fn account(
    State(state): State<Arc<AppState>>,
    mut request: Request,
    next: Next,
) -> Result<Response, Failure> {
    if matches!(
        *request.method(),
        Method::POST | Method::PATCH | Method::DELETE
    ) && !same_origin(request.headers(), &state.origin)
    {
        return Err(Failure(
            StatusCode::FORBIDDEN,
            "A same-origin request is required",
        ));
    }
    let user = state
        .auth
        .authenticate(request.headers())
        .await
        .map_err(|error| Failure(error.status(), error.public_message()))?
        .ok_or(Failure(StatusCode::UNAUTHORIZED, "Sign-in is required"))?;
    state.allow(RateKey::Account(user.id.clone()), 120)?;
    request.extensions_mut().insert(user);
    Ok(next.run(request).await)
}

async fn request_boundary(
    State(state): State<Arc<AppState>>,
    mut request: Request,
    next: Next,
) -> Response {
    let started = Instant::now();
    let request_id = Nanoid::<21>::new();
    request.extensions_mut().insert(request_id);
    let id_header =
        HeaderValue::from_str(request_id.as_str()).expect("Nanoid uses header-safe ASCII");
    request
        .headers_mut()
        .insert("x-request-id", id_header.clone());
    let method = request.method().as_str().to_owned();
    let route = request
        .extensions()
        .get::<MatchedPath>()
        .map_or("unmatched", MatchedPath::as_str)
        .to_owned();
    let span = tracing::info_span!("http.request", service = "qr-api", release = env!("CARGO_PKG_VERSION"), %request_id, method, route);
    let mut response = async {
        if !matches!(route.as_str(), "/health" | "/ready") {
            let ip = client_ip(&state, &request)?;
            let auth = route.starts_with("/auth/");
            state.allow(RateKey::Address(ip, auth), if auth { 30 } else { 240 })?;
        }
        let _permit = state
            .capacity
            .try_acquire()
            .map_err(|_| Failure(StatusCode::SERVICE_UNAVAILABLE, "Server is busy"))?;
        timeout(Duration::from_secs(30), next.run(request))
            .await
            .map_err(|_| Failure(StatusCode::GATEWAY_TIMEOUT, "Request timed out"))
    }
    .instrument(span)
    .await
    .unwrap_or_else(IntoResponse::into_response);
    let headers = response.headers_mut();
    headers.insert("x-request-id", id_header);
    headers.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    headers.insert(
        header::REFERRER_POLICY,
        HeaderValue::from_static("no-referrer"),
    );
    headers.insert(
        header::X_CONTENT_TYPE_OPTIONS,
        HeaderValue::from_static("nosniff"),
    );
    headers.insert(
        header::CONTENT_SECURITY_POLICY,
        HeaderValue::from_static("default-src 'none'; frame-ancestors 'none'"),
    );
    tracing::info!(service = "qr-api", %request_id, method, route, status = response.status().as_u16(), duration_ms = started.elapsed().as_secs_f64() * 1000.0, "Request complete");
    response
}

fn client_ip(state: &AppState, request: &Request) -> Result<IpAddr, Failure> {
    let peer = request
        .extensions()
        .get::<ConnectInfo<SocketAddr>>()
        .ok_or(Failure(
            StatusCode::SERVICE_UNAVAILABLE,
            "Client address is unavailable",
        ))?
        .0
        .ip();
    if Some(peer) != state.trusted_proxy_ip {
        return Ok(peer);
    }
    let forwarded = request.headers().get_all("x-real-ip");
    let mut values = forwarded.iter();
    let address = values
        .next()
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.parse().ok());
    match (address, values.next()) {
        (Some(ip), None) => Ok(ip),
        _ => Err(Failure(
            StatusCode::BAD_REQUEST,
            "Client address is invalid",
        )),
    }
}

#[utoipa::path(get, path = "/health", responses((status = 200), (status = 503, body = ErrorResponse), (status = 504, body = ErrorResponse)))]
pub(crate) async fn health() -> StatusCode {
    StatusCode::OK
}

#[utoipa::path(get, path = "/ready", responses((status = 200), (status = 503, body = ErrorResponse), (status = 504, body = ErrorResponse)))]
pub(crate) async fn ready(State(state): State<Arc<AppState>>) -> Result<StatusCode, Failure> {
    state
        .db
        .execute_unprepared("SELECT id FROM dynamic_codes LIMIT 0")
        .await?;
    Ok(StatusCode::OK)
}

async fn not_found() -> Failure {
    Failure(StatusCode::NOT_FOUND, "Route not found")
}

pub(crate) async fn method_not_allowed() -> Failure {
    Failure(StatusCode::METHOD_NOT_ALLOWED, "Method not allowed")
}
