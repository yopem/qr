use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::http::handlers::{account, analytics, codes, service_worker, session, site_index, welcome};
use crate::http::middleware::{require_account, require_dashboard_access};

pub fn routes(route: &mut Router) {
    route
        .get("/", welcome::show)
        .middleware(Throttle::per_minute(60).bucket("welcome"))
        .middleware(session::check_accounts);
    route
        .post("/analytics/events", analytics::store)
        .middleware(Throttle::per_minute(60).bucket("analytics"));
    route
        .get("/scan", welcome::scan)
        .middleware(Throttle::per_minute(60).bucket("scanner"))
        .middleware(session::check_accounts);
    route.get("/dashboard", async || {
        Redirect::to("/").with_header("cache-control", "no-store")
    });
    route
        .post("/codes", codes::store)
        .middleware(require_dashboard_access)
        .middleware(Throttle::per_minute(30).bucket("codes"));
    route
        .patch("/codes/{id}", codes::update)
        .middleware(require_dashboard_access)
        .middleware(Throttle::per_minute(60).bucket("code-edit"));
    route
        .delete("/codes/{id}", codes::destroy)
        .middleware(require_dashboard_access)
        .middleware(Throttle::per_minute(30).bucket("code-delete"));
    route
        .get("/r/{id}", codes::show)
        .middleware(Throttle::per_minute(120).bucket("redirects"));
    route.get("/sw.js", service_worker::show);
    route.get("/robots.txt", site_index::robots);
    route.get("/sitemap.xml", site_index::sitemap);
    route.get("/account", account::show).middleware(require_account);
    route
        .get("/auth/login", session::create)
        .middleware(Throttle::per_minute(12).bucket("oidc-login"));
    route
        .get("/auth/callback", session::callback)
        .middleware(Throttle::per_minute(12).bucket("oidc-callback"));
    route.post("/auth/logout", session::destroy);
    route.view("/signed-out", "signed-out");

    route.fallback(async || laravel::abort(404));
}
