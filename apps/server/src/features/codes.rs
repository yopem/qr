use std::sync::Arc;

use axum::{
    Extension, Json,
    extract::{
        Path, State,
        rejection::{JsonRejection, PathRejection},
    },
    http::{HeaderValue, StatusCode, header},
    response::{IntoResponse, Response},
};
use qr_db::{
    codes::{self, Code, CodeDetails, InvalidCode},
    users::User,
};
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;

use crate::{
    contract::ErrorResponse,
    http::{AppState, Failure},
};

#[derive(Serialize, ToSchema)]
pub(crate) struct CodeResponse {
    #[schema(pattern = "^[A-Za-z0-9_-]{21}$")]
    id: String,
    name: String,
    url: String,
    #[schema(minimum = 0, maximum = 9007199254740991i64)]
    scans: i64,
}

impl From<Code> for CodeResponse {
    fn from(code: Code) -> Self {
        Self {
            id: code.id,
            name: code.name,
            url: code.url,
            scans: code.scans,
        }
    }
}

#[derive(Deserialize, ToSchema)]
#[serde(deny_unknown_fields)]
pub(crate) struct CodeWrite {
    #[schema(min_length = 1, max_length = 120)]
    name: String,
    #[schema(format = "uri", min_length = 1, max_length = 2048)]
    url: String,
}

fn validated(body: Result<Json<CodeWrite>, JsonRejection>) -> Result<CodeDetails, Failure> {
    let Json(body) = body.map_err(|error| match error.status() {
        StatusCode::PAYLOAD_TOO_LARGE => {
            Failure(StatusCode::PAYLOAD_TOO_LARGE, "Request body is too large")
        }
        StatusCode::UNSUPPORTED_MEDIA_TYPE => Failure(
            StatusCode::UNSUPPORTED_MEDIA_TYPE,
            "Content-Type must be application/json",
        ),
        _ => Failure(StatusCode::BAD_REQUEST, "Send name and url as JSON strings"),
    })?;
    CodeDetails::new(&body.name, &body.url).map_err(|error| {
        let message = match error {
            InvalidCode::Name => "Name must have 1 to 120 characters and no control characters",
            InvalidCode::Url => "URL must be an absolute HTTP or HTTPS URL without credentials and at most 2048 bytes",
        };
        Failure(StatusCode::BAD_REQUEST, message)
    })
}

fn code_id(path: Result<Path<String>, PathRejection>) -> Result<String, Failure> {
    match path {
        Ok(Path(id)) if codes::valid_id(&id) => Ok(id),
        _ => Err(missing()),
    }
}

fn missing() -> Failure {
    Failure(StatusCode::NOT_FOUND, "Code not found")
}

#[utoipa::path(get, path = "/api/codes", security(("account_cookie" = [])), responses((status = 200, body = [CodeResponse]), (status = 401, body = ErrorResponse), (status = 429, body = ErrorResponse), (status = 503, body = ErrorResponse), (status = 504, body = ErrorResponse)))]
pub(crate) async fn list(
    State(state): State<Arc<AppState>>,
    Extension(user): Extension<User>,
) -> Result<Json<Vec<CodeResponse>>, Failure> {
    let codes = codes::list(&state.db, &user.id).await?;
    Ok(Json(codes.into_iter().map(CodeResponse::from).collect()))
}

#[utoipa::path(post, path = "/api/codes", security(("account_cookie" = [])), params(("Origin" = String, Header, description = "Must match the configured public origin")), request_body = CodeWrite, responses((status = 201, body = CodeResponse), (status = 400, body = ErrorResponse), (status = 401, body = ErrorResponse), (status = 403, body = ErrorResponse), (status = 413, body = ErrorResponse), (status = 415, body = ErrorResponse), (status = 429, body = ErrorResponse), (status = 503, body = ErrorResponse), (status = 504, body = ErrorResponse)))]
pub(crate) async fn create(
    State(state): State<Arc<AppState>>,
    Extension(user): Extension<User>,
    body: Result<Json<CodeWrite>, JsonRejection>,
) -> Result<(StatusCode, Json<CodeResponse>), Failure> {
    let details = validated(body)?;
    let code = codes::create(&state.db, &user.id, details).await?;
    Ok((StatusCode::CREATED, Json(code.into())))
}

#[utoipa::path(patch, path = "/api/codes/{id}", security(("account_cookie" = [])), params(("id" = String, Path), ("Origin" = String, Header, description = "Must match the configured public origin")), request_body = CodeWrite, responses((status = 200, body = CodeResponse), (status = 400, body = ErrorResponse), (status = 401, body = ErrorResponse), (status = 403, body = ErrorResponse), (status = 404, body = ErrorResponse), (status = 413, body = ErrorResponse), (status = 415, body = ErrorResponse), (status = 429, body = ErrorResponse), (status = 503, body = ErrorResponse), (status = 504, body = ErrorResponse)))]
pub(crate) async fn update(
    State(state): State<Arc<AppState>>,
    Extension(user): Extension<User>,
    path: Result<Path<String>, PathRejection>,
    body: Result<Json<CodeWrite>, JsonRejection>,
) -> Result<Json<CodeResponse>, Failure> {
    let id = code_id(path)?;
    let details = validated(body)?;
    let code = codes::update(&state.db, &user.id, &id, details)
        .await?
        .ok_or_else(missing)?;
    Ok(Json(code.into()))
}

#[utoipa::path(delete, path = "/api/codes/{id}", security(("account_cookie" = [])), params(("id" = String, Path), ("Origin" = String, Header, description = "Must match the configured public origin")), responses((status = 204), (status = 400, body = ErrorResponse), (status = 401, body = ErrorResponse), (status = 403, body = ErrorResponse), (status = 404, body = ErrorResponse), (status = 429, body = ErrorResponse), (status = 503, body = ErrorResponse), (status = 504, body = ErrorResponse)))]
pub(crate) async fn delete(
    State(state): State<Arc<AppState>>,
    Extension(user): Extension<User>,
    path: Result<Path<String>, PathRejection>,
) -> Result<StatusCode, Failure> {
    let id = code_id(path)?;
    if !codes::delete(&state.db, &user.id, &id).await? {
        return Err(missing());
    }
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(get, path = "/r/{id}", params(("id" = String, Path)), responses((status = 307, description = "Redirect to the saved URL and record one scan", headers(("Location" = String), ("Cache-Control" = String))), (status = 404, body = ErrorResponse), (status = 429, body = ErrorResponse), (status = 503, body = ErrorResponse), (status = 504, body = ErrorResponse)))]
pub(crate) async fn scan(
    State(state): State<Arc<AppState>>,
    path: Result<Path<String>, PathRejection>,
) -> Result<Response, Failure> {
    let id = code_id(path)?;
    redirect(codes::record_scan(&state.db, &id).await?)
}

#[utoipa::path(head, path = "/r/{id}", params(("id" = String, Path)), responses((status = 307, description = "Redirect without recording a scan", headers(("Location" = String), ("Cache-Control" = String))), (status = 404), (status = 429), (status = 503), (status = 504)))]
pub(crate) async fn preview(
    State(state): State<Arc<AppState>>,
    path: Result<Path<String>, PathRejection>,
) -> Result<Response, Failure> {
    let id = code_id(path)?;
    redirect(codes::destination(&state.db, &id).await?)
}

fn redirect(destination: Option<String>) -> Result<Response, Failure> {
    let destination = destination.ok_or_else(missing)?;
    let location = HeaderValue::from_str(&destination)
        .map_err(|_| Failure(StatusCode::SERVICE_UNAVAILABLE, "Redirect is unavailable"))?;
    Ok((
        StatusCode::TEMPORARY_REDIRECT,
        [(header::LOCATION, location)],
    )
        .into_response())
}
