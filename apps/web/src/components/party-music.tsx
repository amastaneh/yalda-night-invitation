'use client';

import { useEffect, useRef, useState } from 'react';
import { Shuffle, Volume2, VolumeX } from 'lucide-react';
import { basePath } from '@/lib/api';
import { mutePartyEffects } from '@/lib/party-sound';
import type { Locale } from '@/lib/i18n';

const tracks = [
  { title: 'خونهٔ ما', artist: 'مرجان فرساد', file: 'khooneye-ma.mp3' },
  { title: 'خواب پاییزی', artist: 'فریبرز لاچینی', file: 'autumn-slumber.mp3' },
  { title: 'خانوم یلدا', artist: 'بابک افرا', file: 'babak-afra-yalda.mp3' },
  { title: 'شب طولانی', artist: 'علی مولایی', file: 'ali-molaei-shabe-toolani.mp3' },
  { title: 'فال خوش', artist: 'امیر عظیمی', file: 'amir-azimi-faale-khosh.mp3' },
  { title: 'شب یلدا', artist: 'کلمست', file: 'kalmast-shabe-yalda.mp3' },
];

function shuffledTracks(previous?: number) {
  const order = tracks.map((_, index) => index);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (previous !== undefined && order[0] === previous) [order[0], order[1]] = [order[1], order[0]];
  return order;
}

export function PartyMusic({ locale = 'fa' }: { locale?: Locale }) {
  const isEn = locale === 'en';
  const audio = useRef<HTMLAudioElement>(null);
  const wantsMusic = useRef(true);
  const currentTrack = useRef(0);
  const upcoming = useRef<number[]>([]);
  const [track, setTrack] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    upcoming.current = shuffledTracks();
    const first = upcoming.current.shift()!;
    currentTrack.current = first;
    player.src = `${basePath}/audio/${tracks[first].file}`;
    player.volume = 0.2;
    const start = () => {
      if (wantsMusic.current && player.paused) void player.play().catch(() => {});
    };
    const startOnInteraction = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('.party-music')) return;
      start();
    };
    start();
    window.addEventListener('pointerdown', startOnInteraction);
    window.addEventListener('keydown', startOnInteraction);
    return () => {
      window.removeEventListener('pointerdown', startOnInteraction);
      window.removeEventListener('keydown', startOnInteraction);
      player.pause();
    };
  }, []);

  function toggle() {
    const player = audio.current;
    if (!player) return;
    if (!player.paused) {
      wantsMusic.current = false;
      mutePartyEffects(true);
      player.pause();
    } else {
      wantsMusic.current = true;
      mutePartyEffects(false);
      if (failed) player.load();
      setFailed(false);
      void player.play().catch(() => {});
    }
  }

  function switchTrack() {
    const player = audio.current;
    if (!player) return;
    if (!upcoming.current.length) upcoming.current = shuffledTracks(currentTrack.current);
    const next = upcoming.current.shift()!;
    currentTrack.current = next;
    setTrack(next);
    setFailed(false);
    player.src = `${basePath}/audio/${tracks[next].file}`;
    if (wantsMusic.current) void player.play().catch(() => {});
  }

  return (
    <aside
      className={`party-music ${playing ? 'is-playing' : ''}`}
      aria-label={isEn ? 'Party music' : 'موسیقی مهمانی'}
    >
      <audio
        ref={audio}
        preload="none"
        onLoadStart={() => setTrack(currentTrack.current)}
        onEnded={switchTrack}
        onPlay={() => {
          setPlaying(true);
          setFailed(false);
        }}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={
          playing ? (isEn ? 'Pause music' : 'قطع موسیقی') : isEn ? 'Play music' : 'پخش موسیقی'
        }
        title={playing ? (isEn ? 'Pause music' : 'قطع موسیقی') : isEn ? 'Play music' : 'پخش موسیقی'}
      >
        {playing ? <Volume2 size={18} /> : <VolumeX size={18} />}
      </button>
      <span className="sr-only" aria-live="polite">
        {tracks[track].title}، {tracks[track].artist}
        {failed
          ? isEn
            ? '; tap play to try again'
            : '؛ برای تلاش دوباره، پخش را بزنید'
          : ''}
      </span>
      <button
        type="button"
        onClick={switchTrack}
        aria-label={isEn ? 'Next track' : 'تعویض آهنگ'}
        title={isEn ? 'Another song 🎶' : 'اون یکی آهنگ 🎶'}
      >
        <Shuffle size={17} />
      </button>
      <span className="party-music-trail" aria-hidden="true">
        <svg className="party-music-wave" viewBox="0 0 480 64" fill="none" preserveAspectRatio="none">
          <defs>
            <linearGradient id="yalda-melody-a" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#fae0a8" stopOpacity="0.9" />
              <stop offset="35%" stopColor="#e8c37c" stopOpacity="0.58" />
              <stop offset="72%" stopColor="#d8b26a" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#d8b26a" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="yalda-melody-b" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#fff4d8" stopOpacity="0.6" />
              <stop offset="45%" stopColor="#e5c17d" stopOpacity="0.34" />
              <stop offset="80%" stopColor="#d8b673" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#d8b673" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            className="party-music-ribbon ribbon-a"
            d="M 0 32 C 42 14, 88 50, 144 31 C 200 12, 252 48, 312 30 C 368 14, 422 42, 480 32"
            stroke="url(#yalda-melody-a)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            className="party-music-ribbon ribbon-b"
            d="M 0 35 C 52 50, 104 16, 162 34 C 220 52, 276 18, 336 35 C 390 48, 436 24, 480 33"
            stroke="url(#yalda-melody-b)"
            strokeWidth="1.05"
            strokeLinecap="round"
          />
        </svg>
        <i className="party-music-mote mote-1">♪</i>
        <i className="party-music-mote mote-2">✧</i>
        <i className="party-music-mote mote-3">♫</i>
        <i className="party-music-mote mote-4">✧</i>
      </span>
    </aside>
  );
}
