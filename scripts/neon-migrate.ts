import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Client } from 'pg';
import { decodeState } from '../packages/party/src/encryption';
import { importLegacy, parseLegacyRoster } from '../packages/party/src/migration';
try {
  process.loadEnvFile('apps/web/.env.local');
} catch {
  /* environment may be injected */
}
const urlFile = process.argv[2];
const rosterFile = process.argv[3];
if (!urlFile || !rosterFile)
  throw new Error(
    'Usage: pnpm exec tsx scripts/neon-migrate.ts <private-connection-file> <private-roster-json-file>',
  );
// A legacy import is explicit and offline-supplied, never an application seed or fallback.
const roster = parseLegacyRoster(
  JSON.parse(readFileSync(rosterFile, 'utf8').replace(/^\uFEFF/, '')),
);
const pooled = readFileSync(urlFile, 'utf8').trim();
const url = new URL(pooled);
url.hostname = url.hostname.replace('-pooler.', '.');
const client = new Client({ connectionString: url.toString(), connectionTimeoutMillis: 20000 });
try {
  await client.connect();
  await client.query('BEGIN');
  await client.query('SELECT pg_advisory_xact_lock(910021)');
  await client.query(readFileSync('packages/party/migrations/001-neon.sql', 'utf8'));
  for (const file of [
    '002-vehicle-identity-prepare.sql',
    '003-vehicle-identity.sql',
    '004-reserved-parking-number.sql',
    '005-expand-daily-fortune-index.sql',
    '006-visit-count.sql',
  ]) {
    await client.query(readFileSync(`packages/party/migrations/${file}`, 'utf8'));
    await client.query('INSERT INTO party_migrations(id) VALUES($1) ON CONFLICT DO NOTHING', [
      file,
    ]);
  }
  const source = JSON.parse(
    readFileSync('work/private-data/github-responses-snapshot.json', 'utf8').replace(/^\uFEFF/, ''),
  );
  const state = decodeState(source);
  const sha = execFileSync('git', ['rev-parse', 'origin/codex/party-data'], {
    encoding: 'utf8',
  }).trim();
  const counts = await importLegacy(client, roster, state, sha);
  await client.query('COMMIT');
  console.log('Migration committed and counts verified:', counts);
} catch (error) {
  await client.query('ROLLBACK').catch(() => {});
  console.error('Migration stopped:', error instanceof Error ? error.message : 'Unknown error');
  process.exitCode = 1;
} finally {
  await client.end();
}
