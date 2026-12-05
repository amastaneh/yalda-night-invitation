'use client';
import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  RefreshCw,
  Search,
  Users,
  CarFront,
  Gift,
  ArrowUpLeft,
  Pencil,
  MessageSquareText,
} from 'lucide-react';
import { requestApi } from '@/lib/transport';
import { formatVehicle } from '@/lib/vehicle-display';
import { HostFamilyEditor, type ManagedFamily } from './host-family-editor';
import { giftOptions, type GiftDetails } from '../../../../packages/shared/src/party';
import type { Attendance } from '../../../../packages/shared/src';

type Family = ManagedFamily;
type Guest = { slug: string; name: string; members: string[] };
type View = 'families' | 'gifts' | 'parking';
const statuses: Attendance[] = ['attending', 'declined', 'maybe', 'pending'];
const labels: Record<Attendance, string> = {
  attending: 'می‌آیند',
  declined: 'نمی‌آیند',
  maybe: 'هنوز قطعی نیست',
  pending: 'بی‌پاسخ',
};
const fa = (n: number) => n.toLocaleString('fa');
const personLabels: Record<Attendance, string> = {
  attending: 'می‌آید',
  declined: 'نمی‌آید',
  maybe: 'شاید',
  pending: 'بی‌پاسخ',
};
function giftName(f: Family, id: string) {
  const option = giftOptions.find((o) => o.id === id);
  const detail = f.giftDetails?.[id as keyof GiftDetails];
  return detail || option?.title || id;
}
export function HostOverview({
  accessKey,
  guests,
  siteUrl,
}: {
  accessKey: string;
  guests: Guest[];
  siteUrl: string;
}) {
  const [allFamilies, setFamilies] = useState<Family[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [loginRequired, setLoginRequired] = useState(false);
  const [password, setPassword] = useState('');
  const [editing, setEditing] = useState<ManagedFamily | null>(null);
  const [showInactive, setShowInactive] = useState(false);
  const families = allFamilies.filter((f) => showInactive || f.active !== false);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>('families');
  const [status, setStatus] = useState<Attendance | 'all'>('all');
  const [copied, setCopied] = useState('');
  const reload = useCallback(() => {
    return requestApi<{ families: Family[]; writable: boolean; canManage?: boolean }>(
      '/api/party',
      '/host/overview',
      null,
      { key: accessKey },
    )
      .then((result) => {
        setFamilies(result.families);
        setCanManage(!!result.canManage);
        setLoginRequired(false);
        setError('');
        setReady(result.writable);
        setLoaded(true);
      })
      .catch((e: Error) => {
        if ((e as Error & { status?: number }).status === 401) {
          setLoginRequired(true);
          setLoaded(false);
        } else setError(e.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [accessKey]);
  useEffect(() => {
    void reload();
  }, [reload]);
  async function copy(value: string, id: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(id);
      setTimeout(() => setCopied(''), 1800);
    } catch {
      setError('کپی انجام نشد؛ دوباره تلاش کنید.');
    }
  }
  const url = (slug: string) => `${siteUrl}/invite/${slug}`;
  const inviteMessage = (f: Family) => {
    const greetingName = f.name.trim().replace(/^خانواده[ٔ‌ی‌]*\s+/u, '');
    return `${greetingName} جان دوست داشتنی،\nخیلی خوشحال میشیم که امسال شب یلدا و تولد امیر رو کنار هم جشن بگیریم.\n\nسه شنبه ۲۲ دسامبر ساعت ۷ شب\nلطفاً اطلاعات بیشتر رو تو لینک زیر ببینید.\n${url(f.slug)}`;
  };
  const total = families.flatMap((f) => f.members);
  const searched = families.filter((f) =>
    `${f.name} ${f.slug} ${f.members.map((m) => m.name).join(' ')} ${f.vehicle?.plate || ''} ${f.vehicle?.brand || ''} ${f.gifts.map((id) => giftName(f, id)).join(' ')}`
      .toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase()),
  );
  const visible = searched.filter(
    (f) => status === 'all' || f.members.some((m) => m.status === status),
  );
  const cars = searched.filter((f) => f.vehicle);
  const complete = families.filter((f) => f.members.every((m) => m.status !== 'pending')).length;
  return (
    <main className="host-page host-console host-compact">
      <header className="host-heading">
        <div>
          <span className="winter-eyebrow">دورهمی یلدا · پنل میزبان</span>
          <h1>مهمان‌های شب یلدا</h1>
          <p>
            {loaded
              ? `${fa(complete)} از ${fa(families.length)} خانواده پاسخ حضورشان را کامل ثبت کرده‌اند.`
              : loginRequired
                ? 'مدیریت حضور، پذیرایی و پارکینگ'
                : guests.length
                  ? `در حال دریافت اطلاعات ${fa(guests.length)} خانواده…`
                  : 'در حال دریافت اطلاعات…'}
          </p>
        </div>
        <button
          className="host-button"
          onClick={() => {
            setLoading(true);
            setError('');
            void reload();
          }}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? 'host-spinning' : ''} />
          {loading ? 'در حال دریافت…' : 'تازه‌سازی'}
        </button>
      </header>
      {error && (
        <p className="host-notice" role="alert">
          {error}
        </p>
      )}
      {loginRequired && (
        <form
          className="host-login"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            setError('');
            try {
              await requestApi('/api/party', '/host/login', null, { password });
              setPassword('');
              await reload();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setLoading(false);
            }
          }}
        >
          <h2>ورود میزبان</h2>
          <p>برای دیدن اطلاعات و مدیریت خانواده‌ها وارد شوید.</p>
          <label>
            رمز مدیریت
            <input
              autoComplete="current-password"
              type="password"
              dir="ltr"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button className="host-button" disabled={loading}>
            ورود به مدیریت
          </button>
        </form>
      )}
      {!loaded && !error && !loginRequired && (
        <p className="host-empty" role="status">
          در حال دریافت پاسخ‌های ثبت‌شده…
        </p>
      )}
      {loaded && (
        <>
          {!ready && (
            <p className="host-notice" role="status">
              ذخیرهٔ پاسخ‌های جدید هنوز فعال نشده است.
            </p>
          )}
          <section className="host-attendance" aria-label="خلاصهٔ حضور مهمان‌ها">
            {statuses.map((s) => (
              <button
                key={s}
                data-status={s}
                aria-pressed={view === 'families' && status === s}
                onClick={() => {
                  setView('families');
                  setStatus((current) => (current === s ? 'all' : s));
                }}
              >
                <span>{labels[s]}</span>
                <strong>
                  {fa(total.filter((m) => m.status === s).length)}
                  <small> نفر</small>
                </strong>
              </button>
            ))}
          </section>
          <div className="host-workspace">
            {canManage && (
              <div className="host-manage-toolbar">
                <button
                  className="host-button"
                  onClick={() =>
                    setEditing({
                      slug: '',
                      name: '',
                      members: [{ name: '', status: 'pending' }],
                      gifts: [],
                      vehicle: null,
                    })
                  }
                >
                  افزودن خانواده
                </button>
                <label>
                  <input
                    type="checkbox"
                    checked={showInactive}
                    onChange={(e) => setShowInactive(e.target.checked)}
                  />
                  نمایش دعوت‌نامه‌های غیرفعال
                </label>
                <button
                  className="host-button"
                  onClick={async () => {
                    await requestApi('/api/party', '/host/logout', null, {});
                    setFamilies([]);
                    setLoaded(false);
                    setCanManage(false);
                    setLoginRequired(true);
                  }}
                >
                  خروج
                </button>
              </div>
            )}
            <nav className="host-views" aria-label="نمای مدیریت">
              <button aria-pressed={view === 'families'} onClick={() => setView('families')}>
                <Users size={17} />
                خانواده‌ها <span>{fa(families.length)}</span>
              </button>
              <button aria-pressed={view === 'gifts'} onClick={() => setView('gifts')}>
                <Gift size={17} />
                چه کسی چی می‌آورد
              </button>
              <button aria-pressed={view === 'parking'} onClick={() => setView('parking')}>
                <CarFront size={17} />
                پارکینگ <span>{fa(families.filter((f) => f.vehicle).length)}</span>
              </button>
            </nav>
            <div className="host-console-tools">
              <label className="host-search">
                <Search size={18} aria-hidden="true" />
                <input
                  aria-label="جست‌وجوی مهمان"
                  placeholder="جست‌وجوی نام، پذیرایی یا پلاک…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              {view === 'families' && (
                <label className="host-status-filter">
                  وضعیت حضور
                  <select
                    aria-label="فیلتر وضعیت حضور"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as Attendance | 'all')}
                  >
                    <option value="all">همهٔ مهمان‌ها</option>
                    {statuses.map((s) => (
                      <option key={s} value={s}>
                        {labels[s]}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            {view === 'families' && (
              <section aria-label="فهرست خانواده‌ها">
                <div className="host-console-caption">
                  <h2>خانواده‌ها</h2>
                  <span>
                    {fa(visible.length)} خانواده · {fa(total.length)} مهمان در کل
                  </span>
                </div>
                <div className="host-table-labels" aria-hidden="true">
                  <span>خانواده</span>
                  <span
                    className="host-count-heading"
                    title="تعداد افراد با وضعیت می‌آیم از کل اعضای خانواده"
                  >
                    حضور
                  </span>
                  <span>چه کسانی می‌آیند؟</span>
                  <span>چه می‌آورند؟</span>
                  <span>خودرو</span>
                  <span className="sr-only">عملیات</span>
                </div>
                <div className="host-families">
                  {visible.map((f) => (
                    <article className="host-family" key={f.slug}>
                      <div className="host-identity">
                        <h3>{f.name}</h3>
                        {f.active === false && <span className="host-response-state">غیرفعال</span>}
                      </div>
                      <span
                        className="host-confirmed-count"
                        dir="ltr"
                        tabIndex={0}
                        title={`${f.members.filter((m) => m.status === 'attending').length} نفر از ${f.members.length} عضو خانواده حضورشان را تأیید کرده‌اند`}
                        aria-label={`${f.members.filter((m) => m.status === 'attending').length} نفر از ${f.members.length} عضو خانواده حضورشان را تأیید کرده‌اند`}
                      >
                        {f.members.filter((m) => m.status === 'attending').length}/
                        {f.members.length}
                      </span>
                      <div className="host-people">
                        {f.members.every((m) => m.status === 'pending') ? (
                          <span className="host-person" data-status="pending">
                            بی‌پاسخ
                          </span>
                        ) : (
                          f.members.map((m, i) => (
                            <span className="host-person" key={m.id || i} data-status={m.status}>
                              <strong>{m.name}</strong>
                              <small>{personLabels[m.status]}</small>
                            </span>
                          ))
                        )}
                      </div>
                      <div className="host-bringing" data-empty={!f.gifts.length}>
                        {!!f.gifts.length && <span className="host-mobile-label">می‌آورند</span>}
                        {f.gifts.length ? (
                          <ul>
                            {f.gifts.map((id) => (
                              <li key={id}>
                                <Check size={13} aria-hidden="true" />
                                {giftName(f, id)}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="host-cell-empty" aria-label="هدیه‌ای ثبت نشده">
                            —
                          </span>
                        )}
                      </div>
                      <div
                        className="host-parking-cell"
                        data-empty={!f.vehicle && f.reservedParkingNumber == null}
                      >
                        {f.vehicle ? (
                          <>
                            <span className="host-mobile-label">خودرو</span>
                            <div className="host-plate-copy">
                              <b dir="ltr">{f.vehicle.plate}</b>
                              <button
                                className="host-icon-button"
                                aria-label={`کپی اطلاعات خودرو ${f.name}`}
                                title="کپی مشخصات خودرو"
                                onClick={() =>
                                  void copy(formatVehicle(f.vehicle!), `car-${f.slug}`)
                                }
                              >
                                {copied === `car-${f.slug}` ? (
                                  <Check size={15} />
                                ) : (
                                  <Copy size={15} />
                                )}
                              </button>
                            </div>
                            <small dir="ltr">
                              {f.vehicle.brand} · {f.vehicle.color}
                            </small>
                          </>
                        ) : f.reservedParkingNumber == null ? (
                          <span className="host-cell-empty" aria-label="خودرویی ثبت نشده">
                            —
                          </span>
                        ) : null}
                        {f.reservedParkingNumber != null && (
                          <small>پارکینگ رزروشده {fa(f.reservedParkingNumber)}</small>
                        )}
                      </div>
                      <div className="host-row-actions">
                        {canManage && (
                          <button
                            className="host-icon-button"
                            aria-label={`ویرایش خانواده ${f.name}`}
                            title="ویرایش خانواده"
                            onClick={() => setEditing(f)}
                          >
                            <Pencil size={15} />
                          </button>
                        )}
                        <button
                          className="host-icon-button"
                          aria-label={`کپی پیام دعوت ${f.name}`}
                          title="کپی پیام دعوت"
                          onClick={() => void copy(inviteMessage(f), `msg:${f.slug}`)}
                        >
                          {copied === `msg:${f.slug}` ? (
                            <Check size={15} />
                          ) : (
                            <MessageSquareText size={15} />
                          )}
                        </button>
                        <button
                          className="host-icon-button"
                          aria-label={`کپی لینک ${f.name}`}
                          title="کپی لینک دعوت"
                          onClick={() => void copy(url(f.slug), f.slug)}
                        >
                          {copied === f.slug ? <Check size={15} /> : <Copy size={15} />}
                        </button>
                        <a
                          className="host-icon-button"
                          aria-label={`باز کردن دعوت ${f.name}`}
                          title="باز کردن دعوت"
                          href={url(f.slug)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <ArrowUpLeft size={16} />
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
                {!visible.length && (
                  <p className="host-empty" role="status">
                    خانواده‌ای با این فیلتر پیدا نشد.
                  </p>
                )}
                <div className="host-links-export">
                  <button
                    className="host-button"
                    onClick={() =>
                      void copy(
                        families.map((f) => `${f.name}\n${url(f.slug)}`).join('\n\n'),
                        'all',
                      )
                    }
                  >
                    {copied === 'all' ? <Check size={15} /> : <Copy size={15} />}کپی همهٔ لینک‌های
                    دعوت
                  </button>
                </div>
              </section>
            )}
            {view === 'gifts' && (
              <section aria-label="فهرست پذیرایی و هدیه‌ها">
                <div className="host-console-caption">
                  <h2>چه کسی چی می‌آورد؟</h2>
                  <span>انتخاب‌های ثبت‌شدهٔ خانواده‌ها</span>
                </div>
                <div className="host-gift-register">
                  {giftOptions.map((option) => {
                    const all = families.filter((f) => f.gifts.includes(option.id));
                    const selected = searched.filter((f) => f.gifts.includes(option.id));
                    return (
                      <article key={option.id}>
                        <header>
                          <h3>{option.title}</h3>
                          <span>
                            <strong>{fa(all.length)}</strong> / {fa(option.capacity)}
                          </span>
                        </header>
                        <progress
                          max={option.capacity}
                          value={all.length}
                          aria-label={`ظرفیت ${option.title}`}
                        />
                        {selected.length ? (
                          <ul>
                            {selected.map((f) => (
                              <li key={f.slug}>
                                <strong>{f.name}</strong>
                                <span>{giftName(f, option.id)}</span>
                                {f.members.every((m) => m.status === 'declined') && (
                                  <small>حضور لغو شده؛ برای هدیه هماهنگ کنید</small>
                                )}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="host-cell-empty" aria-label="انتخابی برای نمایش نیست">
                            —
                          </span>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
            {view === 'parking' && (
              <section aria-label="فهرست خودروها">
                <div className="host-console-caption">
                  <h2>پارکینگ و خودروها</h2>
                  <span>{fa(cars.length)} خودرو</span>
                </div>
                {!!cars.length && (
                  <button
                    className="host-button host-copy-cars"
                    onClick={() =>
                      void copy(cars.map((f) => formatVehicle(f.vehicle!)).join('\n'), 'cars')
                    }
                  >
                    <Copy size={15} />
                    {copied === 'cars' ? 'کپی شد' : 'کپی همهٔ خودروها'}
                  </button>
                )}
                <div className="host-car-list">
                  {cars.map((f) => (
                    <article key={f.slug}>
                      <CarFront size={20} aria-hidden="true" />
                      <div>
                        <h3>{f.name}</h3>
                        <p dir="ltr">
                          {f.vehicle!.brand} · {f.vehicle!.color}
                        </p>
                        {f.reservedParkingNumber != null && (
                          <p>پارکینگ رزروشده {fa(f.reservedParkingNumber)}</p>
                        )}
                      </div>
                      <b dir="ltr" aria-label={`پلاک ${f.vehicle!.plate}`}>
                        {f.vehicle!.plate}
                      </b>
                      <button
                        className="host-icon-button"
                        aria-label={`کپی اطلاعات خودرو ${f.name}`}
                        title="کپی مشخصات خودرو"
                        onClick={() => void copy(formatVehicle(f.vehicle!), `car-${f.slug}`)}
                      >
                        {copied === `car-${f.slug}` ? <Check size={16} /> : <Copy size={16} />}
                      </button>
                    </article>
                  ))}
                </div>
                {!cars.length && (
                  <p className="host-empty" role="status">
                    {query ? 'خودرویی با این مشخصات پیدا نشد.' : 'هنوز درخواست پارکینگ ثبت نشده.'}
                  </p>
                )}
              </section>
            )}
          </div>
        </>
      )}
      {editing && (
        <HostFamilyEditor
          key={editing.id || 'new'}
          family={editing}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}
      <footer>
        {canManage ? 'پنل مدیریت دورهمی یلدا' : 'اطلاعات مهمان‌ها فقط در اختیار میزبان است.'}
      </footer>
    </main>
  );
}
