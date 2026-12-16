use laravel::testing::prelude::*;
use serde_json::json;

fn auth_off() -> Application {
    app::testing::configure().with_env("AUTH_MODE", "off").create()
}

fn auth_on() -> Application {
    app::testing::configure()
        .with_envs([
            ("AUTH_MODE", "true"),
            ("APP_URL", "http://localhost:8011"),
            ("TINYAUTH_OIDC_CLIENTS_QR_CLIENTID", "qr-test"),
            ("TINYAUTH_OIDC_CLIENTS_QR_CLIENTSECRET", "test-secret"),
            ("TINYAUTH_OIDC_REDIRECTURI", "http://localhost:8011/auth/callback"),
        ])
        .create()
}

#[laravel::test(app = auth_off)]
async fn dashboard_is_available_without_authentication(app: Application) {
    app.get("/dashboard")
        .await
        .assert_ok()
        .assert_header("cache-control", "no-store")
        .assert_inertia()
        .component("dashboard")
        .equals("authEnabled", false)
        .has("codes");
    app.get("/account").await.assert_not_found();
}

#[laravel::test(app = auth_on)]
async fn dashboard_and_code_writes_require_an_account(app: Application) {
    app.get("/dashboard").await.assert_redirect_to("/auth/login");
    app.post("/codes").await.assert_redirect_to("/auth/login");
    app.patch("/codes/missing").await.assert_redirect_to("/auth/login");
    app.delete("/codes/missing").await.assert_redirect_to("/auth/login");
}

#[laravel::test(app = auth_on)]
async fn dashboard_accepts_a_verified_account(app: Application) {
    app.get("/dashboard")
        .with_session(json!({ "yopem_subject": "owner-a" }))
        .await
        .assert_ok()
        .assert_inertia()
        .component("dashboard")
        .equals("authEnabled", true)
        .has("codes");
}

#[laravel::test(app = auth_off)]
async fn missing_redirect_is_not_found(app: Application) {
    app.get("/r/missing").await.assert_not_found();
}

#[laravel::test(app = auth_off)]
async fn codes_keep_their_scan_link_until_permanently_deleted(app: Application) {
    let fields = |destination, status| [("name", "Menu"), ("destination", destination), ("status", status)];
    app.post("/codes")
        .form(fields("javascript:alert(1)", "active"))
        .await
        .assert_invalid(&["destination"]);
    app.post("/codes")
        .form(fields("https://example.org/menu", "active"))
        .await
        .assert_redirect_to("/dashboard");
    let dashboard = app.get("/dashboard").await;
    let page = dashboard.assert_inertia();
    let code = &page.page().props["codes"][0];
    let id = code["id"].as_str().unwrap();
    let scan = format!("/r/{id}");
    let edit = format!("/codes/{id}");
    assert!(code["url"].as_str().unwrap().ends_with(&scan));
    app.get(&scan)
        .await
        .assert_redirect_to("https://example.org/menu")
        .assert_header("cache-control", "no-store");
    app.delete(&edit).await.assert_not_found();
    app.patch(&edit)
        .form(fields("https://example.org/new", "draft"))
        .await
        .assert_redirect_to("/dashboard");
    app.get(&scan).await.assert_not_found();
    app.patch(&edit)
        .form(fields("https://example.org/new", "in_trash"))
        .await
        .assert_redirect_to("/dashboard");
    app.patch(&edit)
        .form(fields("https://example.org/new", "active"))
        .await
        .assert_not_found();
    app.get(&scan).await.assert_not_found();
    app.patch(&edit)
        .form(fields("https://example.org/new", "draft"))
        .await
        .assert_redirect_to("/dashboard");
    app.get("/dashboard")
        .await
        .assert_inertia()
        .equals("codes.0.status", "draft");
    app.get(&scan).await.assert_not_found();
    app.patch(&edit)
        .form(fields("https://example.org/new", "active"))
        .await
        .assert_redirect_to("/dashboard");
    app.get(&scan).await.assert_redirect_to("https://example.org/new");
    app.get("/dashboard").await.assert_inertia().equals("codes.0.scans", 2);
    app.patch(&edit)
        .form(fields("https://example.org/new", "in_trash"))
        .await
        .assert_redirect_to("/dashboard");
    app.get(&scan).await.assert_not_found();
    app.delete(&edit).await.assert_redirect_to("/dashboard");
    app.get("/dashboard").await.assert_inertia().equals("codes", json!([]));
}

#[laravel::test(app = auth_on)]
async fn codes_are_private_to_their_owner(app: Application) {
    let owner = json!({"yopem_subject":"owner"});
    let other = json!({"yopem_subject":"other"});
    let fields = [
        ("name", "Private"),
        ("destination", "https://example.org/"),
        ("status", "active"),
    ];
    app.post("/codes")
        .with_session(owner.clone())
        .form(fields)
        .await
        .assert_redirect_to("/dashboard");
    let dashboard = app.get("/dashboard").with_session(owner).await;
    let id = dashboard.assert_inertia().page().props["codes"][0]["id"]
        .as_str()
        .unwrap()
        .to_owned();
    let path = format!("/codes/{id}");
    app.get("/dashboard")
        .with_session(other.clone())
        .await
        .assert_inertia()
        .equals("codes", json!([]));
    app.patch(&path)
        .with_session(other.clone())
        .form(fields)
        .await
        .assert_not_found();
    app.delete(&path).with_session(other).await.assert_not_found();
    app.get(format!("/r/{id}"))
        .await
        .assert_redirect_to("https://example.org/");
}
