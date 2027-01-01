//! Prices from poe.ninja's public PoE2 API (economy overviews). Fetched here and not in the
//! webview, which poe.ninja doesn't allow (no CORS). Read-only, a few requests an hour at most.

use serde_json::Value;
use tauri_plugin_http::reqwest;

const API: &str = "https://poe.ninja/poe2/api";
/// Overviews the app reads: every category of poe.ninja's PoE2 economy (currency, fragments,
/// abyssal bones, uncut and lineage gems, essences, soul cores, idols, runes, omens, expedition,
/// liquid emotions, catalysts, verisium, forgemarks).
const CATEGORIES: [&str; 15] = ["Currency", "Fragments", "Abyss", "UncutGems", "LineageSupportGems", "Essences", "SoulCores", "Idols", "Runes", "Ritual", "Expedition", "Delirium", "Breach", "Verisium", "Forgemarks"];

async fn get(url: reqwest::Url) -> Result<Value, String> {
    let client = reqwest::Client::builder()
        .user_agent(concat!("LazyPoe2/", env!("CARGO_PKG_VERSION"), " (github.com/andyanthoine/LazyPoe2)"))
        .timeout(std::time::Duration::from_secs(15))
        .build()
        .map_err(|e| e.to_string())?;
    let response = client.get(url).send().await.map_err(|e| e.to_string())?;
    if !response.status().is_success() {
        return Err(format!("poe.ninja answered {}", response.status()));
    }
    let body = response.bytes().await.map_err(|e| e.to_string())?;
    serde_json::from_slice(&body).map_err(|e| e.to_string())
}

/// Trade leagues poe.ninja has prices for (current league, its hardcore version, Standard…).
#[tauri::command]
pub async fn price_leagues() -> Result<Value, String> {
    let url = reqwest::Url::parse(&format!("{API}/data/index-state")).map_err(|e| e.to_string())?;
    let state = get(url).await?;
    Ok(state.get("economyLeagues").cloned().unwrap_or(Value::Array(Vec::new())))
}

/// One price overview of a league: items, their value in the primary currency, and its rates.
#[tauri::command]
pub async fn price_overview(league: String, category: String) -> Result<Value, String> {
    if !CATEGORIES.contains(&category.as_str()) {
        return Err(format!("unknown price category {category}"));
    }
    let url = reqwest::Url::parse_with_params(
        &format!("{API}/economy/exchange/current/overview"),
        &[("league", league.as_str()), ("type", category.as_str())],
    )
    .map_err(|e| e.to_string())?;
    get(url).await
}

/// The uniques of one kind, with their prices (ritual/mod.rs: beta only).
#[cfg(debug_assertions)]
pub async fn unique_overview(league: &str, kind: &str) -> Result<Value, String> {
    let url = reqwest::Url::parse_with_params(&format!("{API}/economy/stash/current/item/overview"), &[("league", league), ("type", kind)]).map_err(|e| e.to_string())?;
    get(url).await
}

/// poe.ninja's name of an item in an address: "orb-of-alchemy".
fn valid_id(id: &str) -> bool {
    !id.is_empty() && id.len() <= 100 && id.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
}

/// The real rates of one item: what it trades for in each main currency, and how much of it.
#[tauri::command]
pub async fn price_details(league: String, category: String, id: String) -> Result<Value, String> {
    if !CATEGORIES.contains(&category.as_str()) {
        return Err(format!("unknown price category {category}"));
    }
    if !valid_id(&id) {
        return Err("invalid item name".into());
    }
    let url = reqwest::Url::parse_with_params(
        &format!("{API}/economy/exchange/current/details"),
        &[("league", league.as_str()), ("type", category.as_str()), ("id", id.as_str())],
    )
    .map_err(|e| e.to_string())?;
    get(url).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_asks_about_plain_names_and_known_categories() {
        for id in ["orb-of-alchemy", "seviras-first-signet", "rune2"] {
            assert!(valid_id(id), "{id}");
        }
        for id in ["", "Orb", "a b", "../x", "a&type=x", "é", &"a".repeat(101)] {
            assert!(!valid_id(id), "{id}");
        }
        tauri::async_runtime::block_on(async {
            assert!(price_details("Standard".into(), "Other".into(), "orb-of-alchemy".into()).await.is_err());
            assert!(price_details("Standard".into(), "Currency".into(), "../x".into()).await.is_err());
        });
    }

    /// Reaches poe.ninja: run with `cargo test -- --ignored`.
    #[test]
    #[ignore]
    fn fetches_leagues_and_prices() {
        tauri::async_runtime::block_on(async {
            let leagues = price_leagues().await.expect("leagues");
            assert!(leagues.as_array().is_some_and(|l| !l.is_empty()));
            let overview = price_overview("Standard".into(), "Currency".into()).await.expect("overview");
            assert!(overview["lines"].as_array().is_some_and(|l| !l.is_empty()));
            assert!(price_overview("Standard".into(), "Other".into()).await.is_err());
            let details = price_details("Standard".into(), "Currency".into(), "divine-orb".into()).await.expect("details");
            assert!(details["pairs"].as_array().is_some_and(|p| !p.is_empty()));
        });
    }
}
