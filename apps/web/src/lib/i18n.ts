export type Locale = 'fa' | 'en';

export const giftCopyEn: Record<
  string,
  { title: string; note: string; details?: Record<string, string> }
> = {
  pomegranate: {
    title: 'Pomegranate Dessert',
    note: 'One dish for the table; arils (seeded pomegranate) are our favorite.',
    details: {
      'انار دانه‌شده': 'Pomegranate arils',
      'انار قاچ‌شده': 'Sliced pomegranate',
      'ژله انار': 'Pomegranate jelly',
      'چیزکیک انار': 'Pomegranate cheesecake',
      'دسر اناری دیگر': 'Other pomegranate dessert',
    },
  },
  pastry: {
    title: 'Pastries',
    note: 'A small box is plenty; ordered by our favorites.',
    details: {
      'شیرینی زبان نرم': 'Soft Zaban pastry',
      'نون خامه‌ای ریز': 'Mini cream puffs',
      'شیرینی دانمارکی ریز': 'Mini Danish pastries',
      'باسلوق گردویی': 'Walnut Baslogh',
      'شیرینی نخودچی': 'Chickpea cookies',
      'سایر شیرینی‌ها': 'Other pastries',
    },
  },
  'gift-card': {
    title: 'Gift Card',
    note: 'Amazon Canada · $25 digital card',
  },
  pin: {
    title: 'Lion & Sun Pin',
    note: 'Just one is enough.',
  },
};

export function translateGiftTitle(id: string, fallback: string, locale: Locale) {
  return locale === 'en' ? giftCopyEn[id]?.title || fallback : fallback;
}

export function translateGiftNote(id: string, fallback: string, locale: Locale) {
  return locale === 'en' ? giftCopyEn[id]?.note || fallback : fallback;
}

export function translateGiftDetail(id: string, detail: string, locale: Locale) {
  if (locale !== 'en') return detail;
  return giftCopyEn[id]?.details?.[detail] || detail;
}

export function formatCount(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'en' ? 'en-CA' : 'fa-IR', {
    useGrouping: false,
  }).format(value);
}

export function formatEventDate(iso: string, locale: Locale) {
  const date = new Date(iso);
  if (locale === 'en') {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Toronto',
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  }
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    timeZone: 'America/Toronto',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatEventTime(startsAt: string, endsAt: string | undefined, locale: Locale) {
  const fmt = new Intl.DateTimeFormat(locale === 'en' ? 'en-CA' : 'fa-IR', {
    timeZone: 'America/Toronto',
    hour: 'numeric',
    minute: '2-digit',
    hour12: locale === 'en',
  });
  const start = fmt.format(new Date(startsAt));
  if (!endsAt) return start;
  const end = fmt.format(new Date(endsAt));
  return locale === 'en' ? `${start} – ${end}` : `${start} تا ${end}`;
}
