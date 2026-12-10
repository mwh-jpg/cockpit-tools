#!/usr/bin/env node
/**
 * Post-merge branding and configuration guard for mwh-jpg/cockpit-tools.
 *
 * Ensures upstream merges preserve:
 * - Repo owner URLs (mwh-jpg/cockpit-tools)
 * - Unsigned Tauri build config (createUpdaterArtifacts: false)
 * - Ad (5igd.com) and Relay (MaoDou API / https://ai.southoceanchina.com) branding
 */

const fs = require("node:fs");
const path = require("node:path");

const REPO_ROOT = path.resolve(__dirname, "../..");
const UPSTREAM_REPO = "jlcodes99/cockpit-tools";
const TARGET_REPO = "mwh-jpg/cockpit-tools";

const REPO_LINK_FILES = [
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
];

function replaceRepoLinks() {
  let updated = 0;
  for (const relPath of REPO_LINK_FILES) {
    const fullPath = path.join(REPO_ROOT, relPath);
    if (!fs.existsSync(fullPath)) continue;
    const before = fs.readFileSync(fullPath, "utf8");
    const after = before.split(UPSTREAM_REPO).join(TARGET_REPO);
    if (after !== before) {
      fs.writeFileSync(fullPath, after, "utf8");
      console.log(`[ensure-branding] updated repo links in ${relPath}`);
      updated += 1;
    }
  }
  return updated;
}

function ensureTauriConfig() {
  const confPath = path.join(REPO_ROOT, "src-tauri/tauri.conf.json");
  const raw = fs.readFileSync(confPath, "utf8");
  const json = JSON.parse(raw);
  let changed = false;

  if (json.bundle && json.bundle.createUpdaterArtifacts !== false) {
    json.bundle.createUpdaterArtifacts = false;
    changed = true;
  }

  if (json.plugins?.updater?.endpoints) {
    const nextEndpoints = json.plugins.updater.endpoints.map((ep) =>
      typeof ep === "string" ? ep.split(UPSTREAM_REPO).join(TARGET_REPO) : ep,
    );
    if (JSON.stringify(nextEndpoints) !== JSON.stringify(json.plugins.updater.endpoints)) {
      json.plugins.updater.endpoints = nextEndpoints;
      changed = true;
    }
  }

  if (changed) {
    fs.writeFileSync(confPath, `${JSON.stringify(json, null, 2)}\n`, "utf8");
    console.log("[ensure-branding] updated src-tauri/tauri.conf.json");
  }
}

function ensureLocalesBranding() {
  const localesDir = path.join(REPO_ROOT, "src/locales");
  if (!fs.existsSync(localesDir)) return;
  for (const file of fs.readdirSync(localesDir).filter((f) => f.endsWith(".json"))) {
    const fullPath = path.join(localesDir, file);
    const before = fs.readFileSync(fullPath, "utf8");
    const brand = file.startsWith("zh-") ? "毛豆API" : "MaoDou API";
    const after = before.replace(/APIKEY\.FUN/g, brand).replace(/APIKEY\.FAN/g, brand);
    if (after !== before) {
      JSON.parse(after);
      fs.writeFileSync(fullPath, after, "utf8");
      console.log(`[ensure-branding] updated locale brand in src/locales/${file}`);
    }
  }
}

function verifyAnnouncements() {
  const annPath = path.join(REPO_ROOT, "announcements.json");
  const text = fs.readFileSync(annPath, "utf8");
  const json = JSON.parse(text);
  const serialized = JSON.stringify(json);
  if (!serialized.includes("5igd.com")) {
    throw new Error("announcements.json is missing 5igd.com ad URL");
  }
  if (!serialized.includes("ai.southoceanchina.com")) {
    throw new Error("announcements.json is missing ai.southoceanchina.com relay URL");
  }
  for (const forbidden of ["xiangzili.xyz", "apikey.fan", "apikey.fun", "roxybrowser.cn"]) {
    if (serialized.toLowerCase().includes(forbidden)) {
      throw new Error(`announcements.json contains forbidden upstream domain: ${forbidden}`);
    }
  }
}

function verifyNoBrandLeaks() {
  const checkFiles = [
    "announcements.json",
    "README.md",
    "README.en.md",
    "README.ko.md",
    "src/utils/apikeyFunLinks.ts",
    "src/utils/apikeyFunClientConfigs.ts",
    "src-tauri/src/modules/apikey_fun_links.rs",
    "src-tauri/src/modules/apikey_fun_gemini_cli.rs",
  ];
  const forbiddenPattern = /apikey\.fan|apikey\.fun|xiangzili\.xyz|roxybrowser\.cn/i;
  for (const relPath of checkFiles) {
    const fullPath = path.join(REPO_ROOT, relPath);
    if (!fs.existsSync(fullPath)) continue;
    const text = fs.readFileSync(fullPath, "utf8");
    const match = forbiddenPattern.exec(text);
    if (match) {
      throw new Error(`Forbidden upstream domain "${match[0]}" found in ${relPath}`);
    }
  }
}

function main() {
  replaceRepoLinks();
  ensureTauriConfig();
  ensureLocalesBranding();
  verifyAnnouncements();
  verifyNoBrandLeaks();
  console.log("[ensure-branding] All branding and configuration checks passed.");
}

main();
