'use client';
import { useEffect, useState } from 'react';
import * as motion from 'motion/react-m';
import { ArrowRight, ArrowUpLeft, BookOpen, Sparkles } from 'lucide-react';
import { FortuneBook } from './fortune-book';
import { PartyMusic } from './party-music';
import {
  WinterAtmosphere,
  WinterFooter,
  WinterHeader,
  WinterLoading,
} from './winter-chrome';
import { basePath } from '@/lib/api';
import type { Locale } from '@/lib/i18n';
import { number } from '../../../../packages/shared/src/format';
import type { GhazalEntry } from '../../../../packages/shared/src/party';

export function GhazalView({
  entry,
  fromSlug,
  locale = 'fa',
}: {
  entry: GhazalEntry;
  fromSlug?: string;
  locale?: Locale;
}) {
  const isEn = locale === 'en';
  const [ready, setReady] = useState(false);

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

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      const frame = requestAnimationFrame(() => setReady(true));
      return () => cancelAnimationFrame(frame);
    }
    const timer = window.setTimeout(() => setReady(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  const backHref = fromSlug
    ? `${basePath}/invite/${fromSlug}/${isEn ? 'en/' : ''}`
    : `${basePath}/`;
  const langSwitchHref = `${basePath}/ghazal/${entry.ghazal}/${
    fromSlug
      ? `?from=${fromSlug}${isEn ? '' : '&lang=en'}`
      : isEn
        ? ''
        : '?lang=en'
  }`;

  const fullLines = entry.poem4.length ? entry.poem4 : entry.poem;
  const couplets: [string, string][] = [];
  for (let i = 0; i < fullLines.length; i += 2) {
    couplets.push([fullLines[i] || '', fullLines[i + 1] || '']);
  }

  return (
    <main
      className={`invitation light winter-page ghazal-page ${isEn ? 'is-en' : ''}`}
      dir={isEn ? 'ltr' : 'rtl'}
      lang={locale}
    >
      {ready && <PartyMusic locale={locale} />}
      {!ready && (
        <WinterLoading
          title={isEn ? 'Opening the Divan of Hafez…' : 'در حال گشودن دیوان حافظ…'}
          subtitle={isEn ? 'Just a quiet moment with us.' : 'چند لحظه با شعر همراه باشید.'}
        />
      )}
      <WinterAtmosphere />
      <a href="#main-content" className="skip-link">
        {isEn ? 'Skip to main content' : 'رفتن به محتوای اصلی'}
      </a>
      <WinterHeader
        locale={locale}
        ready={ready}
        homeHref={backHref}
        langSwitchHref={langSwitchHref}
      >
        <a href={backHref} className="ghazal-nav-back">
          <ArrowRight size={15} className="ghazal-back-arrow" aria-hidden="true" />
          <span>{isEn ? 'Back to gathering' : 'برگشت به دورهمی'}</span>
        </a>
      </WinterHeader>

      <section className="ghazal-sanctuary winter-width" id="main-content">
        <motion.article
          className="ghazal-sheet"
          initial={{ opacity: 0, y: 20 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.75, ease: 'easeOut' }}
        >
          {/* Act 1: Ceremonial Crest & Large Hero 2-Line Poem */}
          <header className="ghazal-hero-block">
            <div className="fortune-lounge-art ghazal-book-art">
              <span className="fortune-lounge-orbit" aria-hidden="true" />
              <span className="fortune-lounge-star star-a" aria-hidden="true">
                ✦
              </span>
              <span className="fortune-lounge-star star-b" aria-hidden="true">
                ✧
              </span>
              <FortuneBook opening={!ready} interactive />
            </div>
            <p className="ghazal-eyebrow">
              {isEn
                ? `Divan of Hafez · Ghazal ${entry.ghazal}`
                : `فال حافظ · غزل ${number(entry.ghazal)}`}
            </p>
            <blockquote className="ghazal-hero-poem" dir="rtl" lang="fa">
              {entry.poem.map((line, index) => (
                <motion.span
                  key={line}
                  className="ghazal-hero-line"
                  initial={{ opacity: 0, y: 12 }}
                  animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                  transition={{ duration: 0.65, delay: 0.14 + index * 0.14, ease: 'easeOut' }}
                >
                  {line}
                </motion.span>
              ))}
            </blockquote>
          </header>

          {/* Act 2: Persian & English Interpretation Spotlight right beneath the 2 hero lines */}
          <motion.section
            className="ghazal-taabir-spotlight"
            aria-label={isEn ? 'Fortune interpretation' : 'تعبیر فال'}
            initial={{ opacity: 0, y: 14 }}
            animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            transition={{ duration: 0.65, delay: 0.36, ease: 'easeOut' }}
          >
            <div className="ghazal-taabir-fa" dir="rtl" lang="fa">
              <span className="ghazal-meaning-label">
                <Sparkles size={14} aria-hidden="true" />
                تعبیر فال شما
              </span>
              <p>{entry.interpretation}</p>
            </div>
            <div className="ghazal-taabir-en" dir="ltr" lang="en">
              <span className="ghazal-meaning-label ghazal-meaning-label-en">
                English Interpretation
              </span>
              <p>{entry.interpretationEN}</p>
            </div>
          </motion.section>

          {/* Act 3: Full Ghazal (poem4) — Smaller, Delicate Classical Manuscript */}
          <motion.section
            className="ghazal-full-section"
            aria-label={isEn ? 'Full ghazal verses' : 'متن کامل غزل'}
            initial={{ opacity: 0, y: 14 }}
            animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            transition={{ duration: 0.65, delay: 0.5, ease: 'easeOut' }}
          >
            <div className="ghazal-divider">
              <span aria-hidden="true" />
              <h2 className="ghazal-section-heading">
                <BookOpen size={14} aria-hidden="true" />
                {isEn
                  ? `Ghazal ${entry.ghazal} · Selected Verses`
                  : `ابیات غزل ${number(entry.ghazal)}`}
              </h2>
              <span aria-hidden="true" />
            </div>

            <div className="ghazal-full-manuscript" dir="rtl" lang="fa">
              {couplets.map(([first, second], idx) => (
                <div className="ghazal-couplet" key={idx}>
                  <p className="ghazal-hemistich">{first}</p>
                  <span className="ghazal-couplet-mark" aria-hidden="true">
                    ✦
                  </span>
                  <p className="ghazal-hemistich">{second}</p>
                </div>
              ))}
            </div>
          </motion.section>

          {/* Act 4: Clear Actions */}
          <footer className="ghazal-actions">
            <a className="ghazal-return-btn" href={backHref}>
              <ArrowRight size={16} className="ghazal-back-arrow" aria-hidden="true" />
              <span>{isEn ? 'Back to the gathering' : 'برگشت به دورهمی'}</span>
            </a>
            <a
              className="ghazal-ganjoor-link"
              href={`https://ganjoor.net/hafez/ghazal/sh${entry.ghazal}`}
              target="_blank"
              rel="noreferrer"
            >
              <span>
                {isEn
                  ? `Ghazal ${entry.ghazal} · Read on Ganjoor`
                  : `غزل ${number(entry.ghazal)} · خواندن در گنجور`}
              </span>
              <ArrowUpLeft size={15} aria-hidden="true" />
            </a>
          </footer>
        </motion.article>
      </section>

      <WinterFooter locale={locale} />
    </main>
  );
}
