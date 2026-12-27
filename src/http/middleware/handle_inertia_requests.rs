use laravel::inertia::{self, Props, props};
use laravel::prelude::*;

use crate::config::accounts::Accounts;
use crate::services::accounts::{AccountProfile, SESSION_PROFILE, SESSION_SUBJECT};

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let session = request.session().ok();
        let signed_in = laravel::config().section::<Accounts>().enabled()
            && session
                .as_ref()
                .is_some_and(|session| session.get::<String>(SESSION_SUBJECT).is_some());
        let mut shared = props! {
            name => laravel::config().app.name.clone(),
            status => session.as_ref().and_then(|session| session.get::<String>("status")),
            menuSignedIn => signed_in,
        };
        if signed_in && matches!(request.path(), "/" | "/scan") {
            let profile = session
                .and_then(|session| session.get::<AccountProfile>(SESSION_PROFILE))
                .unwrap_or_default();
            shared.insert(
                "menuIdentity",
                inertia::defer(async move || Ok::<_, laravel::Error>(profile)),
            );
        }
        Ok(shared)
    }

    fn configure(&self, config: inertia::Config) -> inertia::Config {
        config.encrypt_history(true)
    }

    fn error_page(&self) -> Option<&str> {
        Some("error")
    }
}
