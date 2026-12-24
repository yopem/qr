use laravel::model::create;
use laravel::prelude::*;
use laravel::{db, inertia};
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
    #[validate(required, one_of(["active", "draft", "in_trash"]))]
    status: String,
}

#[derive(Serialize)]
pub(super) struct SavedCode {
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

pub(super) async fn list(owner: Option<String>) -> laravel::Result<Vec<SavedCode>> {
    let Some(owner) = owner else {
        return Ok(Vec::new());
    };
    let codes = QrCode::query()
        .filter(QrCode::owner.eq(owner))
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
    Ok(codes)
}

pub(super) fn current_owner(session: &Session) -> Option<String> {
    owner(session).ok()
}

pub async fn store(session: Session, Valid(form): Valid<CodeForm>) -> laravel::Result<Redirect> {
    let id: Nanoid = Nanoid::new();
    let owner = owner(&session)?;
    db::transaction(async |_| {
        create!(QrCode {
            id: id.to_string(),
            owner,
            ..form
        })
        .await?;
        Ok(())
    })
    .await?;
    inertia::flash("createdCodeId", id.to_string())?;
    Ok(Redirect::to("/"))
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
    let changed = db::transaction(async |_| codes.update().fill(&form).await).await?;
    if changed == 0 {
        return Err(laravel::abort(404));
    }
    Ok(Redirect::to("/"))
}

pub async fn destroy(session: Session, Params(id): Params<String>) -> laravel::Result<Redirect> {
    let deleted = db::transaction(async |_| {
        QrCode::query()
            .filter(QrCode::id.eq(id) & QrCode::owner.eq(owner(&session)?) & QrCode::status.eq("in_trash"))
            .delete()
            .await
    })
    .await?;
    if deleted == 0 {
        return Err(laravel::abort(404));
    }
    Ok(Redirect::to("/"))
}

pub async fn show(Params(id): Params<String>) -> laravel::Result<impl IntoResponse> {
    let code = QrCode::query()
        .filter(QrCode::id.eq(&id) & QrCode::status.eq("active"))
        .first_or_fail()
        .await?;
    // A transaction prevents a lost-connection retry from counting one scan twice.
    let counted = db::transaction(async |_| {
        QrCode::query()
            .filter(QrCode::id.eq(id) & QrCode::status.eq("active") & QrCode::destination.eq(&code.destination))
            .increment(QrCode::scans, 1)
            .await
    })
    .await?;
    if counted == 0 {
        return Err(laravel::abort(404));
    }
    Ok(Redirect::to(code.destination).with_header("cache-control", "no-store"))
}
