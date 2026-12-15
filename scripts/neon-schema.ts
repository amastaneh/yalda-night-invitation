import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { Client } from 'pg';

const [urlFile, through = '006'] = process.argv.slice(2);
if (!urlFile || !['002', '003', '004', '005', '006'].includes(through))
  throw new Error(
    'Usage: pnpm exec tsx scripts/neon-schema.ts <private-url-file> [002|003|004|005|006]',
  );
const url = new URL(readFileSync(urlFile, 'utf8').trim());
url.hostname = url.hostname.replace('-pooler.', '.');
const client = new Client({ connectionString: url.toString(), connectionTimeoutMillis: 20000 });
try {
  await client.connect();
  await client.query('BEGIN');
  await client.query('SELECT pg_advisory_xact_lock(910021)');
  await client.query(
    'LOCK TABLE party_families,party_members,party_vehicles IN SHARE ROW EXCLUSIVE MODE',
  );
  const snapshot: Record<string, unknown> = {};
  for (const table of [
    'party_families',
    'party_members',
    'party_family_gifts',
    'party_vehicles',
    'party_daily_fortunes',
    'party_gift_options',
    'party_migrations',
  ])
    snapshot[table] = (await client.query(`SELECT * FROM ${table} ORDER BY 1,2`)).rows;
  mkdirSync('work/private-data', { recursive: true });
  const backup = `work/private-data/neon-schema-before-${Date.now()}.json`;
  writeFileSync(backup, JSON.stringify(snapshot, null, 2), { flag: 'wx' });
  const files = readdirSync('packages/party/migrations')
    .filter((file) => /^00[23456]-.*\.sql$/.test(file) && file.slice(0, 3) <= through)
    .sort();
  for (const file of files) {
    const { rows } = await client.query('SELECT id FROM party_migrations WHERE id=$1', [file]);
    if (rows.length) continue;
    await client.query(readFileSync(`packages/party/migrations/${file}`, 'utf8'));
    await client.query('INSERT INTO party_migrations(id) VALUES($1)', [file]);
    console.log(`Applied ${file}`);
  }
  await client.query('COMMIT');
  console.log(`Schema committed; private backup: ${backup}`);
} catch (error) {
  await client.query('ROLLBACK').catch(() => {});
  throw error;
} finally {
  await client.end();
}
