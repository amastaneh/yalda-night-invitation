'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import * as motion from 'motion/react-m';
import Image from 'next/image';
import venueLinks from '../../../../config/venue-links.json';
import {
  ArrowDown,
  ArrowUpLeft,
  Building2,
  BookOpen,
  CalendarDays,
  ChevronDown,
  Clock,
  MapPin,
  Phone,
  Snowflake,
  Sparkles,
  SquareParking,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { LivingPhoto } from './living-photo';
import { PartyMusic } from './party-music';
import { FortuneBook } from './fortune-book';
import { EveningPalette } from './evening-palette';
import { WifiCard } from './wifi-card';
import { playFortuneSound } from '@/lib/party-sound';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';
import { api, basePath, getSession, saveSession, download } from '@/lib/api';
import { formatCount, type Locale } from '@/lib/i18n';
import {
  timeLabel,
  calendarICS,
  calendarLinks,
  number,
} from '../../../../packages/shared/src/format';
import {
  torontoDay,
  householdTitle,
  type DailyFortune,
} from '../../../../packages/shared/src/party';
import type { InvitationData } from '../../../../packages/shared/src';
const Rsvp = dynamic(() => import('./rsvp').then((m) => m.Rsvp));
const Gifts = dynamic(() => import('./gifts').then((m) => m.Gifts));
const PUBLIC_FORTUNE_KEY = 'yalda-public-fortune';

function readPublicFortune(): { day: string; ghazal?: number; index?: number } | null {
  try {
    const raw = localStorage.getItem(PUBLIC_FORTUNE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { day?: unknown; ghazal?: unknown; index?: unknown };
    if (parsed?.day !== torontoDay()) {
      localStorage.removeItem(PUBLIC_FORTUNE_KEY);
      return null;
    }
    const ghazal = typeof parsed.ghazal === 'number' ? parsed.ghazal : undefined;
    const index = typeof parsed.index === 'number' ? parsed.index : undefined;
    if (ghazal === undefined && index === undefined) return null;
    return { day: parsed.day, ghazal, index };
  } catch {
    return null;
  }
}

function writePublicFortune(value: DailyFortune) {
  if (typeof value.ghazal !== 'number') return;
  try {
    localStorage.setItem(
      PUBLIC_FORTUNE_KEY,
      JSON.stringify({ day: value.day, ghazal: value.ghazal }),
    );
  } catch {
    // ignore storage errors
  }
}

const gentleArrival = {
  initial: { opacity: 0, y: 22 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.12 },
  transition: { duration: 0.8, ease: 'easeOut' },
} as const;
const introItem = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.9 } },
};

export function Invitation({
  invitationSlug,
  locale = 'fa',
}: {
  invitationSlug?: string;
  locale?: Locale;
}) {
  const isEn = locale === 'en';
  const [data, setData] = useState<InvitationData | null>(null);
  useEffect(() => {
    const prevDir = document.documentElement.dir;
    const prevLang = document.documentElement.lang;
    document.documentElement.dir = isEn ? 'ltr' : 'rtl';
    document.documentElement.lang = locale;
    return () => {
      document.documentElement.dir = prevDir || 'rtl';
      document.documentElement.lang = prevLang || 'fa';
    };
  }, [isEn, locale]);
  const [loading, setLoading] = useState(true);
  const [photoReady, setPhotoReady] = useState(false);
  const [introViewed, setIntroViewed] = useState(false);
  const [error, setError] = useState('');
  const [fortune, setFortune] = useState<DailyFortune | null>(null);
  const [fortuneOpen, setFortuneOpen] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [fortunePhase, setFortunePhase] = useState(0);
  const fortuneTrigger = useRef<HTMLButtonElement>(null);
  const fortuneAttempt = useRef(0);
  const fortuneBusy = useRef(false);
  const fortuneSound = useRef<(() => void) | null>(null);
  const fortuneTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(
    () => () => {
      fortuneAttempt.current++;
      fortuneTimers.current.forEach(clearTimeout);
      fortuneSound.current?.();
    },
    [],
  );
  const bootstrap = useRef<Promise<InvitationData | null> | null>(null);
  const reload = useCallback(async () => {
    const next = await api<InvitationData>('/invitation');
    setData(next);
    return next;
  }, []);
  useEffect(() => {
    let active = true;
    if (!bootstrap.current)
      bootstrap.current = (async () => {
        const url = new URL(window.location.href);
        const token = url.searchParams.get('token');
        const family = invitationSlug || url.searchParams.get('family');
        if (token || family) {
          if (token) {
            url.searchParams.delete('token');
            window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
          }
          sessionStorage.removeItem('yalda-guest');
          const auth = await api<{ session: string; invitation?: InvitationData }>(
            '/auth/invite',
            'guest',
            family ? { family } : { token },
          );
          saveSession('guest', auth.session);
          if (auth.invitation) return auth.invitation;
        }
        const session = getSession('guest');
        if (session && /^[0-9]{6}$/.test(session)) {
          const auth = await api<{ session: string; invitation?: InvitationData }>(
            '/auth/invite',
            'guest',
            { family: session },
          );
          saveSession('guest', auth.session);
          if (auth.invitation) return auth.invitation;
        }
        return session ? api<InvitationData>('/invitation') : null;
      })();
    void bootstrap.current
      .then((result) => {
        if (active) {
          setData(result);
          if (result?.dailyFortune) {
            setFortune(result.dailyFortune);
          } else if (!result) {
            const saved = readPublicFortune();
            if (saved) {
              void api<DailyFortune>('/public/fortune', 'guest', {
                ghazal: saved.ghazal,
                index: saved.index,
              })
                .then((resolved) => {
                  if (!active) return;
                  setFortune(resolved);
                  writePublicFortune(resolved);
                })
                .catch(() => {
                  // ignore transient network errors on background hydration
                });
            }
          }
        }
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [invitationSlug]);
  async function drawFortune() {
    if (fortuneBusy.current) return;
    fortuneBusy.current = true;
    const attempt = ++fortuneAttempt.current;
    fortuneTimers.current.forEach(clearTimeout);
    fortuneSound.current?.();
    const revealDuration = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 150
      : fortune?.day === torontoDay()
        ? 2200
        : 3400;
    fortuneSound.current = playFortuneSound(false, revealDuration / 1000);
    setFortunePhase(0);
    setDrawing(true);
    setFortuneOpen(true);
    try {
      fortuneTimers.current = [0.28, 0.65].map((fraction, phase) =>
        setTimeout(() => {
          if (fortuneAttempt.current === attempt) setFortunePhase(phase + 1);
        }, revealDuration * fraction),
      );
      const savedPublic = !data ? readPublicFortune() : null;
      const [result] = await Promise.all([
        fortune?.day === torontoDay() &&
        typeof fortune.poem === 'string' &&
        typeof fortune.ghazal === 'number'
          ? Promise.resolve(fortune)
          : data
            ? api<DailyFortune>('/guest/fortune', 'guest', {})
            : api<DailyFortune>(
                '/public/fortune',
                'guest',
                savedPublic ? { ghazal: savedPublic.ghazal, index: savedPublic.index } : {},
              ).then((next) => {
                writePublicFortune(next);
                return next;
              }),
        new Promise<void>((resolve) => window.setTimeout(resolve, revealDuration)),
      ]);
      if (fortuneAttempt.current !== attempt) return;
      setFortune(result);
      fortuneSound.current?.();
      fortuneSound.current = playFortuneSound(true);
    } catch (err) {
      if (fortuneAttempt.current !== attempt) return;
      changeFortuneOpen(false);
      toast.error((err as Error).message);
    } finally {
      if (fortuneAttempt.current === attempt) {
        setDrawing(false);
        fortuneBusy.current = false;
        fortuneTimers.current.forEach(clearTimeout);
      }
    }
  }
  function changeFortuneOpen(open: boolean) {
    setFortuneOpen(open);
    if (!open) {
      fortuneAttempt.current++;
      fortuneBusy.current = false;
      fortuneTimers.current.forEach(clearTimeout);
      fortuneSound.current?.();
      setDrawing(false);
      requestAnimationFrame(() => fortuneTrigger.current?.focus({ preventScroll: true }));
    }
  }
  const event = data?.event;
  const reservedParkingNumber = data?.reservedParkingNumber;
  const contacts = (event?.contact || '')
    .split('·')
    .map((phone) => phone.trim())
    .filter(Boolean)
    .map((phone, i) => ({
      phone: phone.replace(/[^+0-9]/g, ''),
      name: isEn
        ? ['Faye', 'Amir'][i] || 'Host'
        : event?.host.split(' و ')[i] || 'میزبان',
    }));
  const poem =
    fortune && typeof fortune.poem === 'string' && typeof fortune.ghazal === 'number'
      ? { poem: fortune.poem, ghazal: fortune.ghazal }
      : null;
  const langSwitchHref = invitationSlug
    ? `${basePath}/invite/${invitationSlug}/${isEn ? 'fa' : 'en'}/`
    : null;
  return (
    <main
      className={`invitation light winter-page ${isEn ? 'is-en' : ''}`}
      dir={isEn ? 'ltr' : 'rtl'}
      lang={locale}
    >
      {!loading && photoReady && <PartyMusic locale={locale} />}
      {(loading || !photoReady) && (
        <div className="invitation-loading" role="status" aria-live="polite">
          <span className="loading-seal" aria-hidden="true">
            ✺
          </span>
          <span className="loading-orbit" aria-hidden="true" />
          <strong>
            {loading
              ? isEn
                ? 'Opening your invitation…'
                : 'در حال باز کردن دعوت‌نامهٔ شما…'
              : isEn
                ? 'Preparing the evening scene…'
                : 'در حال نمایش تصویر مهمانی…'}
          </strong>
          <small>{isEn ? 'Just a moment with us.' : 'چند لحظه همراه ما باشید.'}</small>
        </div>
      )}
      <div className="winter-atmosphere" aria-hidden="true">
        {Array.from({ length: 22 }, (_, i) => (
          <i
            key={i}
            style={{
              left: `${(i * 37) % 100}%`,
              animationDelay: `-${i * 2.3}s`,
              animationDuration: `${15 + (i % 9)}s`,
            }}
          />
        ))}
      </div>
      <a href="#main-content" className="skip-link">
        {isEn ? 'Skip to main content' : 'رفتن به محتوای اصلی'}
      </a>
      <motion.header
        className="winter-header winter-width"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: photoReady ? 1 : 0, y: photoReady ? 0 : -12 }}
        transition={{ duration: 0.8, delay: 0.12 }}
      >
        <a className="wordmark" href={`${basePath}/`}>
          <span className="winter-seal" aria-hidden="true">
            ✺
          </span>{' '}
          {isEn ? 'Yalda Night' : 'دورهمی یلدا'}{' '}
          <span className="winter-latin" lang="en">
            A WINTER GATHERING
          </span>
        </a>
        <nav aria-label={isEn ? 'Main navigation' : 'فهرست اصلی'}>
          {data && (
            <>
              <a href="#gifts">{isEn ? 'Yalda Table' : 'سفرهٔ یلدا'}</a>
              <a href="#hafez">{isEn ? 'Daily Hafez' : 'فال امروز'}</a>
              <Button asChild size="sm" variant="outline">
                {(() => {
                  const hasRsvp = data.members.some((m) => m.status !== 'pending');
                  return (
                    <a href={hasRsvp ? '#details' : '#rsvp'}>
                      {hasRsvp
                        ? isEn
                          ? 'Event Details'
                          : 'جزئیات مهمانی'
                        : isEn
                          ? 'RSVP'
                          : 'دعوت شما'}{' '}
                      <ArrowDown size={14} />
                    </a>
                  );
                })()}
              </Button>
            </>
          )}
          {!data && (
            <>
              <a href="#hafez">{isEn ? 'Daily Hafez' : 'فال امروز'}</a>
              <Snowflake size={22} aria-hidden="true" />
            </>
          )}
        </nav>
        {langSwitchHref && (
          <a
            className="lang-switch"
            href={langSwitchHref}
            lang={isEn ? 'fa' : 'en'}
            dir={isEn ? 'rtl' : 'ltr'}
          >
            {isEn ? 'فارسی' : 'English'}
          </a>
        )}
      </motion.header>
      <section className="winter-hero winter-width" id="main-content">
        <motion.div
          className="winter-hero-copy"
          id="invitation-intro"
          initial="hidden"
          whileInView={photoReady ? 'visible' : 'hidden'}
          viewport={{ once: true, amount: 0.12 }}
          onViewportEnter={() => setIntroViewed(true)}
          variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.18 } } }}
        >
          {data && (
            <motion.p className="winter-greeting" variants={introItem}>
              {isEn
                ? `${data.household.name}, you’re invited.`
                : `${householdTitle(data.household.name, data.members.length)}، شما دعوتید.`}
            </motion.p>
          )}
          <motion.h1
            className={photoReady && introViewed ? 'hero-title-lit' : ''}
            variants={introItem}
          >
            <span className="hero-title-line">{isEn ? 'Outside, snow.' : 'بیرون، برف.'}</span>
            <br />{' '}
            <span className="hero-title-line">
              {isEn ? (
                <>
                  Inside, <em>Yalda.</em>
                </>
              ) : (
                <>
                  اینجا، <em>یلدا.</em>
                </>
              )}
            </span>
          </motion.h1>
          <motion.p className="winter-subtitle" variants={introItem}>
            {isEn
              ? 'Pomegranates, sweets, and poetry — gathered around one table.'
              : 'انار و شیرینی و شعر؛ دور یک میز.'}
          </motion.p>
          {event ? (
            <Button asChild className="winter-main-cta">
              <motion.a href="#gifts" variants={introItem}>
                {isEn ? 'What to bring for the table?' : 'برای سفره چی بیاریم؟'}{' '}
                <ArrowDown size={17} />
              </motion.a>
            </Button>
          ) : (
            <div className="winter-gate" role="status">
              {loading
                ? isEn
                  ? 'Opening your invitation…'
                  : 'در حال باز کردن دعوت‌نامه…'
                : error ||
                  (isEn
                    ? 'Open using your personal family invitation link.'
                    : 'با لینک اختصاصی خانواده وارد شوید.')}
            </div>
          )}
          {reservedParkingNumber != null && (
            <motion.a
              className="winter-parking-shortcut"
              href="#reserved-parking"
              variants={introItem}
            >
              <SquareParking size={17} aria-hidden="true" />{' '}
              {isEn ? 'Your reserved parking' : 'پارکینگ رزروشدهٔ شما'}
            </motion.a>
          )}
          <div className="winter-signature">
            <span aria-hidden="true">✧</span>{' '}
            {isEn ? 'A Persian winter gathering' : 'یک دورهمیِ ایرانی'}{' '}
            <span className="winter-line" />
          </div>
        </motion.div>
        <LivingPhoto onReady={() => setPhotoReady(true)} ready={photoReady} locale={locale} />
      </section>
      {data && event && (
        <>
          <section
            id="details"
            className="winter-details winter-width"
            aria-label={isEn ? 'Event details' : 'جزئیات مهمانی'}
          >
            <EventTimeCard data={data} locale={locale} />
            <motion.div
              className="venue-location-card"
              {...gentleArrival}
              transition={{ ...gentleArrival.transition, delay: 0.08 }}
            >
              <div className="venue-location-copy">
                <span className="venue-address">
                  <small>
                    <MapPin size={16} /> {isEn ? 'Venue' : 'محل دورهمی'}
                  </small>
                  <strong dir={event.venue.includes('Sloane') ? 'ltr' : undefined}>
                    {event.venue || (isEn ? 'Host Residence' : 'خانهٔ میزبان')}
                  </strong>
                  <span dir={event.venue.includes('Sloane') ? 'ltr' : undefined}>
                    {event.address}
                  </span>
                  {event.venue.includes('Sloane') && (
                    <small>{isEn ? 'Floor 2 · Grid Lounge' : event.entrance}</small>
                  )}
                </span>
                <nav
                  className="venue-route-links"
                  aria-label={isEn ? 'Directions' : 'مسیریابی مهمانی'}
                >
                  <a
                    className="venue-map-button venue-action"
                    aria-label={isEn ? 'Building directions' : 'موقعیت ساختمان'}
                    href={
                      event.venue.includes('Sloane')
                        ? venueLinks.building
                        : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(event.address)}`
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span className="venue-route-icon" aria-hidden="true">
                      <Building2 size={22} strokeWidth={1.6} />
                    </span>
                    <span className="venue-route-label">
                      <strong>{isEn ? 'Building' : 'ساختمان'}</strong>
                      <small>{isEn ? 'East Tower' : 'برج شرقی'}</small>
                    </span>
                    <ArrowUpLeft className="venue-route-arrow" size={17} aria-hidden="true" />
                  </a>
                  {event.venue.includes('Sloane') && (
                    <a
                      className="venue-parking-button venue-action"
                      aria-label={
                        isEn ? 'Parking directions' : 'مسیریابی پارکینگ برج شرقی و غربی'
                      }
                      href={venueLinks.parking}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="venue-route-icon" aria-hidden="true">
                        <SquareParking size={22} strokeWidth={1.6} />
                      </span>
                      <span className="venue-route-label">
                        <strong>{isEn ? 'Parking' : 'پارکینگ'}</strong>
                        <small>{isEn ? 'East & West Towers' : 'برج شرقی و غربی'}</small>
                      </span>
                      <ArrowUpLeft className="venue-route-arrow" size={17} aria-hidden="true" />
                    </a>
                  )}
                </nav>
              </div>
              {event.venue.includes('Sloane') && (
                <div className="venue-photo">
                  <Image
                    src={`${basePath}/images/sloane-east-tower.webp`}
                    alt={
                      isEn
                        ? 'Sloane Apartments East Tower entrance'
                        : 'ورودی و نمای ساختمان اسلون، برج شرقی'
                    }
                    width={480}
                    height={360}
                    sizes="(max-width: 640px) 100vw, 240px"
                  />
                  <span>{isEn ? 'Waiting for you here' : 'اینجا منتظرتونیم'}</span>
                </div>
              )}
              {contacts.length > 0 && (
                <section
                  className="venue-contact-block"
                  aria-label={isEn ? 'Entry & parking coordination' : 'هماهنگی ورود و پارکینگ'}
                >
                  {reservedParkingNumber != null && (
                    <dl className="venue-parking-reservation" id="reserved-parking">
                      <dt>
                        <SquareParking size={19} aria-hidden="true" />
                        <span>
                          {isEn ? 'Your reserved parking spot' : 'شمارهٔ پارکینگ رزروشده شما'}
                        </span>
                      </dt>
                      <dd dir="ltr">{formatCount(reservedParkingNumber, locale)}</dd>
                    </dl>
                  )}
                  <div className="venue-contact-intro">
                    <h3>{isEn ? 'Entry & parking' : 'هماهنگی ورود و پارکینگ'}</h3>
                    <p>
                      {reservedParkingNumber != null
                        ? isEn
                          ? 'If you need help with entry or finding your spot, give either of us a call.'
                          : 'اگر برای ورود یا پیدا کردن جای پارک کمک خواستید، با یکی از ما تماس بگیرید.'
                        : isEn
                          ? 'Reach out to either of us for entry or parking, and add your vehicle details in your RSVP.'
                          : 'برای ورود یا پارکینگ، با یکی از ما هماهنگ کنید؛ مشخصات خودرو را هم در پاسخ دعوت بنویسید.'}
                    </p>
                  </div>
                  <div className="venue-contact-links">
                    {contacts.map(({ name, phone }) => (
                      <a
                        key={phone}
                        className="venue-action"
                        href={`tel:${phone.length === 10 ? '+1' : ''}${phone}`}
                        aria-label={isEn ? `Call ${name}` : `تماس با ${name}`}
                      >
                        <span className="venue-contact-name">
                          <small>{isEn ? 'Call' : 'تماس با'}</small>
                          <strong>{name}</strong>
                        </span>
                        <span className="venue-contact-phone-icon" aria-hidden="true">
                          <Phone size={17} strokeWidth={1.7} />
                        </span>
                        <span className="venue-contact-number" dir="ltr">
                          {phone.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3')}
                        </span>
                      </a>
                    ))}
                  </div>
                </section>
              )}
              <WifiCard locale={locale} />
            </motion.div>
          </section>
          {event.features.gifts && <Gifts data={data} reload={reload} locale={locale} />}
          <section className="winter-bottom winter-width">
            <motion.div id="rsvp" className="winter-rsvp" {...gentleArrival}>
              <h2>{isEn ? 'We can’t wait to see you' : 'منتظر شما هستیم'}</h2>
              <p className="muted">
                {isEn
                  ? 'Let us know who’s coming so we can save your seats around the table ❤️'
                  : 'بگید کی میاد تا جاش رو دور میز نگه داریم ❤️'}
              </p>
              <Rsvp data={data} onSaved={reload} locale={locale} />
            </motion.div>
            {event.features.hafez && (
              <motion.div
                id="hafez"
                className="winter-hafez fortune-lounge"
                {...gentleArrival}
                transition={{ ...gentleArrival.transition, delay: 0.1 }}
              >
                <div className="fortune-lounge-art">
                  <span className="fortune-lounge-orbit" aria-hidden="true" />
                  <span className="fortune-lounge-star star-a" aria-hidden="true">
                    ✦
                  </span>
                  <span className="fortune-lounge-star star-b" aria-hidden="true">
                    ✧
                  </span>
                  <FortuneBook opening={drawing} interactive />
                </div>
                <h2>{isEn ? 'Hafez, for today.' : 'حافظ، برای امروز.'}</h2>
                <p className="fortune-lounge-copy">
                  {isEn
                    ? 'Make a quiet wish in your heart; leave the rest to Hafez.'
                    : 'یه نیت توی دلتون کنید؛ باقی‌ش با حافظ.'}
                </p>
                <Button
                  variant="outline"
                  className="fortune-intention-button"
                  ref={fortuneTrigger}
                  disabled={drawing || (event ? event.status !== 'open' : false)}
                  onClick={drawFortune}
                >
                  <BookOpen size={17} />
                  {drawing
                    ? isEn
                      ? 'Opening the Divan…'
                      : 'در حال گشودن دیوان…'
                    : fortune?.day === torontoDay()
                      ? isEn
                        ? 'View today’s fortune'
                        : 'دیدن فال امروز'
                      : isEn
                        ? 'I’ve made a wish'
                        : 'نیت کردم'}
                </Button>
                {fortune?.day === torontoDay() && (
                  <small className="fortune-tomorrow">
                    <Clock size={13} />
                    {isEn ? 'Come back tomorrow for a new fortune.' : 'برای فال بعدی، فردا سر بزنید.'}
                  </small>
                )}
              </motion.div>
            )}
          </section>
        </>
      )}
      {!data && (
        <section className="winter-public-hafez winter-width">
          <motion.div
            id="hafez"
            className="winter-hafez fortune-lounge"
            {...gentleArrival}
            transition={{ ...gentleArrival.transition, delay: 0.1 }}
          >
            <div className="fortune-lounge-art">
              <span className="fortune-lounge-orbit" aria-hidden="true" />
              <span className="fortune-lounge-star star-a" aria-hidden="true">
                ✦
              </span>
              <span className="fortune-lounge-star star-b" aria-hidden="true">
                ✧
              </span>
              <FortuneBook opening={drawing} interactive />
            </div>
            <h2>{isEn ? 'Hafez, for today.' : 'حافظ، برای امروز.'}</h2>
            <p className="fortune-lounge-copy">
              {isEn
                ? 'Make a quiet wish in your heart; leave the rest to Hafez.'
                : 'یه نیت توی دلتون کنید؛ باقی‌ش با حافظ.'}
            </p>
            <Button
              variant="outline"
              className="fortune-intention-button"
              ref={fortuneTrigger}
              disabled={drawing}
              onClick={drawFortune}
            >
              <BookOpen size={17} />
              {drawing
                ? isEn
                  ? 'Opening the Divan…'
                  : 'در حال گشودن دیوان…'
                : fortune?.day === torontoDay()
                  ? isEn
                    ? 'Read today’s fortune again'
                    : 'فال امروز را دوباره بخوانید'
                  : isEn
                    ? 'I’ve made a wish · Reveal fortune'
                    : 'نیت کردم؛ فال امروز'}
            </Button>
            {fortune?.day === torontoDay() && (
              <small className="fortune-tomorrow">
                <Clock size={13} />
                {isEn ? 'Come back tomorrow for a new fortune.' : 'برای فال بعدی، فردا سر بزنید.'}
              </small>
            )}
          </motion.div>
        </section>
      )}
      <EveningPalette locale={locale} />
      <footer className="winter-footer winter-width">
        {[
          { username: 'amastaneh', name: 'امیر' },
          { username: 'faye.satari', name: 'فی' },
        ].map(({ username, name }) => (
          <a
            key={username}
            className="footer-social"
            href={`https://www.instagram.com/${username}/`}
            target="_blank"
            rel="noreferrer"
            aria-label={`اینستاگرام ${name} — ${username}`}
            title={`Instagram · @${username}`}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
          </a>
        ))}
        <a
          className="footer-social footer-repo"
          href="https://github.com/amastaneh/yalda-night-invitation"
          target="_blank"
          rel="noreferrer"
          aria-label="کد پروژه در گیت‌هاب"
          title="GitHub"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 .75a11.25 11.25 0 0 0-3.558 21.922c.563.104.769-.244.769-.542 0-.267-.01-.975-.015-1.914-3.13.68-3.791-1.508-3.791-1.508-.512-1.3-1.25-1.646-1.25-1.646-1.022-.699.078-.685.078-.685 1.13.08 1.725 1.16 1.725 1.16 1.005 1.723 2.636 1.225 3.278.937.102-.728.393-1.225.715-1.507-2.499-.284-5.126-1.25-5.126-5.565 0-1.23.44-2.234 1.16-3.022-.116-.285-.503-1.43.11-2.98 0 0 .945-.303 3.094 1.154A10.79 10.79 0 0 1 12 6.176c.956.005 1.918.129 2.817.378 2.148-1.457 3.092-1.153 3.092-1.153.614 1.549.227 2.694.111 2.979.722.788 1.158 1.792 1.158 3.022 0 4.326-2.63 5.278-5.137 5.557.404.35.765 1.042.765 2.1 0 1.516-.014 2.738-.014 3.11 0 .3.203.65.774.54A11.251 11.251 0 0 0 12 .75Z" />
          </svg>
        </a>
        <a className="footer-host" href={`${basePath}/admin/`}>
          {isEn ? 'Host sign in' : 'ورود میزبان'}
        </a>
      </footer>
      <Dialog open={fortuneOpen} onOpenChange={changeFortuneOpen}>
        <DialogContent
          className={`winter-fortune-dialog fortune-ceremony ${drawing ? 'is-unveiling' : 'is-revealed'}`}
        >
          <div className={`fortune-reveal-stage fortune-phase-${fortunePhase}`} aria-hidden="true">
            <div className="fortune-golden-halo" />
            <div className="fortune-orbit-dust">
              {Array.from({ length: 12 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    left: `${12 + ((i * 23) % 77)}%`,
                    top: `${12 + ((i * 31) % 76)}%`,
                    animationDelay: `${i * -0.17}s`,
                  }}
                />
              ))}
            </div>
            <FortuneBook opening={drawing} />
            <Sparkles className="fortune-star" size={24} />
            <span className="fortune-light-trail trail-one" />
            <span className="fortune-light-trail trail-two" />
          </div>
          <DialogTitle>
            {drawing
              ? (isEn
                  ? [
                      'Close your eyes, make a wish…',
                      'Turning the pages of Hafez…',
                      'This ghazal is for you…',
                    ]
                  : ['چشم‌ها رو ببندید، نیت کنید…', 'حافظ داره ورق می‌خوره…', 'این غزل، برای شماست…'])[
                  fortunePhase
                ]
              : isEn
                ? 'Your Hafez fortune for today'
                : 'این فال امروز شماست'}
          </DialogTitle>
          <DialogDescription>
            {drawing
              ? isEn
                ? 'A quiet moment, just you and your wish.'
                : 'چند لحظه، فقط شما و نیتتون.'
              : isEn
                ? 'Come back tomorrow for a new fortune.'
                : 'برای فال بعدی، فردا سر بزنید.'}
          </DialogDescription>
          {drawing && (
            <div className="fortune-ceremony-progress">
              <span className="fortune-progress-line" aria-hidden="true">
                <i />
              </span>
              <p className="fortune-reveal-status" role="status">
                {isEn ? 'Opening the Divan' : 'در حال گشودن دیوان'}
                <span aria-hidden="true"> ✦</span>
              </p>
              <span className="fortune-progress-stars" aria-hidden="true">
                {[0, 1, 2].map((step) => (
                  <i className={fortunePhase >= step ? 'is-lit' : ''} key={step}>
                    ✦
                  </i>
                ))}
              </span>
            </div>
          )}
          {!drawing && poem && (
            <div className="fortune-revealed-poem">
              <blockquote className="fortune-poem">
                {poem.poem.split('\n').map((line, index) => (
                  <span className={`fortune-ink-line ink-line-${index}`} key={line}>
                    {line}
                    <br />
                  </span>
                ))}
              </blockquote>
              <a
                className="text-link"
                href={`https://ganjoor.net/hafez/ghazal/sh${poem.ghazal}`}
                target="_blank"
                rel="noreferrer"
              >
                {isEn
                  ? `Ghazal ${poem.ghazal} · Read on Ganjoor`
                  : `غزل ${number(poem.ghazal)} · خواندن در گنجور`}
              </a>
              <Button
                variant="outline"
                className="fortune-return"
                onClick={() => changeFortuneOpen(false)}
              >
                {isEn ? 'Back to the gathering' : 'برگشت به دورهمی'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
function EventTimeCard({ data, locale }: { data: InvitationData; locale: Locale }) {
  const isEn = locale === 'en';
  const { event } = data;
  const parts = new Intl.DateTimeFormat(isEn ? 'en-CA' : 'fa-IR-u-ca-persian', {
    timeZone: 'America/Toronto',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  }).formatToParts(new Date(event.startsAt));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value;
  const solarYear = new Intl.DateTimeFormat('en-US-u-ca-persian', {
    timeZone: 'America/Toronto',
    year: 'numeric',
  })
    .formatToParts(new Date(event.startsAt))
    .find((p) => p.type === 'year')!.value;
  const year = isEn
    ? part('year')
    : new Intl.NumberFormat('fa-IR', { useGrouping: false }).format(Number(solarYear) + 1180);
  const gregorian = isEn
    ? new Intl.DateTimeFormat('en-US-u-ca-persian', {
        timeZone: 'America/Toronto',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date(event.startsAt))
    : new Intl.DateTimeFormat('fa-IR-u-ca-gregory', {
        timeZone: 'America/Toronto',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date(event.startsAt));
  const enTime = (iso: string) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Toronto',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(iso));
  const endParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(event.endsAt));
  const startLabel = isEn ? enTime(event.startsAt) : timeLabel(event.startsAt);
  const end = isEn
    ? enTime(event.endsAt)
    : endParts === '00:00'
      ? '۲۴:۰۰'
      : timeLabel(event.endsAt);
  return (
    <motion.div className="venue-time-card time-keepsake" {...gentleArrival}>
      <div className="venue-time-heading">
        <span className="venue-time-kicker">{isEn ? 'Save the evening' : 'قرار ما'}</span>
        <span className="venue-time-star" aria-hidden="true">
          ✦
        </span>
      </div>
      <div className="venue-date-body">
        <time
          className="venue-date-leaf"
          dateTime={event.startsAt}
          aria-label={`${part('weekday')} ${part('day')} ${part('month')} ${year}`}
        >
          <span className="venue-leaf-month">{part('month')}</span>
          <strong className="venue-leaf-day">{part('day')}</strong>
          <span className="venue-leaf-year">{year}</span>
        </time>
        <div className="venue-date-caption">
          <strong>{part('weekday')}</strong>
          <span>{gregorian}</span>
        </div>
      </div>
      <div className="venue-time-window">
        <Clock size={18} aria-hidden="true" />
        <span className="venue-time-hours">
          <time dateTime={event.startsAt}>{startLabel}</time>
          <span>{isEn ? 'to' : 'تا'}</span>
          <time dateTime={event.endsAt}>{end}</time>
        </span>
        <span className="venue-time-zone">{isEn ? 'Toronto time' : 'به وقت تورنتو'}</span>
      </div>
      <CalendarOptions data={data} locale={locale} />
    </motion.div>
  );
}
function CalendarOptions({ data, locale }: { data: InvitationData; locale: Locale }) {
  const isEn = locale === 'en';
  const links = calendarLinks(data.event);
  const calendar = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      if (calendar.current && !calendar.current.contains(event.target as Node))
        calendar.current.open = false;
    };
    window.addEventListener('pointerdown', dismiss);
    return () => window.removeEventListener('pointerdown', dismiss);
  }, []);
  return (
    <details
      className="calendar-options"
      ref={calendar}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus();
        }
      }}
    >
      <summary className="button button-outline venue-action">
        <CalendarDays size={16} />
        {isEn ? 'Add to calendar' : 'ثبت در تقویم'}
        <ChevronDown className="calendar-chevron" size={16} />
      </summary>
      <div className="calendar-menu">
        <span className="calendar-menu-heading">
          {isEn ? 'Choose your calendar' : 'کجا ثبتش کنیم؟'}
        </span>
        <a href={links.google} target="_blank" rel="noreferrer">
          <span className="calendar-provider" aria-hidden="true">
            G
          </span>
          {isEn ? 'Google Calendar' : 'تقویم گوگل'}
          <ArrowUpLeft size={15} aria-hidden="true" />
        </a>
        <a href={links.outlook} target="_blank" rel="noreferrer">
          <span className="calendar-provider" aria-hidden="true">
            O
          </span>
          {isEn ? 'Outlook' : 'اوت‌لوک'}
          <ArrowUpLeft size={15} aria-hidden="true" />
        </a>
        <button
          onClick={() =>
            download(
              calendarICS(data.event, data.eventId),
              'text/calendar;charset=utf-8',
              'yalda.ics',
            )
          }
        >
          <CalendarDays size={18} aria-hidden="true" />
          {isEn ? 'Apple Calendar / Download .ics' : 'تقویم اپل یا دریافت فایل'}
          <ArrowDown size={15} aria-hidden="true" />
        </button>
      </div>
    </details>
  );
}
