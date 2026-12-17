import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { parseEnv } from 'node:util';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function setup(root, reuseAuth0 = false) {
  const target = resolve(root, '.env');
  let content = readFileSync(existsSync(target) ? target : resolve(root, '.env.example'), 'utf8');
  const values = parseEnv(content);
  const updates = {};
  const authKeys = ['AUTH0_DOMAIN', 'AUTH0_CLIENT_ID', 'AUTH0_CLIENT_SECRET', 'AUTH0_AUDIENCE'];
  if (reuseAuth0) {
    const sources = ['.env', '.env.local'].map(name => resolve(root, 'search-service-frontend', name));
    const source = Object.assign({}, ...sources.filter(existsSync).map(path => parseEnv(readFileSync(path, 'utf8'))));
    for (const key of authKeys) if (!values[key] && source[key]) updates[key] = source[key];
  }
  for (const key of ['AUTH0_SECRET', 'API_KEY_ENCRYPTION_KEY', 'ELASTICSEARCH_PASSWORD']) {
    if (!values[key]) updates[key] = randomBytes(32).toString('hex');
  }
  for (const [key, value] of Object.entries(updates)) {
    // dotenv treats quoted values literally; reject values that cannot be represented safely.
    if (/[\r\n']/.test(value)) throw new Error(`Revisá manualmente el formato de ${key}.`);
    const line = `${key}='${value}'`;
    const pattern = new RegExp(`^${key}=.*$`, 'm');
    content = pattern.test(content) ? content.replace(pattern, () => line) : `${content}\n${line}\n`;
  }
  writeFileSync(target, content, { mode: 0o600 });
  const result = parseEnv(content);
  return authKeys.filter(key => !result[key]);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const missing = setup(resolve(fileURLToPath(new URL('..', import.meta.url))), process.argv.includes('--reuse-auth0'));
  console.log('Archivo .env preparado. Los secretos existentes se conservaron.');
  console.log(missing.length ? `Completá en .env: ${missing.join(', ')}.` : 'Configuración lista para docker compose up -d --build --wait.');
}
