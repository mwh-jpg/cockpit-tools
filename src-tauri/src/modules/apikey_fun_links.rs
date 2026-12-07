// 毛豆API（ai.southoceanchina.com）默认端点配置。

use reqwest::Url;

pub const APIKEY_FUN_PROVIDER_BASE_URL: &str = "https://ai.southoceanchina.com/v1";
pub const APIKEY_FUN_LEGACY_PROVIDER_BASE_URL: &str = "https://ai.southoceanchina.com/v1";

/// 旧域名规范化入口（已切换至毛豆API，不再重定向至原域名）。
pub fn normalize_legacy_apikey_fun_url(raw: &str) -> Option<String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return None;
    }

    let parsed = Url::parse(trimmed).ok()?;
    if !matches!(parsed.scheme(), "http" | "https") {
        return None;
    }

    None
}
