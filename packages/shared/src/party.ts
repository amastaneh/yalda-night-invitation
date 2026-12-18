import event from '../../../config/event.json' with { type: 'json' };
import hafezFortunes from '../../../config/hafez-fortunes.json' with { type: 'json' };

// Fixed presentation and party choices live in code, not in editable guest data.
export const giftOptions = [
  {
    id: 'pomegranate',
    title: 'دسر انار',
    note: 'یک ظرف برای پذیرایی؛ پیشنهاد ما انار دانه‌شده است.',
    capacity: 6,
    emoji: '🍎',
  },
  {
    id: 'pastry',
    title: 'شیرینی',
    note: 'یک بسته کوچیک کافیه؛ به ترتیب علاقه مرتب شده.',
    capacity: 6,
    emoji: '🍰',
  },
  {
    id: 'gift-card',
    title: 'کارت هدیه',
    note: 'آمازون کانادا · کارت دیجیتال ۲۵ دلاری',
    capacity: 20,
    emoji: '🎁',
  },
  {
    id: 'pin',
    title: 'پین شیر و خورشید',
    note: 'یکی کافیه.',
    capacity: 1,
    emoji: '🎗️',
  },
] as const;
export type GiftKind = (typeof giftOptions)[number]['id'];
export const birthdayGift = {
  amount: 25,
  email: 'faye.satari@gmail.com',
  shopUrl: 'https://www.amazon.ca/dp/B0F2N3HK6N?th=1&gpo=25',
  digitalUrl: 'https://www.amazon.ca/dp/B0F2N3HK6N?th=1&gpo=25',
};
export const giftDetailOptions = {
  pomegranate: [
    'انار دانه‌شده',
    'انار قاچ‌شده',
    'ژله انار',
    'چیزکیک انار',
    'دسر اناری دیگر'
  ],
  pastry: [
    'شیرینی زبان نرم',
    'نون خامه‌ای ریز',
    'شیرینی دانمارکی ریز',
    'باسلوق گردویی',
    'شیرینی نخودچی',
    'سایر شیرینی‌ها',
  ],
} as const;
export type GiftDetails = Partial<Record<keyof typeof giftDetailOptions, string>>;
export type GiftChoice = { kind: GiftKind; reserved: number; mine: boolean; detail?: string };
export const fortunes: readonly { poem: string; ghazal: number }[] = hafezFortunes.fortunes.map(
  (entry) => ({
    poem: entry.poem.join('\n'),
    ghazal: entry.ghazal,
  }),
);
export type GhazalEntry = {
  ghazal: number;
  poem: string[];
  poem4: string[];
  interpretation: string;
  interpretationEN: string;
  score: number;
};
export function findGhazal(ghazalNumber: number): GhazalEntry | null {
  const found = hafezFortunes.fortunes.find((entry) => entry.ghazal === ghazalNumber);
  if (!found) return null;
  return {
    ghazal: found.ghazal,
    poem: found.poem,
    poem4: found.poem4,
    interpretation: found.interpretation,
    interpretationEN: found.interpretationEN,
    score: found.score,
  };
}
export type DailyFortune = {
  day: string;
  index: number;
  poem?: string;
  ghazal?: number;
};
export function fortuneByIndex(day: string, index: number): DailyFortune {
  const entry = fortunes[index];
  return { day, index, poem: entry.poem, ghazal: entry.ghazal };
}
export function resolveFortune(
  day: string,
  candidate: { ghazal?: unknown; index?: unknown },
  pickIndex: () => number,
): { fortune: DailyFortune; updated: boolean } {
  if (typeof candidate.ghazal === 'number' && Number.isInteger(candidate.ghazal)) {
    const matched = fortunes.findIndex((entry) => entry.ghazal === candidate.ghazal);
    if (matched !== -1) {
      return {
        fortune: fortuneByIndex(day, matched),
        updated: matched !== candidate.index,
      };
    }
    return { fortune: fortuneByIndex(day, pickIndex()), updated: true };
  }
  if (
    typeof candidate.index === 'number' &&
    Number.isInteger(candidate.index) &&
    candidate.index >= 0 &&
    candidate.index < fortunes.length
  ) {
    return { fortune: fortuneByIndex(day, candidate.index), updated: false };
  }
  return { fortune: fortuneByIndex(day, pickIndex()), updated: true };
}
export const partyHosts = event.host;
export function householdTitle(name: string, memberCount: number) {
  const clean = name.trim().replace(/^خانواده[ٔ‌ی‌]*\s+/u, '');
  return memberCount > 1 ? `خانوادهٔ نازنین ${clean}` : clean;
}
export function torontoDay(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}
