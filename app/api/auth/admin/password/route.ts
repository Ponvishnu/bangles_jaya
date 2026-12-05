import { readSession, setAdminPassword, verifyAdminPassword } from '@/lib/auth';
import { jsonError, originAllowed, rateLimit } from '@/lib/http';

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  if (!rateLimit(request, 'admin-password', 6, 300000)) {
    return jsonError('Too many attempts. Please wait and try again.', 429);
  }
  const session = await readSession();
  if (session?.role !== 'admin') return jsonError('Unauthorized.', 401);

  const body = await request.json().catch(() => null);
  const currentPassword = String(body?.currentPassword || '');
  const newPassword = String(body?.newPassword || '');

  if (!currentPassword || !newPassword) {
    return jsonError('Enter both your current password and a new password.');
  }
  if (newPassword.length < 8 || newPassword.length > 100) {
    return jsonError('New password must be between 8 and 100 characters.');
  }
  if (!(await verifyAdminPassword(currentPassword))) {
    return jsonError('The current password was not accepted.', 401);
  }

  await setAdminPassword(newPassword);
  return Response.json({ ok: true });
}
