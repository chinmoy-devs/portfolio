import 'server-only';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { HAS_DB, query } from './db';

const COOKIE = 'admin-session';
const DAYS = 14;
const TRIES_PER_PLACE = 5;
const TRIES_IN_ALL = 60;

const hash = (text: string) => createHash('sha256').update(text).digest();

/** The panel needs a database, and a password in the setting ADMIN_PASSWORD. It is never in the code: the code is public. */
export const isPanelReady = () => HAS_DB && !!process.env.ADMIN_PASSWORD;

export const isSignedIn = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !isPanelReady()) return false;
  const { rowCount } = await query('select 1 from sessions where token_hash = $1 and expires_at > now()', [hash(token).toString('hex')]);
  return !!rowCount;
});

/** Every page and every action of the panel starts with this. */
export async function requireAdmin() {
  if (!(await isSignedIn())) redirect('/admin/login');
}

/** Returns what went wrong, or nothing. */
export async function signIn(password: string) {
  if (!isPanelReady()) return 'The panel is not set up yet: DATABASE_URL and ADMIN_PASSWORD are missing.';
  const list = await headers();
  const ip = list.get('x-real-ip') ?? list.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown';

  // Counted before the password is looked at, so many guesses at once do not slip through
  await query('insert into login_attempts (ip) values ($1)', [ip]);
  const { rows } = await query<{ here: number; all: number }>(
    `select count(*) filter (where ip = $1)::int as here, count(*)::int as all from login_attempts where at > now() - interval '15 minutes'`,
    [ip]
  );
  if (rows[0].here > TRIES_PER_PLACE || rows[0].all > TRIES_IN_ALL) return 'Too many tries. Wait 15 minutes, then try again.';
  if (!timingSafeEqual(hash(password), hash(process.env.ADMIN_PASSWORD!))) return 'That password is not right.';

  const token = randomBytes(32).toString('base64url');
  await query("delete from login_attempts where ip = $1 or at < now() - interval '1 day'", [ip]);
  await query('delete from sessions where expires_at < now()');
  await query('insert into sessions values ($1, now() + make_interval(days => $2))', [hash(token).toString('hex'), DAYS]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: DAYS * 86400,
  });
}

export async function signOut() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await query('delete from sessions where token_hash = $1', [hash(token).toString('hex')]);
  store.delete(COOKIE);
}
