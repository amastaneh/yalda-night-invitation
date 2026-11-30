'use client';

import { useEffect, useRef, useState } from 'react';
import { Shuffle, Volume2, VolumeX } from 'lucide-react';
import { basePath } from '@/lib/api';
import { mutePartyEffects } from '@/lib/party-sound';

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

export function PartyMusic() {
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
    <aside className={`party-music ${playing ? 'is-playing' : ''}`} aria-label="موسیقی مهمانی">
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
        aria-label={playing ? 'قطع موسیقی' : 'پخش موسیقی'}
        title={playing ? 'قطع موسیقی' : 'پخش موسیقی'}
      >
        {playing ? <Volume2 size={18} /> : <VolumeX size={18} />}
      </button>
      <span className="sr-only" aria-live="polite">
        {tracks[track].title}، {tracks[track].artist}
        {failed ? '؛ برای تلاش دوباره، پخش را بزنید' : ''}
      </span>
      <button type="button" onClick={switchTrack} aria-label="تعویض آهنگ" title="اون یکی آهنگ 🎶">
        <Shuffle size={17} />
      </button>
    </aside>
  );
}
