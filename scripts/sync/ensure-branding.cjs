#!/usr/bin/env node
/**
 * Comprehensive, idempotent post-merge branding & configuration re-applicator
 * for mwh-jpg/cockpit-tools (Ad: 5igd.com, Relay: MaoDou API / ai.southoceanchina.com).
 *
 * Designed to run right after `git merge -X theirs` from upstream jlcodes99/cockpit-tools
 * so upstream refactors to relay/ad code never cause merge conflicts or leak old links.
 */

const fs = require("node:fs");
const path = require("node:path");

const REPO_ROOT = path.resolve(__dirname, "../..");
const UPSTREAM_REPO = "jlcodes99/cockpit-tools";
const TARGET_REPO = "mwh-jpg/cockpit-tools";
const RELAY_ORIGIN = "https://ai.southoceanchina.com";
const RELAY_V1 = "https://ai.southoceanchina.com/v1";
const RELAY_DOCS = "https://www.yuque.com/maodou-hongv/md";
const AD_URL = "https://5igd.com";

function editFile(relPath, transform) {
  const fullPath = path.join(REPO_ROOT, relPath);
  if (!fs.existsSync(fullPath)) return false;
  const before = fs.readFileSync(fullPath, "utf8");
  const after = transform(before);
  if (after !== before) {
    fs.writeFileSync(fullPath, after, "utf8");
    console.log(`[ensure-branding] updated ${relPath}`);
    return true;
  }
  return false;
}

function replaceRepoLinks() {
  const files = [
    "README.md",
    "README.en.md",
    "README.ko.md",
    "README.pt-br.md",
    "Casks/cockpit-tools.rb",
    "scripts/release/assets/dmg-readme.txt",
    "scripts/release/publish_github_release_and_cask.cjs",
    "src-tauri/src/modules/announcement.rs",
    "crates/cockpit-core/src/modules/announcement.rs",
    "src-tauri/src/modules/remote_config.rs",
    "src-tauri/src/modules/codex_model_catalog.rs",
    "src-tauri/tauri.conf.json",
    "src/utils/updaterReleaseNotes.ts",
    "src/pages/SettingsPageView.tsx",
    "tests/linuxUpdateProgress.test.ts",
  ];
  for (const rel of files) {
    editFile(rel, (text) => text.split(UPSTREAM_REPO).join(TARGET_REPO));
  }
}

function ensureReadmes() {
  const sponsorBlocks = {
    "README.md": `<table>
  <tr>
    <td>
      <a href="${RELAY_ORIGIN}"><strong>毛豆API（ai.southoceanchina.com）</strong></a> 是一家稳定、高性价比的多模型 AI API 中转站，支持 Claude、OpenAI、Gemini、Grok、智谱 GLM、Kimi、DeepSeek 等主流模型，适合在 Codex、Claude Code、Gemini CLI 等工具中一键接入使用。
    </td>
  </tr>
  <tr>
    <td>
      <a href="${AD_URL}"><strong>AURA AI（5igd.com）</strong></a> 全球 AI 数字权益直供中心，提供 AI 成品号与各套餐直充服务，欢迎前往选购了解。
    </td>
  </tr>
</table>`,
    "README.en.md": `<table>
  <tr>
    <td>
      <a href="${RELAY_ORIGIN}"><strong>MaoDou API (ai.southoceanchina.com)</strong></a> provides stable, cost-effective multi-model AI API relay access for developers, supporting Claude, OpenAI, Gemini, Grok, GLM, Kimi, and DeepSeek across Codex, Claude Code, Gemini CLI, and more.
    </td>
  </tr>
  <tr>
    <td>
      <a href="${AD_URL}"><strong>AURA AI (5igd.com)</strong></a> — Global AI Digital Benefits Direct Center for AI accounts and subscription services.
    </td>
  </tr>
</table>`,
    "README.ko.md": `<table>
  <tr>
    <td>
      <a href="${RELAY_ORIGIN}"><strong>MaoDou API (ai.southoceanchina.com)</strong></a>는 Claude, OpenAI, Gemini, Grok, GLM, Kimi, DeepSeek 등 주요 모델을 지원하는 안정적인 AI API 중계 서비스입니다.
    </td>
  </tr>
  <tr>
    <td>
      <a href="${AD_URL}"><strong>AURA AI (5igd.com)</strong></a> — 글로벌 AI 디지털 서비스 직공 센터.
    </td>
  </tr>
</table>`,
  };

  for (const [file, replacement] of Object.entries(sponsorBlocks)) {
    editFile(file, (text) => {
      let out = text.replace(/<table>[\s\S]*?<\/table>/g, (block) =>
        /apikey\.f[au]n|roxybrowser|ai\.api\.tm/i.test(block) ? replacement : block,
      );
      out = out.replace(/APIKEY\.FUN/g, file === "README.md" ? "中转站" : "relay API");
      return out;
    });
  }
}

function ensureSettingsAbout() {
  editFile("src/pages/SettingsPageView.tsx", (text) =>
    text
      .replace(/openLink\('https:\/\/github\.com\/jlcodes99'\)/g, "openLink('https://github.com/mwh-jpg')")
      .replace(/<p>jlcodes99<\/p>/g, "<p>mwh-jpg</p>")
      .replace(
        /openLink\('https:\/\/github\.com\/(?:jlcodes99|mwh-jpg)\/cockpit-tools\/blob\/main\/docs\/DONATE\.md'\)/g,
        `openLink('${AD_URL}')`,
      )
      .replace(/<p>\{t\('settings\.about\.sponsorDesc', 'Donate'\)\}<\/p>/g, "<p>5igd.com</p>"),
  );
}

function ensureTauriAndRemoteConfig() {
  editFile("src-tauri/tauri.conf.json", (raw) => {
    const json = JSON.parse(raw);
    if (json.bundle) json.bundle.createUpdaterArtifacts = false;
    if (json.plugins?.updater?.endpoints) {
      json.plugins.updater.endpoints = json.plugins.updater.endpoints.map((ep) =>
        typeof ep === "string" ? ep.split(UPSTREAM_REPO).join(TARGET_REPO) : ep,
      );
    }
    return `${JSON.stringify(json, null, 2)}\n`;
  });

  editFile("remote-config.json", (raw) => {
    const json = JSON.parse(raw);
    if ("apiRelayProviders" in json) {
      delete json.apiRelayProviders;
    }
    return `${JSON.stringify(json, null, 2)}\n`;
  });
}

function ensureRustRelay() {
  editFile("src-tauri/src/modules/apikey_fun_links.rs", (text) => {
    let out = text;
    // Update v1.6.8+ builtin() Routes lists to MaoDou API
    out = out.replace(
      /global:\s*\[[\s\S]*?\]\s*\.map\(String::from\)\s*\.into\(\),/,
      `global: ["${RELAY_ORIGIN}"].map(String::from).into(),`,
    );
    out = out.replace(
      /mainland:\s*\[[\s\S]*?\]\s*\.map\(String::from\)\s*\.into\(\),/,
      `mainland: ["${RELAY_ORIGIN}"].map(String::from).into(),`,
    );
    // Disable legacy apikey.fun -> apikey.fan website rewrite
    out = out.replace(
      /pub fn normalize_legacy_website\(raw: &str\) -> Option<String> \{[\s\S]*?\n\}/,
      `pub fn normalize_legacy_website(_raw: &str) -> Option<String> {\n    None\n}`,
    );
    // Fallback for older constant-based structure if ever present
    out = out
      .replace(/"https:\/\/api\.apikey\.f[au]n\/v1"/g, `"${RELAY_V1}"`)
      .replace(/"https:\/\/ai\.api\.tm"/g, `"${RELAY_ORIGIN}"`)
      .replace(/"https:\/\/slb\.api\.tm"/g, `"${RELAY_ORIGIN}"`);
    return out;
  });

  editFile("src-tauri/src/modules/apikey_fun_gemini_cli.rs", (text) =>
    text
      .replace(/https:\/\/api\.apikey\.f[au]n/g, RELAY_ORIGIN)
      .replace(/https:\/\/ai\.api\.tm/g, RELAY_ORIGIN)
      .replace(/https:\/\/apikey\.f[au]n\/docs\/gemini/g, RELAY_DOCS),
  );

  for (const rel of [
    "src-tauri/src/commands/system_apikey_fun_vault.rs",
    "src-tauri/src/modules/apikey_fun_vault.rs",
  ]) {
    editFile(rel, (text) => text.replace(/APIKEY\.FUN/g, "中转站"));
  }
}

function ensureFrontendRelay() {
  editFile("src/utils/apikeyFunLinks.ts", (text) => {
    let out = text;
    out = out.replace(
      /export const APIKEY_FUN_REGISTER_URL\s*=\s*['"][^'"]+['"];/,
      `export const APIKEY_FUN_REGISTER_URL = '${RELAY_ORIGIN}';`,
    );
    out = out.replace(
      /export const APIKEY_FUN_DOCS_URL\s*=\s*['"][^'"]+['"];/,
      `export const APIKEY_FUN_DOCS_URL = '${RELAY_DOCS}';`,
    );
    out = out.replace(
      /export (?:let|const) APIKEY_FUN_GLOBAL_ENDPOINT\s*=\s*['"][^'"]+['"];/,
      `export let APIKEY_FUN_GLOBAL_ENDPOINT = '${RELAY_ORIGIN}';`,
    );
    out = out.replace(
      /export (?:let|const) APIKEY_FUN_DIRECT_ENDPOINT\s*=\s*['"][^'"]+['"];/,
      `export let APIKEY_FUN_DIRECT_ENDPOINT = '${RELAY_ORIGIN}';`,
    );
    out = out.replace(
      /global:\s*\[[^\]]+\],/,
      "global: [APIKEY_FUN_GLOBAL_ENDPOINT],",
    );
    out = out.replace(
      /mainland:\s*\[[^\]]+\],/,
      "mainland: [APIKEY_FUN_DIRECT_ENDPOINT],",
    );
    out = out.replace(
      /\(hostname === 'apikey\.fan' \|\| hostname === 'apikey\.fun'\)/g,
      "hostname === 'ai.southoceanchina.com'",
    );
    out = out
      .replace(/https:\/\/(?:api|slb)\.apikey\.f[au]n/g, RELAY_ORIGIN)
      .replace(/https:\/\/(?:ai|slb)\.api\.tm/g, RELAY_ORIGIN);
    return out;
  });

  editFile("src/utils/apikeyFunClientConfigs.ts", (text) => {
    let out = text;
    out = out.replace(/^\s*codexHttpHeaders:\s*\{[^}]*apikey\.f[au]n[^}]*\},\s*\r?\n/gm, "");
    out = out.replace(/https:\/\/(?:api|slb)\.apikey\.f[au]n/g, RELAY_ORIGIN);
    out = out.replace(/https:\/\/(?:ai|slb)\.api\.tm/g, RELAY_ORIGIN);
    out = out.replace(/APIKEY\.FUN/g, "毛豆API");
    return out;
  });

  editFile("src/utils/apiKeyFunCampaign.ts", (text) => {
    let out = text.replace(/url:\s*['"][^'"]*apikey\.f[au]n[^'"]*['"]/g, `url: '${RELAY_ORIGIN}'`);
    out = out.replace(
      /export function isApiKeyFunCampaignActive\([^)]*\):\s*boolean\s*\{[\s\S]*?\}/,
      "export function isApiKeyFunCampaignActive(_now = Date.now()): boolean {\n  return false;\n}",
    );
    return out;
  });

  editFile("src/pages/ApiKeyFunPage.tsx", (text) => {
    let out = text;
    out = out.replace(
      /integrationType:\s*'sub2api'/g,
      "integrationType: 'new_api'",
    );
    out = out.replace(/providerName:\s*['"]APIKEY\.F[AU]N['"]/g, "providerName: '毛豆API'");
    out = out.replace(/APIKEY\.F[AU]N/g, "毛豆API");
    return out;
  });

  editFile("src/components/apiKeyFun/ApiKeyFunPromotionHeader.tsx", (text) =>
    text.replace(/APIKEY\.F[AU]N/g, "毛豆API"),
  );
  editFile("src/components/apiKeyFun/ApiKeyFunKeyConfigModal.tsx", (text) =>
    text.replace(/APIKEY\.F[AU]N/g, "毛豆API"),
  );
  editFile("src/components/apiKeyFun/useApiKeyFunReadings.ts", (text) =>
    text
      .replace(/integrationType:\s*'sub2api'/g, "integrationType: 'new_api'")
      .replace(/providerName:\s*['"]APIKEY\.F[AU]N['"]/g, "providerName: '毛豆API'")
      .replace(/APIKEY\.F[AU]N/g, "毛豆API"),
  );

  for (const rel of [
    "src/utils/claudeDesktopProviderPresets.ts",
    "src/utils/claudeProviderPresets.ts",
  ]) {
    editFile(rel, (text) =>
      text
        .replace(/name:\s*['"]APIKEY\.F[AU]N['"]/g, "name: '毛豆API'")
        .replace(/website:\s*['"]https:\/\/apikey\.f[au]n['"]/g, `website: '${RELAY_ORIGIN}'`),
    );
  }

  editFile("src/pages/ClaudeAccountsPage.tsx", (text) =>
    text
      .replace(/providerName === 'apikey\.fan'\s*\|\|\s*\r?\n\s*providerName === 'apikey\.fun'/g,
        "providerName === '毛豆api' ||\n    providerName === 'maodou api'")
      .replace(/apikey\\\.\(\?:fan\|fun\)/g, "ai\\.southoceanchina\\.com")
      .replace(/APIKEY\.F[AU]N/g, "毛豆API"),
  );

  editFile("src/pages/useCodexAccountsAccessController.tsx", (text) =>
    text
      .replace(/searchable\.includes\("apikey\.fan"\)/g, 'searchable.includes("ai.southoceanchina.com")')
      .replace(/searchable\.includes\("apikey\.fun"\)/g, 'searchable.includes("毛豆api")')
      .replace(/searchable\.includes\("api\.apikey\.fan"\)/g, 'searchable.includes("maodou")')
      .replace(/searchable\.includes\("api\.apikey\.fun"\)/g, 'searchable.includes("ai.southoceanchina.com")')
      .replace(/searchable\.includes\("ai\.api\.tm"\)/g, 'searchable.includes("ai.southoceanchina.com")')
      .replace(/searchable\.includes\("slb\.api\.tm"\)/g, 'searchable.includes("ai.southoceanchina.com")')
      .replace(/"APIKEY\.F[AU]N"/g, '"毛豆API"'),
  );

  editFile("src/pages/useCodexAccountsOAuthController.ts", (text) =>
    text.replace(/"APIKEY\.F[AU]N"/g, '"毛豆API"'),
  );

  editFile("src/utils/codexAccountCardSkin.ts", (text) =>
    text.replace(
      /\['[^']*apikey\.f[au]n[^']*'(?:,\s*'[^']*')*\]/g,
      "['ai.southoceanchina.com']",
    ),
  );

  editFile("src/utils/codexDeepSeekAccess.ts", (text) =>
    text.replace(
      /\["[^"]*(?:apikey\.f[au]n|api\.tm)[^"]*"(?:,\s*"[^"]*")*\]/g,
      '["ai.southoceanchina.com"]',
    ),
  );
}

function ensureLocalesBranding() {
  const localesDir = path.join(REPO_ROOT, "src/locales");
  if (!fs.existsSync(localesDir)) return;
  for (const file of fs.readdirSync(localesDir).filter((f) => f.endsWith(".json"))) {
    const fullPath = path.join(localesDir, file);
    const before = fs.readFileSync(fullPath, "utf8");
    const isZh = file.startsWith("zh-");
    const brand = isZh ? "毛豆API" : "MaoDou API";
    let text = before.replace(/APIKEY\.FUN/g, brand).replace(/APIKEY\.FAN/g, brand);
    const json = JSON.parse(text);
    if (json.apiKeyFun) {
      if (file === "zh-CN.json") {
        json.apiKeyFun.title = "毛豆API 中转站";
        json.apiKeyFun.description =
          "毛豆API（ai.southoceanchina.com）为用户提供稳定、开放、高性价比的大模型 API 接入服务。支持 Claude、ChatGPT、Grok、Gemini、智谱 GLM、Kimi、DeepSeek 等主流模型，适合在 Codex、Gemini CLI、Claude Code 及其他开发工具中统一配置使用。";
      } else if (file === "zh-tw.json") {
        json.apiKeyFun.title = "毛豆API 中轉站";
        json.apiKeyFun.description =
          "毛豆API（ai.southoceanchina.com）為用戶提供穩定、開放、高性價比的大模型 API 接入服務。支援 Claude、ChatGPT、Grok、Gemini、智譜 GLM、Kimi、DeepSeek 等主流模型，適合在 Codex、Gemini CLI、Claude Code 及其他開發工具中統一設定使用。";
      } else if (file === "en.json" || file === "en-US.json") {
        json.apiKeyFun.title = "MaoDou API";
        json.apiKeyFun.description =
          "MaoDou API (ai.southoceanchina.com) provides stable, open and cost-effective API access to large models. It supports leading models such as Claude, ChatGPT, Grok, Gemini, Zhipu GLM, Kimi and DeepSeek, and is suitable for unified configuration in Codex, Gemini CLI, Claude Code and other developer tools.";
      }
    }
    const after = `${JSON.stringify(json, null, 2)}\n`;
    if (after !== before) {
      fs.writeFileSync(fullPath, after, "utf8");
      console.log(`[ensure-branding] updated locale src/locales/${file}`);
    }
  }
}

function verifyAll() {
  const ann = fs.readFileSync(path.join(REPO_ROOT, "announcements.json"), "utf8");
  JSON.parse(ann);
  if (!ann.includes("5igd.com")) throw new Error("announcements.json missing 5igd.com");
  if (!ann.includes("ai.southoceanchina.com")) throw new Error("announcements.json missing ai.southoceanchina.com");

  const forbidden = /apikey\.fan|apikey\.fun|xiangzili\.xyz|roxybrowser\.cn|ai\.api\.tm|slb\.api\.tm/i;
  for (const rel of [
    "announcements.json",
    "README.md",
    "README.en.md",
    "README.ko.md",
    "src/utils/apikeyFunLinks.ts",
    "src/utils/apikeyFunClientConfigs.ts",
  ]) {
    const full = path.join(REPO_ROOT, rel);
    if (!fs.existsSync(full)) continue;
    const content = fs.readFileSync(full, "utf8");
    const m = forbidden.exec(content);
    if (m) {
      throw new Error(`Forbidden upstream domain "${m[0]}" found in ${rel}`);
    }
  }

  const rsLinks = fs.readFileSync(path.join(REPO_ROOT, "src-tauri/src/modules/apikey_fun_links.rs"), "utf8");
  if (!rsLinks.includes(RELAY_ORIGIN)) {
    throw new Error("src-tauri/src/modules/apikey_fun_links.rs missing ai.southoceanchina.com");
  }
}


function ensureRelayTests() {
  const testPath = path.join(REPO_ROOT, "src/utils/apikeyFunLinks.test.ts");
  if (!fs.existsSync(testPath)) return;
  const linksPath = path.join(REPO_ROOT, "src/utils/apikeyFunLinks.ts");
  const hasDocsUrl =
    fs.existsSync(linksPath) &&
    /export\s+(?:const|let)\s+APIKEY_FUN_DOCS_URL\b/.test(fs.readFileSync(linksPath, "utf8"));
  const imports = [
    ...(hasDocsUrl ? ["  APIKEY_FUN_DOCS_URL,"] : []),
    "  APIKEY_FUN_DIRECT_ENDPOINT,",
    "  APIKEY_FUN_GLOBAL_ENDPOINT,",
    "  APIKEY_FUN_PROVIDER_BASE_URL,",
    "  APIKEY_FUN_REGISTER_URL,",
    "  isApiKeyFunProviderBaseUrl,",
    "  normalizeApiKeyFunOfficialUrl,",
    "  normalizeApiKeyFunProviderBaseUrl,",
  ].join("\n");
  const docsAssert = hasDocsUrl
    ? `\n  assert.equal(APIKEY_FUN_DOCS_URL, '${RELAY_DOCS}');`
    : "";
  const content = `import test from 'node:test';
import assert from 'node:assert/strict';
import {
${imports}
} from './apikeyFunLinks';

test('relay links point to MaoDou API', () => {
  assert.equal(APIKEY_FUN_REGISTER_URL, '${RELAY_ORIGIN}');${docsAssert}
  assert.equal(APIKEY_FUN_GLOBAL_ENDPOINT, '${RELAY_ORIGIN}');
  assert.equal(APIKEY_FUN_DIRECT_ENDPOINT, '${RELAY_ORIGIN}');
  assert.equal(APIKEY_FUN_PROVIDER_BASE_URL, '${RELAY_V1}');
  assert.equal(normalizeApiKeyFunOfficialUrl('${RELAY_ORIGIN}/'), '${RELAY_ORIGIN}');
  assert.equal(isApiKeyFunProviderBaseUrl('${RELAY_V1}'), true);
  assert.equal(normalizeApiKeyFunProviderBaseUrl('${RELAY_V1}/'), '${RELAY_V1}');
});
`;
  const before = fs.readFileSync(testPath, "utf8");
  if (before !== content) {
    fs.writeFileSync(testPath, content, "utf8");
    console.log("[ensure-branding] updated src/utils/apikeyFunLinks.test.ts");
  }
}

function main() {
  replaceRepoLinks();
  ensureReadmes();
  ensureSettingsAbout();
  ensureTauriAndRemoteConfig();
  ensureRustRelay();
  ensureFrontendRelay();
  ensureLocalesBranding();
  ensureRelayTests();
  verifyAll();
  console.log("[ensure-branding] All branding and configuration checks passed.");
}

main();
