import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { ensureDb, db } from './db';
import { settings } from './db/schema';

const secret = new TextEncoder().encode(
  process.env.SESSION_SECRET ||
    (process.env.NODE_ENV === 'production' ? '' : 'development-session-secret-only-for-local-use-32chars')
);
const envAdminPasswordHash = process.env.ADMIN_PASSWORD_HASH?.startsWith('$2')
  ? process.env.ADMIN_PASSWORD_HASH
  : process.env.ADMIN_PASSWORD
    ? bcrypt.hashSync(process.env.ADMIN_PASSWORD, 10)
    : null;

export type Session = { role: 'admin' | 'student'; userId?: number; email?: string };

export async function createSession(payload: Session) {
  if (secret.length < 32) throw new Error('SESSION_SECRET must contain at least 32 characters');
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret);
  (await cookies()).set('jaya_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function readSession(): Promise<Session | null> {
  const token = (await cookies()).get('jaya_session')?.value;
  if (!token || secret.length < 32) return null;
  try {
    return (await jwtVerify(token, secret)).payload as Session;
  } catch {
    return null;
  }
}

export async function clearSession() {
  (await cookies()).delete('jaya_session');
}

export async function verifyAdminPassword(candidate: string) {
  if (!candidate) return false;
  try {
    await ensureDb();
    const row = (
      await db.select().from(settings).where(eq(settings.key, 'adminPasswordHash')).limit(1)
    )[0];
    if (row?.value?.startsWith('$2')) {
      return bcrypt.compare(candidate, row.value);
    }
  } catch {
    // Fall back to environment hash if DB lookup is unavailable
  }
  if (!envAdminPasswordHash) return false;
  return bcrypt.compare(candidate, envAdminPasswordHash);
}

export async function setAdminPassword(newPassword: string) {
  await ensureDb();
  const hash = await bcrypt.hash(newPassword, 12);
  await db
    .insert(settings)
    .values({ key: 'adminPasswordHash', value: hash })
    .onConflictDoUpdate({ target: settings.key, set: { value: hash } });
}
