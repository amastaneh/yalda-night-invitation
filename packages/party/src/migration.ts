import type { SqlConnection } from './neon';
import type { PartyState } from './state';
import { z } from 'zod';

const legacyRosterSchema = z
  .array(
    z.object({
      slug: z.string().regex(/^[0-9]{6}$/),
      legacyId: z.number().int().positive().optional(),
      name: z.string().trim().min(1).max(200),
      members: z.array(z.string().trim().min(1).max(200)).min(1).max(50),
    }),
  )
  .min(1)
  .refine(
    (rows) => new Set(rows.map((row) => row.slug)).size === rows.length,
    'Duplicate invitation code',
  );

export function parseLegacyRoster(value: unknown) {
  return legacyRosterSchema.parse(value);
}
export async function importLegacy(
  db: SqlConnection,
  roster: { slug: string; legacyId?: number; name: string; members: string[] }[],
  state: PartyState,
  sha: string,
) {
  const { rows: done } = await db.query(
    "SELECT id FROM party_migrations WHERE id='github-json-v1'",
  );
  if (done.length)
    throw new Error('Migration already applied. Existing database records were preserved.');
  const known = new Set(roster.flatMap((f) => [f.slug, String(f.legacyId || '')]));
  if (Object.keys(state.responses).some((slug) => !known.has(slug)))
    throw new Error('Source contains an unknown family; migration stopped.');
  for (const f of roster) {
    const response = state.responses[f.slug] || state.responses[String(f.legacyId || '')];
    const { rows } = await db.query(
      'INSERT INTO party_families(slug,legacy_slug,name,revision,updated_at) VALUES($1,$2,$3,$4,COALESCE($5::timestamptz,now())) RETURNING id',
      [
        f.slug,
        f.legacyId ? String(f.legacyId) : null,
        f.name,
        response?.revision || 0,
        response?.updatedAt || null,
      ],
    );
    const id = Number(rows[0].id);
    for (const [position, name] of f.members.entries())
      await db.query(
        'INSERT INTO party_members(family_id,name,position,status) VALUES($1,$2,$3,$4)',
        [id, name, position, response?.statuses[name] || 'pending'],
      );
    for (const gift of response?.gifts || [])
      await db.query('INSERT INTO party_family_gifts(family_id,gift_id,detail) VALUES($1,$2,$3)', [
        id,
        gift,
        response?.giftDetails?.[gift as 'pomegranate' | 'pastry'] || null,
      ]);
    if (response?.vehicle) {
      const v = response.vehicle;
      await db.query(
        'INSERT INTO party_vehicles(family_id,brand,color,plate) VALUES($1,$2,$3,$4)',
        [
          id,
          [v.brand, (v as typeof v & { model?: string }).model].filter(Boolean).join(' '),
          v.color,
          v.plate,
        ],
      );
    }
    if (response?.fortune)
      await db.query(
        'INSERT INTO party_daily_fortunes(family_id,day,fortune_index) VALUES($1,$2,$3)',
        [id, response.fortune.day, response.fortune.index],
      );
  }
  await db.query("INSERT INTO party_migrations(id,source_sha) VALUES('github-json-v1',$1)", [sha]);
  const { rows } = await db.query(
    'SELECT (SELECT count(*)::int FROM party_families) AS families,(SELECT count(*)::int FROM party_members) AS members,(SELECT count(*)::int FROM party_family_gifts) AS gifts,(SELECT count(*)::int FROM party_vehicles) AS vehicles,(SELECT count(*)::int FROM party_daily_fortunes) AS fortunes',
  );
  const expected = {
    families: roster.length,
    members: roster.reduce((n, f) => n + f.members.length, 0),
    gifts: 0,
    vehicles: 0,
    fortunes: 0,
  };
  for (const f of roster) {
    const r = state.responses[f.slug] || state.responses[String(f.legacyId || '')];
    expected.gifts += r?.gifts.length || 0;
    expected.vehicles += r?.vehicle ? 1 : 0;
    expected.fortunes += r?.fortune ? 1 : 0;
  }
  for (const key of Object.keys(expected) as (keyof typeof expected)[])
    if (Number(rows[0][key]) !== expected[key])
      throw new Error(`Migration verification failed: ${key}`);
  return expected;
}
