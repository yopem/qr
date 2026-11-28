use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
    sea_query::Expr,
};
use url::Url;

mod code {
    use sea_orm::entity::prelude::*;

    #[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
    #[sea_orm(table_name = "dynamic_codes")]
    pub struct Model {
        #[sea_orm(primary_key, auto_increment = false)]
        pub id: String,
        pub owner_id: String,
        pub name: String,
        pub url: String,
        pub scans: i64,
    }

    #[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
    pub enum Relation {}

    impl ActiveModelBehavior for ActiveModel {}
}

const MAX_SCANS: i64 = 9_007_199_254_740_991;

pub struct Code {
    pub id: String,
    pub name: String,
    pub url: String,
    pub scans: i64,
}

impl From<code::Model> for Code {
    fn from(model: code::Model) -> Self {
        Self {
            id: model.id,
            name: model.name,
            url: model.url,
            scans: model.scans,
        }
    }
}

#[derive(Debug)]
pub enum InvalidCode {
    Name,
    Url,
}

pub struct CodeDetails {
    name: String,
    url: String,
}

impl CodeDetails {
    pub fn new(name: &str, url: &str) -> Result<Self, InvalidCode> {
        let name = name.trim();
        if name.is_empty() || name.chars().count() > 120 || name.chars().any(char::is_control) {
            return Err(InvalidCode::Name);
        }
        let url = url.trim();
        if url.len() > 2048
            || url.chars().any(char::is_control)
            || !(url.starts_with("https://") || url.starts_with("http://"))
        {
            return Err(InvalidCode::Url);
        }
        let url = Url::parse(url).map_err(|_| InvalidCode::Url)?;
        if url.host().is_none()
            || !url.username().is_empty()
            || url.password().is_some()
            || url.as_str().len() > 2048
        {
            return Err(InvalidCode::Url);
        }
        Ok(Self {
            name: name.to_owned(),
            url: url.into(),
        })
    }
}

pub fn valid_id(id: &str) -> bool {
    id.len() == 21
        && id
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || byte == b'-' || byte == b'_')
}

#[tracing::instrument(skip_all)]
pub async fn list(db: &DatabaseConnection, owner_id: &str) -> Result<Vec<Code>, sea_orm::DbErr> {
    let models = code::Entity::find()
        .filter(code::Column::OwnerId.eq(owner_id))
        .order_by_asc(code::Column::Id)
        .all(db)
        .await?;
    Ok(models.into_iter().map(Code::from).collect())
}

#[tracing::instrument(skip_all)]
pub async fn create(
    db: &DatabaseConnection,
    owner_id: &str,
    details: CodeDetails,
) -> Result<Code, sea_orm::DbErr> {
    let model = code::ActiveModel {
        id: Set(nid::Nanoid::<21>::new().to_string()),
        owner_id: Set(owner_id.to_owned()),
        name: Set(details.name),
        url: Set(details.url),
        scans: Set(0),
    }
    .insert(db)
    .await?;
    Ok(model.into())
}

#[tracing::instrument(skip_all)]
pub async fn update(
    db: &DatabaseConnection,
    owner_id: &str,
    id: &str,
    details: CodeDetails,
) -> Result<Option<Code>, sea_orm::DbErr> {
    let models = code::Entity::update_many()
        .col_expr(code::Column::Name, Expr::value(details.name))
        .col_expr(code::Column::Url, Expr::value(details.url))
        .filter(code::Column::OwnerId.eq(owner_id))
        .filter(code::Column::Id.eq(id))
        .exec_with_returning(db)
        .await?;
    Ok(models.into_iter().next().map(Code::from))
}

#[tracing::instrument(skip_all)]
pub async fn delete(
    db: &DatabaseConnection,
    owner_id: &str,
    id: &str,
) -> Result<bool, sea_orm::DbErr> {
    let result = code::Entity::delete_by_id(id)
        .filter(code::Column::OwnerId.eq(owner_id))
        .exec(db)
        .await?;
    Ok(result.rows_affected == 1)
}

#[tracing::instrument(skip_all)]
pub async fn record_scan(
    db: &DatabaseConnection,
    id: &str,
) -> Result<Option<String>, sea_orm::DbErr> {
    // Update and read the destination in one statement to keep concurrent scans and edits consistent.
    let models = code::Entity::update_many()
        .col_expr(
            code::Column::Scans,
            Expr::cust_with_values("LEAST(scans + 1, $1)", [MAX_SCANS]),
        )
        .filter(code::Column::Id.eq(id))
        .exec_with_returning(db)
        .await?;
    Ok(models.into_iter().next().map(|model| model.url))
}

#[tracing::instrument(skip_all)]
pub async fn destination(
    db: &DatabaseConnection,
    id: &str,
) -> Result<Option<String>, sea_orm::DbErr> {
    Ok(code::Entity::find_by_id(id)
        .one(db)
        .await?
        .map(|model| model.url))
}
