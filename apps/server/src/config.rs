use std::{
    env, io,
    net::{IpAddr, SocketAddr},
};

use base64::{Engine as _, engine::general_purpose::STANDARD};
use url::Url;

pub struct Config {
    pub bind: SocketAddr,
    pub database_url: String,
    pub trusted_proxy_ip: Option<IpAddr>,
    pub auth: AuthConfig,
}

pub struct AuthConfig {
    pub public_origin: Url,
    pub issuer: Url,
    pub client_id: String,
    pub callback_url: Url,
    pub session_key: [u8; 32],
}

impl Config {
    pub fn from_env() -> Result<Self, io::Error> {
        let bind = optional("API_BIND")?
            .unwrap_or_else(|| "127.0.0.1:18002".to_owned())
            .parse()
            .map_err(|_| invalid("API_BIND"))?;
        let trusted_proxy_ip = optional("TRUSTED_PROXY_IP")?
            .map(|ip| ip.parse())
            .transpose()
            .map_err(|_| invalid("TRUSTED_PROXY_IP"))?;
        let database_url = required("DATABASE_URL")?;
        let database = Url::parse(&database_url).map_err(|_| invalid("DATABASE_URL"))?;
        if !matches!(database.scheme(), "postgres" | "postgresql") {
            return Err(invalid("DATABASE_URL"));
        }
        let public_origin =
            Url::parse(&required("PUBLIC_ORIGIN")?).map_err(|_| invalid("PUBLIC_ORIGIN"))?;
        let local = matches!(
            public_origin.host_str(),
            Some("localhost" | "127.0.0.1" | "[::1]")
        );
        if (public_origin.scheme() != "https" && !(public_origin.scheme() == "http" && local))
            || public_origin.host().is_none()
            || !public_origin.username().is_empty()
            || public_origin.password().is_some()
            || public_origin.path() != "/"
            || public_origin.query().is_some()
            || public_origin.fragment().is_some()
        {
            return Err(invalid("PUBLIC_ORIGIN"));
        }
        let callback_url = public_origin
            .join("/auth/callback")
            .map_err(|_| invalid("PUBLIC_ORIGIN"))?;
        let issuer =
            Url::parse("https://auth.yopem.com/").map_err(|_| invalid("OpenAuth issuer"))?;
        let client_id = optional("AUTH_CLIENT_ID")?.unwrap_or_else(|| "yopem".to_owned());
        if client_id.trim().is_empty()
            || client_id.len() > 512
            || client_id.chars().any(char::is_control)
        {
            return Err(invalid("AUTH_CLIENT_ID"));
        }
        let session_key = STANDARD
            .decode(required("AUTH_SESSION_KEY")?)
            .map_err(|_| invalid("AUTH_SESSION_KEY"))?
            .try_into()
            .map_err(|_| invalid("AUTH_SESSION_KEY"))?;
        if session_key == [0; 32] {
            return Err(invalid("AUTH_SESSION_KEY"));
        }
        Ok(Self {
            bind,
            database_url,
            trusted_proxy_ip,
            auth: AuthConfig {
                public_origin,
                issuer,
                client_id,
                callback_url,
                session_key,
            },
        })
    }
}

fn optional(name: &str) -> Result<Option<String>, io::Error> {
    match env::var(name) {
        Ok(value) => Ok(Some(value)),
        Err(env::VarError::NotPresent) => Ok(None),
        Err(env::VarError::NotUnicode(_)) => Err(invalid(name)),
    }
}

fn required(name: &str) -> Result<String, io::Error> {
    optional(name)?.ok_or_else(|| invalid(name))
}

fn invalid(name: &str) -> io::Error {
    io::Error::new(
        io::ErrorKind::InvalidInput,
        format!("Invalid or missing {name}"),
    )
}
