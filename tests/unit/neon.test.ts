import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, afterAll, beforeEach, describe, expect, it, vi, afterEach } from 'vitest';
import {
  databaseGuestRequest,
  databaseInvitation,
  databaseOverview,
  databaseSaveFamily,
  type SqlConnection,
} from '../../packages/party/src/neon';
import { importLegacy } from '../../packages/party/src/migration';
import { emptyState } from '../../packages/party/src/state';
import { fortunes, resolveFortune } from '../../packages/shared/src/party';
import roster from '../fixtures/families';
import { loginHost, requireHost } from '../../packages/party/src/host-auth';
let pg: PGlite;
let db: SqlConnection;
beforeAll(async () => {
  pg = new PGlite();
  await pg.waitReady;
  db = {
    query: async (text, values) => {
      const r = await pg.query<Record<string, unknown>>(text, values);
      return { rows: r.rows, rowCount: r.affectedRows };
    },
  };
  await pg.exec(readFileSync('packages/party/migrations/001-neon.sql', 'utf8'));
  await pg.exec(readFileSync('packages/party/migrations/002-vehicle-identity-prepare.sql', 'utf8'));
  await pg.exec(readFileSync('packages/party/migrations/003-vehicle-identity.sql', 'utf8'));
  await pg.exec(readFileSync('packages/party/migrations/004-reserved-parking-number.sql', 'utf8'));
  await pg.exec(
    readFileSync('packages/party/migrations/005-expand-daily-fortune-index.sql', 'utf8'),
  );
  await pg.exec(readFileSync('packages/party/migrations/006-visit-count.sql', 'utf8'));
});
afterAll(async () => {
  await pg.close();
});
beforeEach(async () => {
  await pg.exec(
    'TRUNCATE party_migrations,party_daily_fortunes,party_vehicles,party_family_gifts,party_members,party_families RESTART IDENTITY CASCADE',
  );
  await importLegacy(db, roster, emptyState(), 'test-sha');
});
afterEach(() => vi.unstubAllEnvs());
const choose = (slug: string, kind: string) =>
  databaseGuestRequest(db, {
    path: '/api/guest/gift-choice',
    method: 'POST',
    session: slug,
    body: { kind, selected: true },
  });
describe('Neon relational party storage', () => {
  it('preserves the model submitted by an older open form but returns only three vehicle fields', async () => {
    const before = await databaseInvitation(db, roster[0].slug);
    await databaseGuestRequest(db, {
      path: '/api/guest/rsvp',
      method: 'POST',
      session: roster[0].slug,
      body: {
        revision: before.household.revision,
        members: before.members.map((m) => ({ id: m.id, status: 'attending' })),
        vehicle: { brand: 'Toyota', model: 'Corolla', color: 'White', plate: 'CXYZ 123' },
      },
    });
    expect((await databaseInvitation(db, roster[0].slug)).vehicle).toEqual({
      brand: 'Toyota Corolla',
      color: 'White',
      plate: 'CXYZ 123',
    });
  });
  it('imports every family and preserves links without rerunning over existing data', async () => {
    expect(await databaseOverview(db)).toHaveLength(roster.length);
    expect((await databaseInvitation(db, roster[0].slug)).members).toHaveLength(
      roster[0].members.length,
    );
    await expect(importLegacy(db, roster, emptyState(), 'new')).rejects.toThrow('already applied');
  });
  it('enforces gift capacity and the family limit in API and database', async () => {
    await choose(roster[0].slug, 'pin');
    await expect(choose(roster[1].slug, 'pin')).rejects.toThrow('ظرفیت');
    await choose(roster[0].slug, 'pastry');
    await expect(choose(roster[0].slug, 'gift-card')).rejects.toThrow('دوتا');
    await expect(
      db.query("INSERT INTO party_family_gifts(family_id,gift_id) VALUES(2,'pin')"),
    ).rejects.toThrow('ظرفیت');
  });
  it('saves member attendance, clears parking for all declined, and rejects stale revisions', async () => {
    const before = await databaseInvitation(db, roster[0].slug);
    await databaseGuestRequest(db, {
      path: '/api/guest/rsvp',
      method: 'POST',
      session: roster[0].slug,
      body: {
        revision: before.household.revision,
        members: before.members.map((m) => ({ id: m.id, status: 'attending' })),
        vehicle: { brand: 'Toyota Corolla', color: 'سفید', plate: 'TEST123' },
      },
    });
    const next = await databaseInvitation(db, roster[0].slug);
    expect(next.vehicle?.plate).toBe('TEST123');
    await expect(
      databaseGuestRequest(db, {
        path: '/api/guest/rsvp',
        method: 'POST',
        session: roster[0].slug,
        body: { revision: 0, members: [] },
      }),
    ).rejects.toThrow('تغییر');
    await databaseGuestRequest(db, {
      path: '/api/guest/rsvp',
      method: 'POST',
      session: roster[0].slug,
      body: {
        revision: next.household.revision,
        members: next.members.map((m) => ({ id: m.id, status: 'declined' })),
      },
    });
    expect((await databaseInvitation(db, roster[0].slug)).vehicle).toBeNull();
  });
  it('creates dynamic invitations and edits people by stable numeric ID', async () => {
    await databaseSaveFamily(db, {
      name: 'خانواده نمونه',
      slug: '987654',
      members: [{ name: 'عضو نمونه', status: 'pending' }],
      gifts: [],
      vehicle: null,
    });
    const f = (await databaseOverview(db)).find((f) => f.slug === '987654')!;
    const members = f.members as { id: string; name: string; status: string }[];
    await databaseSaveFamily(db, {
      ...f,
      name: 'نام تازه',
      members: [
        { ...members[0], name: 'نام اصلاح‌شده', status: 'attending' },
        { name: 'عضو دوم', status: 'maybe' },
      ],
    });
    const invitation = await databaseInvitation(db, '987654');
    expect(invitation.members[0].id).toBe(members[0].id);
    expect(invitation.members.map((m) => m.status)).toEqual(['attending', 'maybe']);
    await expect(
      databaseSaveFamily(db, {
        ...f,
        revision: invitation.household.revision,
        slug: '111111',
        members,
      }),
    ).rejects.toThrow('ثابت');
  });
  it('keeps fortune daily across hafez-fortunes.json, auto-heals out-of-range indices, and matches ghazals safely', async () => {
    const input = { path: '/api/guest/fortune', method: 'POST', session: roster[0].slug, body: {} };
    const first = (await databaseGuestRequest(db, input)) as {
      day: string;
      index: number;
      poem: string;
      ghazal: number;
    };
    expect(await databaseGuestRequest(db, input)).toEqual(first);
    expect(first.index).toBeGreaterThanOrEqual(0);
    expect(first.index).toBeLessThan(fortunes.length);
    expect(first.poem).toBe(fortunes[first.index].poem);
    expect(first.ghazal).toBe(fortunes[first.index].ghazal);
    expect(Object.keys(first).sort()).toEqual(['day', 'ghazal', 'index', 'poem']);

    // Out-of-range stored index (e.g. from the previous 60-fortune list) auto-heals and updates DB.
    await db.query(
      'INSERT INTO party_daily_fortunes(family_id,day,fortune_index) VALUES(2,$1,59)',
      [first.day],
    );
    const healed = (await databaseGuestRequest(db, {
      path: '/api/guest/fortune',
      method: 'POST',
      session: roster[1].slug,
      body: {},
    })) as { day: string; index: number; poem: string; ghazal: number };
    expect(healed.index).toBeGreaterThanOrEqual(0);
    expect(healed.index).toBeLessThan(fortunes.length);
    expect(healed.poem).toBe(fortunes[healed.index].poem);
    expect((await databaseInvitation(db, roster[1].slug)).dailyFortune).toEqual(healed);

    // Matching by ghazal preserves an existing ghazal even if its index shifted, and replaces missing ones.
    const matched = resolveFortune(first.day, { ghazal: fortunes[2].ghazal, index: 40 }, () => 0);
    expect(matched.fortune.ghazal).toBe(fortunes[2].ghazal);
    expect(matched.fortune.index).toBe(2);
    expect(matched.updated).toBe(true);
    const replaced = resolveFortune(first.day, { ghazal: 9999, index: 1 }, () => 7);
    expect(replaced.fortune.index).toBe(7);
    expect(replaced.fortune.ghazal).toBe(fortunes[7].ghazal);
    expect(replaced.updated).toBe(true);

    const f = (await databaseOverview(db))[0];
    await databaseSaveFamily(db, { ...f, active: false });
    await expect(databaseInvitation(db, roster[0].slug)).rejects.toThrow('معتبر');
    expect((await databaseOverview(db))[0].active).toBe(false);
  });
  it('stores and clears parking assignments and returns only the invited family’s number', async () => {
    const getFamily = async () => (await databaseOverview(db))[0];
    const existing = await getFamily();
    expect(existing.reservedParkingNumber).toBeNull();
    await expect(
      databaseSaveFamily(db, { ...existing, reservedParkingNumber: 12.5 }),
    ).rejects.toThrow('عدد صحیح مثبت');
    await databaseSaveFamily(db, { ...existing, reservedParkingNumber: 42 });
    const assigned = await getFamily();
    expect(assigned.reservedParkingNumber).toBe(42);
    expect((await databaseInvitation(db, String(assigned.slug))).reservedParkingNumber).toBe(42);
    expect((await databaseInvitation(db, roster[1].slug)).reservedParkingNumber).toBeNull();
    const { reservedParkingNumber, ...olderPayload } = assigned;
    expect(reservedParkingNumber).toBe(42);
    await databaseSaveFamily(db, olderPayload);
    expect((await getFamily()).reservedParkingNumber).toBe(42);
    await databaseSaveFamily(db, { ...(await getFamily()), reservedParkingNumber: null });
    expect((await getFamily()).reservedParkingNumber).toBeNull();
    expect((await databaseInvitation(db, String(assigned.slug))).reservedParkingNumber).toBeNull();
  });
  it('increments visitCount on each invitation visit/refresh without affecting revision or other families', async () => {
    const firstSlug = roster[0].slug;
    const initial = await databaseOverview(db);
    expect(initial[0].visitCount).toBe(0);
    expect(initial[1].visitCount).toBe(0);
    const initialRevision = initial[0].revision;

    await databaseGuestRequest(db, {
      path: '/api/auth/invite',
      method: 'POST',
      body: { family: firstSlug },
    });
    await databaseGuestRequest(db, {
      path: '/api/auth/invite',
      method: 'POST',
      body: { family: firstSlug },
    });
    // Reloading invitation after RSVP/gift changes should not increment visitCount.
    await databaseGuestRequest(db, {
      path: '/api/invitation',
      method: 'GET',
      session: firstSlug,
    });

    const afterVisits = await databaseOverview(db);
    expect(afterVisits[0].visitCount).toBe(2);
    expect(afterVisits[0].revision).toBe(initialRevision);
    expect(afterVisits[1].visitCount).toBe(0);

    // Host edits should preserve visitCount.
    await databaseSaveFamily(db, { ...afterVisits[0], name: 'خانواده ویرایش‌شده' });
    expect((await databaseOverview(db))[0].visitCount).toBe(2);
  });
  it('requires a valid private, expiring host session', () => {
    vi.stubEnv('HOST_ADMIN_PASSWORD', 'a-long-private-test-password');
    const request = new Request('http://localhost/api/party');
    expect(() => requireHost(request)).toThrow('وارد');
    expect(() => loginHost(request, 'wrong')).toThrow('درست نیست');
    const cookie = loginHost(request, 'a-long-private-test-password');
    expect(cookie).toContain('HttpOnly');
    expect(() => requireHost(new Request(request, { headers: { cookie } }))).not.toThrow();
    expect(() =>
      requireHost(
        new Request(request, {
          headers: { cookie: cookie.replace(/yalda-host=\d+/, 'yalda-host=1') },
        }),
      ),
    ).toThrow('وارد');
  });
});
