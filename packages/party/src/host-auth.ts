import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { PartyError } from './state';
const cookieName = 'yalda-host';
const failures = new Map<string, { count: number; until: number }>();
function secret() {
  const value = process.env.HOST_ADMIN_PASSWORD;
  if (!value || value.length < 12) throw new PartyError(503, 'رمز مدیریت در سرور تنظیم نشده است.');
  return value;
}
function equal(a: string, b: string) {
  return timingSafeEqual(
    createHash('sha256').update(a).digest(),
    createHash('sha256').update(b).digest(),
  );
}
function signature(value: string) {
  return createHmac('sha256', secret()).update(value).digest('base64url');
}
export function loginHost(request: Request, password: unknown) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 'local';
  const attempt = failures.get(ip);
  if (attempt && attempt.until > Date.now() && attempt.count >= 8)
    throw new PartyError(429, 'چند دقیقه بعد دوباره تلاش کنید.');
  if (typeof password !== 'string' || !equal(password, secret())) {
    failures.set(ip, {
      count: attempt && attempt.until > Date.now() ? attempt.count + 1 : 1,
      until: Date.now() + 300000,
    });
    if (failures.size > 1000) failures.clear();
    throw new PartyError(401, 'رمز مدیریت درست نیست.');
  }
  failures.delete(ip);
  const expires = String(Date.now() + 8 * 3600000);
  return `${cookieName}=${expires}.${signature(expires)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
}
export function requireHost(request: Request) {
  const token = request.headers
    .get('cookie')
    ?.split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(`${cookieName}=`))
    ?.slice(cookieName.length + 1);
  const [expires, sig] = token?.split('.') || [];
  if (
    !expires ||
    !sig ||
    !/^\d+$/.test(expires) ||
    Number(expires) < Date.now() ||
    !equal(sig, signature(expires))
  )
    throw new PartyError(401, 'برای مدیریت وارد شوید.');
}
export const logoutHostCookie = `${cookieName}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`;
