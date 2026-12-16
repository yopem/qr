use laravel::inertia::{self, Page, props};

use crate::config::{accounts::Accounts, public_url};

pub async fn show() -> Page {
    inertia::render(
        "welcome",
        props! {
            canonicalUrl => public_url("/"),
            socialImageUrl => public_url("/og.png"),
            signInEnabled => laravel::config().section::<Accounts>().enabled(),
        },
    )
}

pub async fn scan() -> Page {
    inertia::render(
        "scan",
        props! {
            canonicalUrl => public_url("/scan"),
            authEnabled => laravel::config().section::<Accounts>().enabled(),
        },
    )
}
