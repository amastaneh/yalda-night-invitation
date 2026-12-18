'use client';
import type { ReactNode } from 'react';
import * as motion from 'motion/react-m';
import { basePath } from '@/lib/api';
import type { Locale } from '@/lib/i18n';

export function WinterLoading({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="invitation-loading" role="status" aria-live="polite">
      <span className="loading-seal" aria-hidden="true">
        ✺
      </span>
      <span className="loading-orbit" aria-hidden="true" />
      <strong>{title}</strong>
      <small>{subtitle}</small>
    </div>
  );
}

export function WinterAtmosphere() {
  return (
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
  );
}

export function WinterHeader({
  locale = 'fa',
  ready = true,
  homeHref,
  langSwitchHref,
  children,
}: {
  locale?: Locale;
  ready?: boolean;
  homeHref?: string;
  langSwitchHref?: string | null;
  children?: ReactNode;
}) {
  const isEn = locale === 'en';
  return (
    <motion.header
      className="winter-header winter-width"
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: ready ? 1 : 0, y: ready ? 0 : -12 }}
      transition={{ duration: 0.8, delay: 0.12 }}
    >
      <a className="wordmark" href={homeHref || `${basePath}/`}>
        <span className="winter-seal" aria-hidden="true">
          ✺
        </span>{' '}
        {isEn ? 'Yalda Night' : 'دورهمی یلدا'}
        <span className="winter-year">{isEn ? '2585' : '۲۵۸۵'}</span>
        <span className="winter-latin" lang="en">
          A WINTER GATHERING
        </span>
      </a>
      <nav aria-label={isEn ? 'Main navigation' : 'فهرست اصلی'}>{children}</nav>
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
  );
}

const BOOK_STARS = [
  { glyph: '✦', top: '14%', right: '14%', size: 22, delay: '0s', duration: '2.4s' },
  { glyph: '✧', bottom: '14%', left: '14%', size: 28, delay: '-1.1s', duration: '2.8s' },
  { glyph: '✦', top: '6%', left: '22%', size: 15, delay: '-0.5s', duration: '2.1s' },
  { glyph: '✧', bottom: '8%', right: '20%', size: 18, delay: '-1.7s', duration: '2.6s' },
  { glyph: '✺', top: '44%', right: '6%', size: 16, delay: '-0.9s', duration: '3.1s' },
  { glyph: '✦', top: '38%', left: '7%', size: 17, delay: '-2.1s', duration: '2.5s' },
  { glyph: '⋆', top: '24%', left: '15%', size: 20, delay: '-1.4s', duration: '2.2s' },
  { glyph: '⋆', bottom: '28%', right: '11%', size: 22, delay: '-0.3s', duration: '2.9s' },
  { glyph: '✧', top: '4%', right: '32%', size: 13, delay: '-1.9s', duration: '2.3s' },
  { glyph: '✦', bottom: '4%', left: '34%', size: 14, delay: '-0.7s', duration: '2.7s' },
] as const;

export function FortuneBookStars() {
  return (
    <>
      {BOOK_STARS.map((star, idx) => (
        <span
          key={idx}
          className="fortune-lounge-star"
          aria-hidden="true"
          style={{
            top: 'top' in star ? star.top : undefined,
            bottom: 'bottom' in star ? star.bottom : undefined,
            left: 'left' in star ? star.left : undefined,
            right: 'right' in star ? star.right : undefined,
            fontSize: `${star.size}px`,
            animationDelay: star.delay,
            animationDuration: star.duration,
          }}
        >
          {star.glyph}
        </span>
      ))}
    </>
  );
}

export function WinterFooter({ locale = 'fa' }: { locale?: Locale }) {
  const isEn = locale === 'en';
  return (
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
      <a className="footer-host" href={`${basePath}/print/`}>
        {isEn ? 'Print fortunes' : 'چاپ فال‌ها'}
      </a>
      <a className="footer-host" href={`${basePath}/admin/`}>
        {isEn ? 'Host sign in' : 'ورود میزبان'}
      </a>
    </footer>
  );
}
