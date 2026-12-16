use laravel::inertia::{self, props};
use laravel::model::create;
use laravel::prelude::*;
use nid::Nanoid;
use serde::Serialize;

use crate::config::{accounts::Accounts, public_url};
use crate::models::qr_code::QrCode;
use crate::services::accounts::SESSION_SUBJECT;

#[laravel::input(fills = QrCode)]
#[validate(anyone)]
pub struct CodeForm {
    #[validate(required, max_length(100))]
    name: String,
    #[validate(
        required,
        max_length(2048),
        url("https", "http"),
        regex(r"(?i)^https?://[^/?#@\s\\]+(?:[/?#][^\s\\]*)?$")
    )]
    destination: String,
    #[validate(required, one_of("active", "draft", "in_trash"))]
    status: String,
}

#[derive(Serialize)]
struct SavedCode {
    id: String,
    name: String,
    destination: String,
    status: String,
    scans: i64,
    url: String,
}

fn owner(session: &Session) -> laravel::Result<String> {
    if !laravel::config().section::<Accounts>().enabled() {
        return Ok("local".into());
    }
    let subject = session
        .get::<String>(SESSION_SUBJECT)
        .ok_or_else(|| laravel::abort(401))?;
    Ok(format!("accounts:{subject}"))
}

pub async fn index(session: Session) -> laravel::Result<impl IntoResponse> {
    let codes: Vec<_> = QrCode::query()
        .filter(QrCode::owner.eq(owner(&session)?))
        .order_by(QrCode::created_at.desc())
        .order_by(QrCode::id.desc())
        .get()
        .await?
        .into_iter()
        .map(|code| SavedCode {
            url: public_url(&format!("/r/{}", code.id)),
            id: code.id,
            name: code.name,
            destination: code.destination,
            status: code.status,
            scans: code.scans,
        })
        .collect();
    Ok(inertia::render(
        "dashboard",
        props! { codes, authEnabled => laravel::config().section::<Accounts>().enabled() },
    )
    .without_ssr()
    .with_header("cache-control", "no-store"))
}

pub async fn store(session: Session, Valid(form): Valid<CodeForm>) -> laravel::Result<Redirect> {
    let id: Nanoid = Nanoid::new();
    let owner = owner(&session)?;
    create!(QrCode {
        id: id.to_string(),
        owner,
        ..form
    })
    .await?;
    Ok(Redirect::to("/dashboard"))
}

pub async fn update(
    session: Session,
    Params(id): Params<String>,
    Valid(form): Valid<CodeForm>,
) -> laravel::Result<Redirect> {
    let mut codes = QrCode::query().filter(QrCode::id.eq(id) & QrCode::owner.eq(owner(&session)?));
    if form.status == "active" {
        codes = codes.filter(QrCode::status.ne("in_trash"));
    }
    let changed = codes.update().fill(&form).await?;
    if changed == 0 {
        return Err(laravel::abort(404));
    }
    Ok(Redirect::to("/dashboard"))
}

pub async fn destroy(session: Session, Params(id): Params<String>) -> laravel::Result<Redirect> {
    let deleted = QrCode::query()
        .filter(QrCode::id.eq(id) & QrCode::owner.eq(owner(&session)?) & QrCode::status.eq("in_trash"))
        .delete()
        .await?;
    if deleted == 0 {
        return Err(laravel::abort(404));
    }
    Ok(Redirect::to("/dashboard"))
}

pub async fn show(Params(id): Params<String>) -> laravel::Result<impl IntoResponse> {
    let code = QrCode::query()
        .filter(QrCode::id.eq(&id) & QrCode::status.eq("active"))
        .first_or_fail()
        .await?;
    let counted = QrCode::query()
        .filter(QrCode::id.eq(id) & QrCode::status.eq("active") & QrCode::destination.eq(&code.destination))
        .increment(QrCode::scans, 1)
        .await?;
    if counted == 0 {
        return Err(laravel::abort(404));
    }
    Ok(Redirect::to(code.destination).with_header("cache-control", "no-store"))
}
