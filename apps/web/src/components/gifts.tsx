'use client';
import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import * as motion from 'motion/react-m';
import { Check, Plus, ArrowUpLeft, Gift, X, Copy, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { api, basePath } from '@/lib/api';
import {
  translateGiftDetail,
  translateGiftNote,
  translateGiftTitle,
  type Locale,
} from '@/lib/i18n';
import { playCardSound } from '@/lib/party-sound';
import { type InvitationData } from '../../../../packages/shared/src';
import {
  birthdayGift,
  giftOptions,
  giftDetailOptions,
  type GiftDetails,
  type GiftKind,
} from '../../../../packages/shared/src/party';
import { Button } from './ui/button';
import { PomegranateBowl } from './pomegranate-bowl';

export function Gifts({
  data,
  reload,
  locale = 'fa',
}: {
  data: InvitationData;
  reload: () => Promise<InvitationData>;
  locale?: Locale;
}) {
  const isEn = locale === 'en';
  const [pending, setPending] = useState<GiftKind | null>(null);
  const [opened, setOpened] = useState<Partial<Record<GiftKind, boolean>>>({});
  const cardGrid = useRef<HTMLDivElement>(null);
  const [emailCopied, setEmailCopied] = useState(false);
  const [draftDetails, setDraftDetails] = useState<GiftDetails>({});
  const [editing, setEditing] = useState<Partial<Record<GiftKind, boolean>>>({});
  const [animated, setAnimated] = useState<
    Partial<Record<GiftKind, { cycle: number; active: boolean }>>
  >({});
  const animationTimers = useRef<Partial<Record<GiftKind, ReturnType<typeof setTimeout>>>>({});
  useEffect(
    () => () => {
      Object.values(animationTimers.current).forEach(clearTimeout);
    },
    [],
  );
  function animate(kind: GiftKind) {
    if (animationTimers.current[kind]) clearTimeout(animationTimers.current[kind]);
    setAnimated((previous) => ({
      ...previous,
      [kind]: { cycle: (previous[kind]?.cycle || 0) + 1, active: true },
    }));
    animationTimers.current[kind] = setTimeout(
      () =>
        setAnimated((previous) => ({
          ...previous,
          [kind]: { cycle: previous[kind]?.cycle || 0, active: false },
        })),
      2200,
    );
  }
  const choices = data.giftChoices;
  const selected = choices.filter((choice) => choice.mine).length;
  function flipCard(kind: GiftKind, nextOpen: boolean) {
    if (pending !== null) return;
    playCardSound();
    setOpened((previous) => ({ ...previous, [kind]: nextOpen }));
  }
  function handleFaceClick(
    event: React.MouseEvent<HTMLDivElement>,
    kind: GiftKind,
    nextOpen: boolean,
  ) {
    const target = event.target as HTMLElement;
    if (target.closest('button, a, input, label, select, textarea')) return;
    flipCard(kind, nextOpen);
  }
  async function choose(kind: GiftKind, selected: boolean, detail?: string) {
    setPending(kind);
    try {
      const wasMine = choices.find((choice) => choice.kind === kind)?.mine;
      await api('/guest/gift-choice', 'guest', { kind, selected, detail });
      await reload();
      setEditing((previous) => ({ ...previous, [kind]: false }));
      setOpened((previous) => ({ ...previous, [kind]: false }));
      animate(kind);
      playCardSound(selected);
      toast.success(
        !selected
          ? isEn
            ? 'Selection released.'
            : 'انتخاب آزاد شد.'
          : wasMine
            ? isEn
              ? 'Selection updated.'
              : 'نوع پذیرایی ثبت شد.'
            : isEn
              ? 'Reserved for your family.'
              : 'به نام خانوادهٔ شما رزرو شد.',
      );
    } catch (err) {
      toast.error((err as Error).message);
      await reload().catch(() => undefined);
    } finally {
      setPending(null);
    }
  }
  return (
    <section id="gifts" className="winter-gifts winter-width">
      <div className="winter-section-heading">
        <div>
          <span className="winter-eyebrow">
            <Gift size={15} /> {isEn ? 'For the Yalda table' : 'برای سفرهٔ یلدا'}
          </span>
          <h2>{isEn ? 'Please, no gifts' : 'لطفاً کادو نیارید'}</h2>
          <p className="muted gift-intro-note">
            {isEn ? (
              <>
                Your presence means more than a thousand gifts — just bring your warmest smiles.
                <br />
                If you insist, one of these is wonderful and two is plenty 😄 We love you ❤️
              </>
            ) : (
              <>
                حضورتون از هزار هدیه بهتره، با خودتون کلی لبخند و شادی بیارید که لازم داریم.
                <br />
                اگه اصرار دارید، یکی از این‌ها عالیه و دوتا واقعاً کافیه 😄 دوستتون داریم ❤️
              </>
            )}
          </p>
        </div>
      </div>
      <div className="winter-gift-grid" ref={cardGrid}>
        {giftOptions.map((option, index) => {
          const state = choices.find((choice) => choice.kind === option.id);
          const mine = !!state?.mine;
          const detailKind = option.id as keyof GiftDetails;
          const detailOptions = giftDetailOptions[detailKind];
          const locked = mine && !editing[option.id];
          const currentDetail =
            mine && !editing[option.id] ? state?.detail : draftDetails[detailKind] || state?.detail;
          const title = translateGiftTitle(option.id, option.title, locale);
          const note = translateGiftNote(option.id, option.note, locale);
          const selectionLabel = isEn
            ? option.id === 'pomegranate'
              ? `1 dish of ${translateGiftDetail('pomegranate', state?.detail || giftDetailOptions.pomegranate[0], locale)}`
              : option.id === 'pastry'
                ? `1 box of ${translateGiftDetail('pastry', state?.detail || giftDetailOptions.pastry[0], locale)}`
                : option.id === 'gift-card'
                  ? 'Amazon Canada digital gift card ($25 CAD)'
                  : '1 Lion & Sun pin'
            : option.id === 'pomegranate'
              ? `یک ظرف ${state?.detail || giftDetailOptions.pomegranate[0]}`
              : option.id === 'pastry'
                ? `یک بسته ${state?.detail || giftDetailOptions.pastry[0]}`
                : option.id === 'gift-card'
                  ? 'کارت هدیهٔ دیجیتال آمازون (۲۵ دلار کانادا)'
                  : 'یک پین شیر و خورشید';
          const remaining = Math.max(0, option.capacity - (state?.reserved || 0));
          const full = !mine && remaining === 0;
          const limitReached = !mine && !full && selected >= 2;
          const disabled =
            pending !== null || data.event.status !== 'open' || full || limitReached;
          return (
            <motion.article
              key={option.id}
              className={`winter-gift-card gift-playing-card ${opened[option.id] ? 'is-flipped' : ''} gift-${option.id} ${mine ? 'gift-chosen' : ''} ${locked ? 'gift-confirmed' : ''} ${full ? 'gift-full' : ''} ${animated[option.id]?.active ? 'gift-animating' : ''}`}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') animate(option.id);
              }}
              onPointerDown={() => animate(option.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') animate(option.id);
                if (event.key === 'Escape' && opened[option.id] && pending === null) {
                  event.stopPropagation();
                  playCardSound();
                  setOpened((previous) => ({ ...previous, [option.id]: false }));
                }
              }}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{
                opacity: 1,
                y: 0,
                transition: { delay: index * 0.14, duration: 0.8 },
              }}
              viewport={{ once: true, amount: 0.15 }}
              whileHover={{ y: opened[option.id] ? 0 : -4 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            >
              <div className="gift-flip-stage">
                <div className="gift-flip-inner">
                  <div
                    className="gift-face gift-front"
                    data-active={!opened[option.id]}
                    aria-hidden={!!opened[option.id]}
                    inert={!!opened[option.id]}
                    onClick={(event) => handleFaceClick(event, option.id, true)}
                  >
                    {mine && (
                      <div className="gift-wrap" aria-hidden="true">
                        <span className="gift-wrap-vertical" />
                        <span className="gift-wrap-horizontal" />
                        <span className="gift-wrap-bow">
                          <i />
                          <b />
                        </span>
                      </div>
                    )}
                    <span className="gift-card-flourish" aria-hidden="true">
                      ✦
                    </span>
                    <motion.div
                      className="gift-object"
                      aria-hidden="true"
                      viewport={{ once: true, amount: 0.7 }}
                      onViewportEnter={() => {
                        if (window.matchMedia('(max-width: 760px)').matches) animate(option.id);
                      }}
                    >
                      <Fragment key={animated[option.id]?.cycle || 0}>
                        {option.id === 'pin' ? (
                          <Image
                            src={`${basePath}/images/lion-sun-pin.webp`}
                            alt=""
                            width={150}
                            height={150}
                            style={{ objectFit: 'contain', width: 'auto', height: '125px' }}
                            unoptimized
                          />
                        ) : option.id === 'pomegranate' ? (
                          <PomegranateBowl />
                        ) : option.id === 'gift-card' ? (
                          <div className="amazon-gift-scene">
                            <div className="little-gift-card amazon-gift-card" lang="en" dir="ltr">
                              <span className="amazon-wordmark">
                                amazon<span>.ca</span>
                              </span>
                              <svg className="amazon-smile" viewBox="0 0 100 24" fill="none">
                                <path
                                  d="M6 4C30 22 64 24 90 7M78 5L94 3L91 17"
                                  stroke="currentColor"
                                  strokeWidth="4"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                              <b className="gift-card-value">$25</b>
                              <small>eGift Card · CAD</small>
                            </div>
                            <span className="amazon-sparks">
                              {Array.from({ length: 8 }, (_, i) => (
                                <i
                                  key={i}
                                  style={
                                    {
                                      '--spark-angle': `${i * 45 + 20}deg`,
                                      animationDelay: `${(i % 3) * 0.09}s`,
                                    } as CSSProperties
                                  }
                                />
                              ))}
                            </span>
                          </div>
                        ) : (
                          <div className="pastry-object">
                            <span>✧</span>
                            <i />
                            <i />
                            <i />
                            <i />
                            <span className="pastry-crumbs">
                              {Array.from({ length: 7 }, (_, i) => (
                                <b
                                  key={i}
                                  style={
                                    {
                                      '--crumb-x': `${-38 + i * 13}px`,
                                      '--crumb-y': `${30 + (i % 3) * 10}px`,
                                      animationDelay: `${i * 0.06}s`,
                                    } as CSSProperties
                                  }
                                />
                              ))}
                            </span>
                          </div>
                        )}
                      </Fragment>
                    </motion.div>
                    <h3>{title}</h3>
                    {mine && (
                      <div className="gift-selection-summary" role="status">
                        <strong>{selectionLabel}</strong>
                        <span className="gift-thank-you">
                          {isEn ? 'The table is brighter with you ❤️' : 'سفره با شما قشنگ‌تره ❤️'}
                        </span>
                      </div>
                    )}
                    {full && (
                      <p className="gift-front-reserved" role="status">
                        {isEn
                          ? 'Kindly reserved by another guest ❤️'
                          : 'با مهر یکی از عزیزان رزرو شده ❤️'}
                      </p>
                    )}

                    {mine && (
                      <button
                        type="button"
                        className="gift-front-edit"
                        aria-label={isEn ? `Change ${title}` : `تغییر نظر دربارهٔ ${title}`}
                        disabled={pending !== null || data.event.status !== 'open'}
                        onClick={() => {
                          playCardSound();
                          setDraftDetails((previous) => ({
                            ...previous,
                            [detailKind]: state?.detail,
                          }));
                          setEditing((previous) => ({ ...previous, [option.id]: true }));
                          setOpened((previous) => ({ ...previous, [option.id]: true }));
                        }}
                      >
                        {isEn ? 'Change' : 'تغییر نظر'}
                      </button>
                    )}
                    <button
                      type="button"
                      className="gift-turn-trigger"
                      aria-label={isEn ? `Flip ${title} card` : `برگرداندن کارت ${title}`}
                      aria-expanded={!!opened[option.id]}
                      aria-controls={`gift-back-${option.id}`}
                      disabled={pending !== null}
                      onClick={() => flipCard(option.id, true)}
                    >
                      <span>
                        <RotateCcw size={15} /> {isEn ? 'Flip the card' : 'کارت رو برگردونید'}
                      </span>
                    </button>
                  </div>
                  <div
                    className="gift-face gift-back"
                    id={`gift-back-${option.id}`}
                    data-active={!!opened[option.id]}
                    aria-hidden={!opened[option.id]}
                    inert={!opened[option.id]}
                    onClick={(event) => handleFaceClick(event, option.id, false)}
                  >
                    <div className="gift-back-heading">
                      <h3>{title}</h3>
                    </div>
                    <p className="gift-back-note">{note}</p>
                    {mine && (
                      <span className="gift-availability is-mine">
                        {isEn ? 'This one is yours ❤️' : 'این یکی با شماست ❤️'}
                      </span>
                    )}
                    {full && (
                      <p className="gift-back-reserved" role="status">
                        {isEn
                          ? 'Kindly reserved by another guest and now full ❤️'
                          : 'این مورد با مهر یکی از عزیزان رزرو شده و ظرفیتش تکمیل است ❤️'}
                      </p>
                    )}
                    {locked && option.id !== 'gift-card' && (
                      <p className="gift-back-confirmed">
                        <Check size={18} />
                        {selectionLabel}
                      </p>
                    )}
                    {detailOptions && !locked && !full && (
                      <fieldset className="gift-detail-picker" disabled={disabled}>
                        <legend>
                          {option.id === 'pomegranate'
                            ? isEn
                              ? 'Pomegranate style'
                              : 'نوع دسر انار'
                            : isEn
                              ? 'Pastry suggestions'
                              : 'پیشنهادهای شیرینی'}
                        </legend>
                        <div>
                          {detailOptions.map((detail, detailIndex) => (
                            <Fragment key={detail}>
                              <label
                                className={`${currentDetail === detail ? 'detail-selected' : ''} ${option.id === 'pomegranate' && detailIndex === 0 ? 'detail-primary' : ''} ${option.id === 'pastry' && detailIndex < 4 ? 'detail-preferred' : ''}`}
                              >
                                <input
                                  type="radio"
                                  name={`gift-detail-${option.id}`}
                                  value={detail}
                                  checked={currentDetail === detail}
                                  onChange={() => {
                                    setDraftDetails((previous) => ({
                                      ...previous,
                                      [detailKind]: detail,
                                    }));
                                  }}
                                />
                                <span>{translateGiftDetail(option.id, detail, locale)}</span>
                                {option.id === 'pomegranate' && detailIndex === 0 && (
                                  <small>{isEn ? 'Top pick' : 'پیشنهاد اصلی'}</small>
                                )}
                              </label>
                              {((option.id === 'pomegranate' && detailIndex === 0) ||
                                (option.id === 'pastry' && detailIndex === 3)) && (
                                <hr className="gift-detail-divider" aria-hidden="true" />
                              )}
                            </Fragment>
                          ))}
                        </div>
                      </fieldset>
                    )}
                    {option.id === 'gift-card' && (
                      <div className="birthday-gift-details">
                        {!mine && (
                          <>
                            <span className="birthday-gift-label">
                              {isEn ? 'Group birthday gift' : 'هدیهٔ گروهی تولد'}
                            </span>
                            <p className="birthday-gift-purpose">
                              {isEn
                                ? 'Chipping in together for a PlayStation & GTA'
                                : 'همراهی در خرید گروهی پلی‌استیشن و بازی جی‌تی‌ای'}
                            </p>
                          </>
                        )}
                        {mine && (
                          <section
                            className="gift-send-guide"
                            aria-label={isEn ? 'How to send the gift card' : 'راهنمای ارسال کارت هدیه'}
                          >
                            <h4>{isEn ? 'How to send the gift card' : 'راهنمای ارسال کارت هدیه'}</h4>
                            <p>
                              {isEn
                                ? 'On Amazon Canada, choose a $25 CAD digital eGift card delivered by email. The balance goes into this Amazon account so I can get the gift for him 😄'
                                : 'در آمازون کانادا، کارت هدیهٔ دیجیتال با مبلغ ۲۵ دلار کانادا و ارسال ایمیلی را انتخاب کنید. اعتبار کارت‌ها در این حساب آمازون جمع می‌شود تا هدیه را براش بخرم 😄'}
                            </p>
                            <p>{isEn ? 'Recipient email:' : 'ایمیل دریافت هدیه:'}</p>
                            <button
                              className="gift-email-copy"
                              aria-label={isEn ? 'Copy recipient email' : 'کپی ایمیل دریافت هدیه'}
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(birthdayGift.email);
                                  setEmailCopied(true);
                                  setTimeout(() => setEmailCopied(false), 1800);
                                } catch {
                                  toast.error(
                                    isEn
                                      ? 'Please select and copy the email.'
                                      : 'ایمیل را انتخاب و کپی کنید.',
                                  );
                                }
                              }}
                            >
                              <span dir="ltr">{birthdayGift.email}</span>
                              {emailCopied ? <Check size={14} /> : <Copy size={14} />}
                            </button>
                            <a
                              className="gift-source gift-guide-shop"
                              href={birthdayGift.shopUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {isEn ? 'Buy on Amazon Canada' : 'خرید از آمازون کانادا'}{' '}
                              <ArrowUpLeft size={14} />
                            </a>
                          </section>
                        )}
                      </div>
                    )}
                    {!locked && !full && !limitReached && (
                      <Button
                        variant="outline"
                        disabled={disabled || (!!detailOptions && !currentDetail)}
                        onClick={() => void choose(option.id, true, currentDetail)}
                        aria-label={
                          mine
                            ? isEn
                              ? `Save changes for ${title}`
                              : `ثبت تغییرات ${title}`
                            : isEn
                              ? `Choose ${title}`
                              : `انتخاب ${title}`
                        }
                      >
                        <span>
                          {pending === option.id
                            ? isEn
                              ? 'Saving…'
                              : 'در حال ثبت…'
                            : mine
                              ? isEn
                                ? 'Save changes'
                                : 'ثبت تغییرات'
                              : isEn
                                ? 'Count us in'
                                : 'این یکی با ما'}
                        </span>
                        {mine ? <Check size={17} /> : <Plus size={17} />}
                      </Button>
                    )}
                    {limitReached && (
                      <p className="gift-back-reserved" role="status">
                        {isEn
                          ? 'You’ve already picked two — that’s plenty, thank you ❤️'
                          : 'دوتا هدیه انتخاب کردید، کافیه عزیزم ❤️'}
                      </p>
                    )}
                    {mine && editing[option.id] && (
                      <div className="gift-edit-actions">
                        <button
                          type="button"
                          className="gift-keep-choice"
                          disabled={pending !== null}
                          onClick={() => {
                            setEditing((previous) => ({ ...previous, [option.id]: false }));
                            setOpened((previous) => ({ ...previous, [option.id]: false }));
                          }}
                        >
                          {isEn ? 'Keep previous choice' : 'حفظ انتخاب قبلی'}
                        </button>
                        <button
                          className="gift-release"
                          aria-label={isEn ? `Cancel ${title}` : `لغو انتخاب ${title}`}
                          onClick={() => choose(option.id, false)}
                          disabled={pending !== null || data.event.status !== 'open'}
                        >
                          <X size={12} />
                          {isEn ? 'Cancel choice' : 'لغو انتخاب'}
                        </button>
                      </div>
                    )}
                    {option.id === 'pin' && (
                      <a
                        className="gift-source"
                        href="https://iranopasmigirim.com/fa/ribbon"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {isEn ? 'Buy Lion & Sun pin' : 'خرید پین شیر و خورشید'}{' '}
                        <ArrowUpLeft size={12} />
                      </a>
                    )}
                    <button
                      type="button"
                      className="gift-turn-back"
                      aria-label={isEn ? `Flip ${title} back` : `برگشت به روی کارت ${title}`}
                      disabled={pending !== null}
                      onClick={() => flipCard(option.id, false)}
                    >
                      <RotateCcw size={15} />
                      <span>{isEn ? 'Flip back' : 'کارت رو برگردونید'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
