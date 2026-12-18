import { randomInt } from 'node:crypto';
import { Pool } from 'pg';
import { attachDatabasePool } from '@vercel/functions';
import event from '../../../config/event.json' with { type: 'json' };
import { vehicleSchema, type EventSettings, type InvitationData } from '../../shared/src';
import {
  fortunes,
  giftOptions,
  giftDetailOptions,
  resolveFortune,
  torontoDay,
  type GiftDetails,
} from '../../shared/src/party';
import { PartyError, type PartyInput } from './state';

export interface SqlConnection {
  query(
    text: string,
    values?: unknown[],
  ): Promise<{ rows: Record<string, unknown>[]; rowCount?: number | null }>;
}
let pool: Pool | undefined;
export function databasePool() {
  if (!process.env.DATABASE_URL) throw new PartyError(503, 'اتصال دیتابیس تنظیم نشده است.');
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 3,
      idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 15000,
      application_name: 'yalda-night-invitation',
    });
    attachDatabasePool(pool);
  }
  return pool;
}
export async function withDatabase<T>(
  action: (db: SqlConnection) => Promise<T>,
  write = false,
): Promise<T> {
  const client = await databasePool().connect();
  try {
    await client.query('BEGIN');
    if (write) await client.query('SELECT pg_advisory_xact_lock(910021)');
    const result = await action(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    if ((error as { code?: string }).code === '23505')
      throw new PartyError(409, 'این کد دعوت قبلاً استفاده شده است.');
    if ((error as { code?: string }).code === 'P0001')
      throw new PartyError(409, (error as Error).message);
    throw error;
  } finally {
    client.release();
  }
}
async function family(db: SqlConnection, slug: unknown) {
  if (typeof slug !== 'string' || !/^[0-9]{1,12}$/.test(slug))
    throw new PartyError(401, 'این دعوت‌نامه معتبر نیست.');
  const { rows } = await db.query(
    `SELECT id, slug, name, revision, reserved_parking_number AS "reservedParkingNumber"
     FROM party_families WHERE active AND (slug=$1 OR legacy_slug=$1)`,
    [slug],
  );
  if (!rows.length) throw new PartyError(401, 'این دعوت‌نامه معتبر نیست.');
  return rows[0] as {
    id: number;
    slug: string;
    name: string;
    revision: number;
    reservedParkingNumber: number | null;
  };
}
export async function databaseOverview(db: SqlConnection) {
  const { rows } =
    await db.query(`SELECT f.id, f.slug, f.name, f.active, f.revision, f.rsvp_submitted_at AS "rsvpSubmittedAt",
    f.reserved_parking_number AS "reservedParkingNumber",
    f.visit_count AS "visitCount",
    (SELECT jsonb_agg(jsonb_build_object('id',m.id::text,'name',m.name,'status',m.status) ORDER BY m.position,m.id) FROM party_members m WHERE m.family_id=f.id) AS members,
    COALESCE((SELECT jsonb_agg(g.gift_id ORDER BY g.gift_id) FROM party_family_gifts g WHERE g.family_id=f.id),'[]') AS gifts,
    COALESCE((SELECT jsonb_object_agg(g.gift_id,g.detail) FROM party_family_gifts g WHERE g.family_id=f.id AND g.detail IS NOT NULL),'{}') AS "giftDetails",
    (SELECT jsonb_build_object('brand',v.brand,'color',v.color,'plate',v.plate) FROM party_vehicles v WHERE v.family_id=f.id) AS vehicle
    FROM party_families f ORDER BY f.id`);
  return rows;
}
export async function databaseInvitation(db: SqlConnection, slug: string): Promise<InvitationData> {
  const f = await family(db, slug);
  const { rows: members } = await db.query(
    'SELECT id::text, name, status FROM party_members WHERE family_id=$1 ORDER BY position,id',
    [f.id],
  );
  const { rows: choices } = await db.query(
    `SELECT o.id AS kind,
    (SELECT count(*)::int FROM party_family_gifts g JOIN party_families f ON f.id=g.family_id WHERE g.gift_id=o.id AND f.active) AS reserved,
    EXISTS(SELECT 1 FROM party_family_gifts g WHERE g.family_id=$1 AND g.gift_id=o.id) AS mine,
    (SELECT detail FROM party_family_gifts g WHERE g.family_id=$1 AND g.gift_id=o.id) AS detail FROM party_gift_options o`,
    [f.id],
  );
  const { rows: vehicles } = await db.query(
    'SELECT brand, color, plate FROM party_vehicles WHERE family_id=$1',
    [f.id],
  );
  const day = torontoDay();
  const { rows: fortune } = await db.query(
    'SELECT fortune_index AS index FROM party_daily_fortunes WHERE family_id=$1 AND day=$2',
    [f.id, day],
  );
  let dailyFortune = null;
  if (fortune[0]) {
    const resolved = resolveFortune(
      day,
      { index: Number(fortune[0].index) },
      () => randomInt(fortunes.length),
    );
    if (resolved.updated) {
      await db.query(
        'UPDATE party_daily_fortunes SET fortune_index=$1 WHERE family_id=$2 AND day=$3',
        [resolved.fortune.index, f.id, day],
      );
    }
    dailyFortune = resolved.fortune;
  }
  return {
    eventId: 'yalda-2026',
    event: event as EventSettings,
    household: {
      id: f.slug,
      name: f.name,
      greeting: '',
      plusOnes: 0,
      revision: f.revision,
      pomegranates: 0,
    },
    members: members.map((m) => ({ ...m, kind: 'adult', isPlusOne: 0 })),
    response: { dietary: '', allergies: '', message: '', contact: '' },
    vehicle: vehicles[0] || null,
    reservedParkingNumber: f.reservedParkingNumber,
    attending: members.filter((m) => m.status === 'attending').length,
    campaigns: [],
    pledges: [],
    registry: [],
    guestbook: [],
    giftChoices: giftOptions.map((o) => choices.find((c) => c.kind === o.id)),
    dailyFortune,
  } as unknown as InvitationData;
}
async function chooseGift(db: SqlConnection, familyId: number, body: Record<string, unknown>) {
  const option = giftOptions.find((o) => o.id === body.kind);
  if (!option || typeof body.selected !== 'boolean')
    throw new PartyError(400, 'انتخاب معتبر نیست.');
  const { rows: current } = await db.query(
    'SELECT gift_id, detail FROM party_family_gifts WHERE family_id=$1',
    [familyId],
  );
  const mine = current.find((g) => g.gift_id === option.id);
  const allowed = giftDetailOptions[option.id as keyof GiftDetails] as
    readonly string[] | undefined;
  const detail = body.detail ?? mine?.detail ?? allowed?.[0] ?? null;
  if (body.selected && allowed && (typeof detail !== 'string' || !allowed.includes(detail)))
    throw new PartyError(400, 'نوع پذیرایی معتبر نیست.');
  if (body.selected) {
    if (!mine && current.length >= 2) throw new PartyError(409, 'یکی عالیه، دوتا کافیه.');
    const { rows } = await db.query(
      `SELECT o.capacity, (SELECT count(*)::int FROM party_family_gifts g JOIN party_families f ON f.id=g.family_id WHERE f.active AND g.gift_id=o.id) AS used FROM party_gift_options o WHERE o.id=$1`,
      [option.id],
    );
    if (!mine && Number(rows[0].used) >= Number(rows[0].capacity))
      throw new PartyError(409, 'ظرفیت این گزینه تکمیل است.');
    await db.query(
      'INSERT INTO party_family_gifts(family_id,gift_id,detail) VALUES($1,$2,$3) ON CONFLICT(family_id,gift_id) DO UPDATE SET detail=excluded.detail, updated_at=now()',
      [familyId, option.id, detail],
    );
  } else
    await db.query('DELETE FROM party_family_gifts WHERE family_id=$1 AND gift_id=$2', [
      familyId,
      option.id,
    ]);
}
async function saveVehicle(db: SqlConnection, familyId: number, value: unknown) {
  // Preserve the model if someone submits a form opened before the three-field deployment.
  if (
    value &&
    typeof value === 'object' &&
    'model' in value &&
    'brand' in value &&
    typeof value.model === 'string' &&
    typeof value.brand === 'string'
  ) {
    const model = value.model.trim();
    const brand = value.brand.trim();
    value = {
      ...value,
      brand:
        model && !brand.toLowerCase().endsWith(model.toLowerCase()) ? `${brand} ${model}` : brand,
    };
  }
  const parsed = vehicleSchema.nullable().safeParse(value);
  if (!parsed.success) throw new PartyError(400, 'برند و مدل، رنگ و پلاک خودرو را کامل وارد کنید.');
  if (!parsed.data) await db.query('DELETE FROM party_vehicles WHERE family_id=$1', [familyId]);
  else {
    const v = parsed.data;
    await db.query(
      'INSERT INTO party_vehicles(family_id,brand,color,plate) VALUES($1,$2,$3,$4) ON CONFLICT(family_id) DO UPDATE SET brand=excluded.brand,color=excluded.color,plate=excluded.plate,updated_at=now()',
      [familyId, v.brand, v.color, v.plate],
    );
  }
}
export async function databaseGuestRequest(db: SqlConnection, input: PartyInput) {
  const body = (input.body || {}) as Record<string, unknown>;
  const login = input.path === '/api/auth/invite' && input.method === 'POST';
  const f = await family(db, login ? body.family : input.session);
  if (login) {
    await db.query('UPDATE party_families SET visit_count=visit_count+1 WHERE id=$1', [f.id]);
    return { session: f.slug, invitation: await databaseInvitation(db, f.slug) };
  }
  if (input.path === '/api/invitation' && input.method === 'GET')
    return databaseInvitation(db, f.slug);
  if (input.method !== 'POST') throw new PartyError(405, 'روش مجاز نیست.');
  if (input.path === '/api/guest/gift-choice') await chooseGift(db, f.id, body);
  else if (input.path === '/api/guest/rsvp') {
    if (event.status !== 'open' || Date.now() > Date.parse(event.deadline))
      throw new PartyError(409, 'مهلت پاسخ پایان یافته است.');
    if (body.revision !== f.revision)
      throw new PartyError(409, 'پاسخ تغییر کرده؛ صفحه را تازه کنید.');
    const { rows: current } = await db.query(
      'SELECT id::text FROM party_members WHERE family_id=$1',
      [f.id],
    );
    const people = body.members as { id: string; status: string }[];
    if (
      !Array.isArray(people) ||
      people.length !== current.length ||
      new Set(people.map((m) => m.id)).size !== people.length ||
      people.some(
        (m) =>
          !current.some((p) => p.id === m.id) ||
          !['pending', 'attending', 'declined', 'maybe'].includes(m.status),
      )
    )
      throw new PartyError(400, 'اعضا معتبر نیستند.');
    for (const m of people)
      await db.query('UPDATE party_members SET status=$1 WHERE family_id=$2 AND id=$3', [
        m.status,
        f.id,
        m.id,
      ]);
    if (people.every((m) => m.status === 'declined')) await saveVehicle(db, f.id, null);
    else if (Object.hasOwn(body, 'vehicle')) await saveVehicle(db, f.id, body.vehicle);
    await db.query('UPDATE party_families SET rsvp_submitted_at=now() WHERE id=$1', [f.id]);
  } else if (input.path === '/api/guest/fortune') {
    const day = torontoDay();
    await db.query(
      'INSERT INTO party_daily_fortunes(family_id,day,fortune_index) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',
      [f.id, day, randomInt(fortunes.length)],
    );
    const { rows } = await db.query(
      'SELECT fortune_index AS index FROM party_daily_fortunes WHERE family_id=$1 AND day=$2',
      [f.id, day],
    );
    const resolved = resolveFortune(
      day,
      { index: Number(rows[0].index) },
      () => randomInt(fortunes.length),
    );
    if (resolved.updated) {
      await db.query(
        'UPDATE party_daily_fortunes SET fortune_index=$1 WHERE family_id=$2 AND day=$3',
        [resolved.fortune.index, f.id, day],
      );
    }
    return resolved.fortune;
  } else throw new PartyError(404, 'این بخش فعال نیست.');
  await db.query('UPDATE party_families SET revision=revision+1,updated_at=now() WHERE id=$1', [
    f.id,
  ]);
  return { ok: true };
}
export async function databaseSaveFamily(db: SqlConnection, body: Record<string, unknown>) {
  const members = body.members as { id?: string; name: string; status: string }[];
  if (
    typeof body.name !== 'string' ||
    !body.name.trim() ||
    body.name.length > 120 ||
    !Array.isArray(members) ||
    members.length < 1 ||
    members.length > 30 ||
    members.some(
      (m) =>
        !m ||
        typeof m.name !== 'string' ||
        !m.name.trim() ||
        m.name.length > 100 ||
        !['pending', 'attending', 'declined', 'maybe'].includes(m.status),
    )
  )
    throw new PartyError(400, 'نام خانواده و اعضا را کامل وارد کنید.');
  const slug = String(body.slug || '');
  if (!/^[0-9]{6}$/.test(slug)) throw new PartyError(400, 'کد دعوت باید شش رقم باشد.');
  const parkingNumber = body.reservedParkingNumber;
  if (
    parkingNumber !== undefined &&
    parkingNumber !== null &&
    (typeof parkingNumber !== 'number' ||
      !Number.isInteger(parkingNumber) ||
      parkingNumber < 1 ||
      parkingNumber > 2147483647)
  )
    throw new PartyError(400, 'شمارهٔ پارکینگ باید یک عدد صحیح مثبت باشد.');
  let id: number;
  if (body.id) {
    const { rows } = await db.query('SELECT id,revision FROM party_families WHERE id=$1', [
      body.id,
    ]);
    if (!rows.length) throw new PartyError(404, 'خانواده پیدا نشد.');
    if (body.revision !== rows[0].revision)
      throw new PartyError(409, 'اطلاعات تغییر کرده؛ صفحه را تازه کنید.');
    id = Number(rows[0].id);
    // Existing URLs remain stable. A family name or its members can change independently.
    const { rows: original } = await db.query('SELECT slug FROM party_families WHERE id=$1', [id]);
    if (slug !== original[0].slug) throw new PartyError(400, 'کد دعوت خانوادهٔ موجود ثابت است.');
    await db.query(
      `UPDATE party_families SET name=$1,active=$2,revision=revision+1,updated_at=now(),
       reserved_parking_number=CASE WHEN $4 THEN $5 ELSE reserved_parking_number END WHERE id=$3`,
      [body.name.trim(), body.active !== false, id, parkingNumber !== undefined, parkingNumber],
    );
  } else {
    const { rows } = await db.query(
      'INSERT INTO party_families(name,slug,reserved_parking_number) VALUES($1,$2,$3) RETURNING id',
      [body.name.trim(), slug, parkingNumber],
    );
    id = Number(rows[0].id);
  }
  const { rows: old } = await db.query('SELECT id::text FROM party_members WHERE family_id=$1', [
    id,
  ]);
  const retained = members.filter((m) => m.id).map((m) => m.id!);
  if (
    new Set(retained).size !== retained.length ||
    retained.some((v) => !old.some((m) => m.id === v))
  )
    throw new PartyError(400, 'شناسهٔ اعضا معتبر نیست.');
  for (const m of old)
    if (!retained.includes(String(m.id)))
      await db.query('DELETE FROM party_members WHERE family_id=$1 AND id=$2', [id, m.id]);
  for (const [position, m] of members.entries()) {
    if (m.id)
      await db.query(
        'UPDATE party_members SET name=$1,status=$2,position=$3 WHERE family_id=$4 AND id=$5',
        [m.name.trim(), m.status, position, id, m.id],
      );
    else
      await db.query(
        'INSERT INTO party_members(family_id,name,status,position) VALUES($1,$2,$3,$4)',
        [id, m.name.trim(), m.status, position],
      );
  }
  if (Array.isArray(body.gifts)) {
    const choices = body.gifts as { kind: string; detail?: string }[];
    if (choices.length > 2 || new Set(choices.map((g) => g.kind)).size !== choices.length)
      throw new PartyError(400, 'حداکثر دو هدیه انتخاب کنید.');
    const { rows } = await db.query('SELECT gift_id FROM party_family_gifts WHERE family_id=$1', [
      id,
    ]);
    for (const g of rows)
      if (!choices.some((v) => v.kind === g.gift_id))
        await chooseGift(db, id, { kind: g.gift_id, selected: false });
    for (const g of choices) await chooseGift(db, id, { ...g, selected: true });
  }
  if (members.every((m) => m.status === 'declined')) await saveVehicle(db, id, null);
  else if (Object.hasOwn(body, 'vehicle')) await saveVehicle(db, id, body.vehicle);
  return { ok: true, slug };
}
