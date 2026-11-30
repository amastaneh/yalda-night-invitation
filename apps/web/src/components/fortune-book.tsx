'use client';
import { useEffect, useRef, useState } from 'react';
import { playCardSound } from '@/lib/party-sound';

export function FortuneBook({
  opening,
  interactive = false,
}: {
  opening: boolean;
  interactive?: boolean;
}) {
  const [peeking, setPeeking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bookRef = useRef<HTMLButtonElement | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  useEffect(() => {
    if (!interactive || opening || !bookRef.current) return;
    const node = bookRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          peek();
          observer.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [interactive]);
  function peek() {
    if (timer.current) return;
    setPeeking(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setPeeking(false);
    }, 2600);
  }
  const art = (
    <>
      <div className="fortune-book-frame">
        <div className="fortune-book-paper paper-back" />
        <div className="fortune-book-paper paper-leaf leaf-three">
          <span>به نام عشق</span>
        </div>
        <div className="fortune-book-paper paper-leaf leaf-two">
          <span>✧</span>
        </div>
        <div className="fortune-book-paper paper-turn">
          <span>✧</span>
        </div>
        <div className="fortune-book-cover">
          <div className="fortune-cover-face cover-outside">
            <span>✺</span>
            <strong>
              دیوان
              <br />
              حافظ
            </strong>
            <span>✧</span>
          </div>
          <div className="fortune-cover-face cover-inside">
            <span>✺</span>
          </div>
        </div>
      </div>
      <span className="book-spark spark-one">✦</span>
      <span className="book-spark spark-two">✧</span>
    </>
  );
  const className = `fortune-book ${opening || peeking ? 'book-peeking' : ''} ${opening ? 'book-seeking' : ''}`;
  return interactive ? (
    <button
      ref={bookRef}
      type="button"
      className={`${className} fortune-book-toy`}
      aria-label="ورق زدن دیوان حافظ"
      disabled={opening}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') peek();
      }}
      onFocus={peek}
      onClick={() => {
        peek();
        playCardSound();
      }}
    >
      {art}
    </button>
  ) : (
    <div className={className} aria-hidden="true">
      {art}
    </div>
  );
}
