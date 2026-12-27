use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use super::codes;

use crate::config::{accounts::Accounts, public_url};

pub async fn show(session: Session) -> Page {
    let owner = codes::current_owner(&session);
    let can_manage_codes = owner.is_some();
    inertia::render(
        "welcome",
        props! {
            canonicalUrl => public_url("/"),
            socialImageUrl => public_url("/og.png"),
            canManageCodes => can_manage_codes,
            codes => inertia::defer(async move || codes::list(owner).await),
            signInEnabled => laravel::config().section::<Accounts>().enabled(),
        },
    )
    .with_header("cache-control", "no-store")
}

pub async fn scan() -> Page {
    inertia::render(
        "scan",
        props! {
            canonicalUrl => public_url("/scan"),
            authEnabled => laravel::config().section::<Accounts>().enabled(),
        },
    )
    .with_header("cache-control", "no-store")
}
