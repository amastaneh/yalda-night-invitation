'use client';
import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, RefreshCw, Search, Users, CarFront, Gift, ArrowUpLeft } from 'lucide-react';
import { requestApi } from '@/lib/transport';
import { HostFamilyEditor, type ManagedFamily } from './host-family-editor';
import {
  giftOptions,
  giftDetailLabel,
  type GiftDetails,
} from '../../../../packages/shared/src/party';
import type { Attendance, Vehicle } from '../../../../packages/shared/src';

type Family = {
  id?: number;
  active?: boolean;
  revision?: number;
  slug: string;
  name: string;
  members: { id?: string; name: string; status: Attendance }[];
  gifts: string[];
  giftDetails?: GiftDetails;
  vehicle?: Vehicle | null;
};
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
function responseState(f: Family) {
  const answered = f.members.filter((m) => m.status !== 'pending').length;
  return answered === 0
    ? 'بی‌پاسخ'
    : answered === f.members.length
      ? 'پاسخ حضور ثبت شده'
      : 'پاسخ حضور ناقص';
}
function giftName(f: Family, id: string) {
  const option = giftOptions.find((o) => o.id === id);
  const detail = f.giftDetails?.[id as keyof GiftDetails];
  return detail ? giftDetailLabel(detail) : option?.title || id;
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
      setError('کپی خودکار ممکن نشد؛ لینک را باز و از نوار آدرس کپی کنید.');
    }
  }
  const url = (slug: string) => `${siteUrl}/invite/${slug}`;
  const total = families.flatMap((f) => f.members);
  const searched = families.filter((f) =>
    `${f.name} ${f.slug} ${f.members.map((m) => m.name).join(' ')} ${f.vehicle?.plate || ''} ${f.vehicle?.brand || ''} ${f.vehicle?.model || ''} ${f.gifts.map((id) => giftName(f, id)).join(' ')}`
      .toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase()),
  );
  const visible = searched.filter(
    (f) => status === 'all' || f.members.some((m) => m.status === status),
  );
  const cars = searched.filter((f) => f.vehicle);
  const complete = families.filter((f) => f.members.every((m) => m.status !== 'pending')).length;
  return (
    <main className="host-page host-console">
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
            <p className="host-data-note">
              فقط اطلاعات ثبت‌شده نمایش داده می‌شود. انتخاب هدیه و ثبت حضور مستقل‌اند؛ هدیه اختیاری
              است.
            </p>
            {view === 'families' && (
              <section aria-label="فهرست خانواده‌ها">
                <div className="host-console-caption">
                  <h2>خانواده‌ها</h2>
                  <span>
                    {fa(visible.length)} خانواده · {fa(total.length)} مهمان در کل
                  </span>
                </div>
                <div className="host-table-labels" aria-hidden="true">
                  <span>خانواده و پاسخ حضور</span>
                  <span>چه کسانی می‌آیند؟</span>
                  <span>چه می‌آورند؟</span>
                  <span>پارکینگ</span>
                </div>
                <div className="host-families">
                  {visible.map((f) => (
                    <article className="host-family" key={f.slug}>
                      <div className="host-identity">
                        <h3>{f.name}</h3>
                        {f.active === false && (
                          <span className="host-response-state">دعوت‌نامه غیرفعال</span>
                        )}
                        {canManage && (
                          <button className="host-edit-link" onClick={() => setEditing(f)}>
                            ویرایش خانواده
                          </button>
                        )}
                        <span
                          className="host-response-state"
                          data-complete={f.members.every((m) => m.status !== 'pending')}
                        >
                          {responseState(f)}
                        </span>
                        <details className="host-invite-links">
                          <summary>لینک دعوت</summary>
                          <div>
                            <a href={url(f.slug)} target="_blank" rel="noreferrer">
                              باز کردن دعوت <ArrowUpLeft size={14} />
                            </a>
                            <button
                              aria-label={`کپی لینک ${f.name}`}
                              onClick={() => void copy(url(f.slug), f.slug)}
                            >
                              {copied === f.slug ? <Check size={14} /> : <Copy size={14} />}
                              {copied === f.slug ? 'کپی شد' : 'کپی لینک'}
                            </button>
                          </div>
                        </details>
                      </div>
                      <div className="host-attendance-groups">
                        {statuses.map((s) => {
                          const people = f.members.filter((m) => m.status === s);
                          return people.length ? (
                            <p key={s} data-status={s}>
                              <span>{labels[s]}</span>
                              <strong>{people.map((m) => m.name).join('، ')}</strong>
                            </p>
                          ) : null;
                        })}
                      </div>
                      <div className="host-bringing">
                        <span className="host-mobile-label">پذیرایی و هدیه</span>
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
                          <p className="host-quiet">هدیه‌ای انتخاب نشده</p>
                        )}
                      </div>
                      <div className="host-parking-cell">
                        <span className="host-mobile-label">پارکینگ</span>
                        {f.vehicle ? (
                          <>
                            <span className="host-parking-needed">
                              <CarFront size={15} />
                              نیاز دارند
                            </span>
                            <b dir="ltr">{f.vehicle.plate}</b>
                            <small>
                              {f.vehicle.brand} · {f.vehicle.model} · {f.vehicle.color}
                            </small>
                          </>
                        ) : (
                          <span className="host-quiet">درخواست نشده</span>
                        )}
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
                            <strong>{fa(all.length)}</strong> از {fa(option.capacity)} انتخاب شده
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
                                <small>
                                  {f.members.some((m) => m.status === 'attending')
                                    ? 'حضور تأیید شده'
                                    : f.members.every((m) => m.status === 'declined')
                                      ? 'حضور لغو شده؛ برای هدیه هماهنگ کنید'
                                      : 'حضور قطعی نشده'}
                                </small>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="host-quiet">
                            {all.length
                              ? 'نتیجه‌ای برای این جست‌وجو نیست.'
                              : 'هنوز کسی انتخاب نکرده.'}
                          </p>
                        )}
                        <footer>
                          {fa(Math.max(0, option.capacity - all.length))} ظرفیت باقی مانده
                        </footer>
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
                <div className="host-car-list">
                  {cars.map((f) => (
                    <article key={f.slug}>
                      <CarFront size={22} aria-hidden="true" />
                      <div>
                        <h3>{f.name}</h3>
                        <p>
                          {f.vehicle!.brand} · {f.vehicle!.model} · {f.vehicle!.color}
                        </p>
                        <small>
                          {f.members.some((m) => m.status === 'attending')
                            ? 'حضور تأیید شده'
                            : 'حضور قطعی نشده'}
                        </small>
                      </div>
                      <b dir="ltr" aria-label={`پلاک ${f.vehicle!.plate}`}>
                        {f.vehicle!.plate}
                      </b>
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
