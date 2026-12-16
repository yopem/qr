use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct QrCode {
    pub id: String,
    #[serde(skip)]
    pub owner: String,
    pub name: String,
    pub destination: String,
    pub status: String,
    #[default]
    pub scans: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
