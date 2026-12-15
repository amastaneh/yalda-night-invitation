'use client';

import { useState, type CSSProperties } from 'react';
import Image from 'next/image';
import * as motion from 'motion/react-m';
import { Sparkles } from 'lucide-react';
import { basePath } from '@/lib/api';
import type { Locale } from '@/lib/i18n';

const fabrics = [
  { name: 'سبز زمردی', english: 'Emerald Green', file: 'emerald-green-satin', color: '#065640' }, 
  { name: 'قرمز اناری', english: 'Pomegranate Red', file: 'pomegranate-red-brocade', color: '#8c1025', }, 
  { name: 'طلایی', english: 'Gold', file: 'gold-satin', color: '#b88730' }, 
  { name: 'شامپاینی', english: 'Champagne', file: 'champagne-brocade', color: '#d8c2a1' }, 
];

export function EveningPalette({ locale = 'fa' }: { locale?: Locale }) {
  const isEn = locale === 'en';
  const [active, setActive] = useState<number | null>(null);
  return (
    <motion.section
      id="evening-palette"
      className="evening-palette winter-width"
      aria-labelledby="evening-palette-title"
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8 }}
    >
      <div className="evening-palette-copy">
        <span className="winter-eyebrow">
          <Sparkles size={15} aria-hidden="true" />{' '}
          {isEn ? 'Evening palette' : 'رنگ و حال‌وهوای شب'}
        </span>
        <h2 id="evening-palette-title">
          {isEn ? 'A touch of Yalda, with you.' : 'رنگی از یلدا، همراه شما.'}
        </h2>
        <p>
          {isEn
            ? 'If you like, let these tones inspire what you wear for the evening.'
            : 'اگر دوست داشتید، در انتخاب لباس از این رنگ‌ها الهام بگیرید.'}
        </p>
        <span className="evening-palette-note">
          {isEn
            ? 'Just a gentle suggestion for the mood — whatever feels comfortable is lovely.'
            : 'فقط یک پیشنهاد برای حال‌وهوای این شب؛ هر طور راحتید، زیباست.'}
        </span>
      </div>
      <ul
        className={`evening-palette-fabrics ${active !== null ? 'has-active' : ''}`}
        aria-label={isEn ? 'Suggested evening colors' : 'رنگ‌های پیشنهادی مهمانی'}
      >
        {fabrics.map((fabric, index) => (
          <motion.li
            key={fabric.file}
            className={`evening-palette-fabric ${active === index ? 'is-active' : ''}`}
            style={
              {
                '--fabric-color': fabric.color,
                '--fabric-delay': `${index * -2}s`,
                '--shimmer-delay': `${index * 2.1}s`,
              } as CSSProperties
            }
            onClick={() => setActive((current) => (current === index ? null : index))}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.75, delay: index * 0.12 }}
          >
            <div className="evening-palette-swatch">
              <Image
                src={`${basePath}/images/fabrics/${fabric.file}.webp`}
                alt=""
                fill
                sizes="(max-width: 640px) 23vw, (max-width: 960px) 20vw, 150px"
              />
            </div>
            <h3>{isEn ? fabric.english : fabric.name}</h3>
            {!isEn && (
              <span lang="en" dir="ltr">
                {fabric.english}
              </span>
            )}
            {isEn && (
              <span lang="fa" dir="rtl">
                {fabric.name}
              </span>
            )}
            <i aria-hidden="true" />
          </motion.li>
        ))}
      </ul>
    </motion.section>
  );
}
