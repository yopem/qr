use axum::Json;
use serde::Serialize;
use utoipa::{
    Modify, OpenApi, ToSchema,
    openapi::{
        self,
        security::{ApiKey, ApiKeyValue, SecurityScheme},
    },
};

use crate::{features::codes, http, platform::auth};

#[derive(Serialize, ToSchema)]
pub struct ErrorResponse {
    pub error: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub request_id: Option<String>,
}

#[derive(OpenApi)]
#[openapi(
    info(title = "Yopem QR API"),
    paths(codes::list, codes::create, codes::update, codes::delete, codes::scan, codes::preview,
        auth::login, auth::callback, auth::logout, http::health, http::ready),
    components(schemas(codes::CodeResponse, codes::CodeWrite, ErrorResponse)),
    modifiers(&CookieSecurity)
)]
struct Api;

struct CookieSecurity;

impl Modify for CookieSecurity {
    fn modify(&self, specification: &mut openapi::OpenApi) {
        if let Some(components) = specification.components.as_mut() {
            components.add_security_scheme(
                "account_cookie",
                SecurityScheme::ApiKey(ApiKey::Cookie(ApiKeyValue::new(auth::SESSION_COOKIE))),
            );
        }
    }
}

pub fn openapi() -> openapi::OpenApi {
    Api::openapi()
}

pub(crate) async fn spec() -> Json<openapi::OpenApi> {
    Json(openapi())
}
