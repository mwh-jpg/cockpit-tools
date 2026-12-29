import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APIKEY_FUN_DIRECT_ENDPOINT,
  APIKEY_FUN_GLOBAL_ENDPOINT,
  APIKEY_FUN_PROVIDER_BASE_URL,
  APIKEY_FUN_REGISTER_URL,
  isApiKeyFunProviderBaseUrl,
  normalizeApiKeyFunOfficialUrl,
  normalizeApiKeyFunProviderBaseUrl,
} from './apikeyFunLinks';

test('relay links point to MaoDou API', () => {
  assert.equal(APIKEY_FUN_REGISTER_URL, 'https://ai.southoceanchina.com');
  assert.equal(APIKEY_FUN_GLOBAL_ENDPOINT, 'https://ai.southoceanchina.com');
  assert.equal(APIKEY_FUN_DIRECT_ENDPOINT, 'https://ai.southoceanchina.com');
  assert.equal(APIKEY_FUN_PROVIDER_BASE_URL, 'https://ai.southoceanchina.com/v1');
  assert.equal(normalizeApiKeyFunOfficialUrl('https://ai.southoceanchina.com/'), 'https://ai.southoceanchina.com');
  assert.equal(isApiKeyFunProviderBaseUrl('https://ai.southoceanchina.com/v1'), true);
  assert.equal(normalizeApiKeyFunProviderBaseUrl('https://ai.southoceanchina.com/v1/'), 'https://ai.southoceanchina.com/v1');
});
