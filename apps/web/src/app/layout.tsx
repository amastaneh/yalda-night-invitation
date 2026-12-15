import type { Metadata, Viewport } from 'next';
import { Vazirmatn, Lalezar, Lateef, Geist } from 'next/font/google';
import { Providers } from '@/components/providers';
import './globals.css';
import './winter.css';
const vazir = Vazirmatn({
  subsets: ['arabic', 'latin'],
  variable: '--font-vazir',
  display: 'swap',
});
const lalezar = Lalezar({
  weight: '400',
  subsets: ['arabic', 'latin'],
  variable: '--font-lalezar',
  display: 'swap',
});
const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' });
const lateef = Lateef({
  weight: '400',
  subsets: ['arabic'],
  variable: '--font-lateef',
  display: 'swap',
  preload: false,
});
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};
export const metadata: Metadata = {
  metadataBase: new URL('https://yalda-night-invitation.vercel.app'),
  title: 'یلدا | بلندترین شب، کنار هم',
  description: 'دعوتی برای باهم بودن در بلندترین شب سال',
  openGraph: {
    title: 'یلدا | بلندترین شب، کنار هم',
    description: 'دعوتی برای باهم بودن در بلندترین شب سال',
    type: 'website',
    locale: 'fa_IR',
    images: [
      {
        url: '/images/yalda-dusk.webp',
        alt: 'یلدا | بلندترین شب، کنار هم',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'یلدا | بلندترین شب، کنار هم',
    description: 'دعوتی برای باهم بودن در بلندترین شب سال',
    images: ['/images/yalda-dusk.webp'],
  },
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body
        className={`${vazir.variable} ${lalezar.variable} ${geist.variable} ${lateef.variable}`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
