use laravel::testing::prelude::*;

#[laravel::test]
async fn the_welcome_page_renders(app: Application) {
    app.get("/")
        .await
        .assert_ok()
        .assert_header("x-frame-options", "DENY")
        .assert_header("referrer-policy", "strict-origin-when-cross-origin")
        .assert_header_contains("content-security-policy", "script-src 'self';")
        .assert_header_contains("content-security-policy", "connect-src 'self';")
        .assert_header_contains("content-security-policy", "worker-src 'self'")
        .assert_inertia()
        .component("welcome")
        .has("socialImageUrl")
        .has("signInEnabled")
        .has("canonicalUrl");
}

#[laravel::test]
async fn scanner_is_public_and_has_a_canonical_url(app: Application) {
    app.get("/scan")
        .await
        .assert_ok()
        .assert_inertia()
        .component("scan")
        .has("authEnabled")
        .has("canonicalUrl");
}

fn analytics_enabled() -> Application {
    app::testing::configure()
        .with_envs([
            ("PUBLIC_ANALYTICS_ENABLED", "true"),
            ("PUBLIC_ANALYTICS_PRIVACY_URL", "https://example.org/privacy"),
            ("PUBLIC_GA_MEASUREMENT_ID", "G-TESTSTARTER"),
            ("PUBLIC_UMAMI_SCRIPT_URL", "https://cloud.umami.is/script.js"),
            ("PUBLIC_UMAMI_WEBSITE_ID", "148e5d7f-e330-429e-b6ef-f3372927b8c2"),
        ])
        .create()
}

#[laravel::test(app = analytics_enabled)]
async fn analytics_does_not_add_browser_provider_origins(app: Application) {
    app.get("/")
        .await
        .assert_ok()
        .assert_header_contains("content-security-policy", "script-src 'self';")
        .assert_header_contains("content-security-policy", "connect-src 'self';");
}
