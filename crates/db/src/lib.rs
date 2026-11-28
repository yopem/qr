pub mod challenges;
pub mod codes;
pub mod sessions;
pub mod users;

#[derive(Debug)]
pub enum DbError {
    InvalidData,
    NotFound,
    Database(sea_orm::DbErr),
}

impl From<sea_orm::DbErr> for DbError {
    fn from(error: sea_orm::DbErr) -> Self {
        Self::Database(error)
    }
}
