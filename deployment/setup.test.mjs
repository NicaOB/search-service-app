import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join, sep } from 'node:path';
import { parseEnv } from 'node:util';
import { setup } from './setup.mjs';

test('genera secretos, reutiliza solo Auth0 y conserva claves y configuración existentes', () => {
  const root = mkdtempSync(join(tmpdir(), 'search-service-setup-'));
  try {
    writeFileSync(join(root, '.env.example'), readFileSync(new URL('../.env.example', import.meta.url)));
    mkdirSync(join(root, 'search-service-frontend'));
    writeFileSync(join(root, 'search-service-frontend', '.env.local'), [
      'AUTH0_DOMAIN=example.auth0.com', 'AUTH0_CLIENT_ID=test-client',
      'AUTH0_CLIENT_SECRET=test-secret', 'AUTH0_AUDIENCE=https://test-api',
      'AUTH0_SECRET=development-secret', 'MONGODB_URI=private-development-database',
      'API_KEY_ENCRYPTION_KEY=development-encryption-key',
    ].join('\n'));
    assert.equal(setup(root).length, 4);
    const first = parseEnv(readFileSync(join(root, '.env'), 'utf8'));
    for (const key of ['AUTH0_SECRET', 'API_KEY_ENCRYPTION_KEY', 'ELASTICSEARCH_PASSWORD']) {
      assert.match(first[key], /^[a-f0-9]{64}$/);
    }
    assert.deepEqual(setup(root, true), []);
    const second = parseEnv(readFileSync(join(root, '.env'), 'utf8'));
    assert.equal(second.AUTH0_CLIENT_SECRET, 'test-secret');
    assert.equal(second.AUTH0_SECRET, first.AUTH0_SECRET);
    assert.equal(second.API_KEY_ENCRYPTION_KEY, first.API_KEY_ENCRYPTION_KEY);
    assert.equal(second.ELASTICSEARCH_PASSWORD, first.ELASTICSEARCH_PASSWORD);
    assert.equal(second.MONGODB_URI, undefined);
    assert.deepEqual(setup(root, true), []);
    assert.deepEqual(parseEnv(readFileSync(join(root, '.env'), 'utf8')), second);
  } finally {
    const tempRoot = resolve(tmpdir()) + sep;
    assert.ok(resolve(root).startsWith(tempRoot));
    assert.ok(root.slice(tempRoot.length).startsWith('search-service-setup-'));
    rmSync(root, { recursive: true, force: true });
  }
});
