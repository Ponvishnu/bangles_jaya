import { createHmac, timingSafeEqual } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { ensureDb, db } from '@/lib/db';
import { orders, students } from '@/lib/db/schema';
import { getSettings } from '@/lib/data';
import { jsonError, originAllowed, rateLimit } from '@/lib/http';

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  if (!rateLimit(request, 'payment-verify', 10)) return jsonError('Please wait before retrying.', 429);
  const body = await request.json().catch(() => ({}));
  if (typeof body.razorpay_order_id !== 'string' || typeof body.razorpay_payment_id !== 'string' || typeof body.razorpay_signature !== 'string') {
    return jsonError('Payment verification details are incomplete.');
  }
  if (!process.env.RAZORPAY_KEY_SECRET) return jsonError('Payment verification is not configured.', 503);
  const expected = createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`).digest('hex');
  const actual = Buffer.from(body.razorpay_signature);
  const expectedBytes = Buffer.from(expected);
  if (actual.length !== expectedBytes.length || !timingSafeEqual(actual, expectedBytes)) return jsonError('Payment signature could not be verified.', 400);

  await ensureDb();
  const settings = await getSettings();
  const subscriptionDays = Math.max(1, Math.min(365, Number(settings.classSubscriptionDays) || 30));
  const result = await db.transaction(async tx => {
    const order = (await tx.select().from(orders).where(eq(orders.gatewayOrderId, body.razorpay_order_id)).limit(1))[0];
    if (!order || order.paymentMethod !== 'Razorpay') return { ok: false as const, status: 'not-found' as const };
    if (order.paymentStatus === 'Verified' && order.paymentReference === body.razorpay_payment_id) {
      return { ok: true as const, orderId: order.id };
    }
    if (order.paymentStatus !== 'Pending' || order.stockReleased !== 0) return { ok: false as const, status: 'not-pending' as const };
    await tx.update(orders).set({ paymentStatus: 'Verified', paymentReference: body.razorpay_payment_id }).where(eq(orders.id, order.id));
    const subscription = order.notes.match(/^class-subscription:(\d+)$/);
    if (subscription) {
      const studentId = Number(subscription[1]);
      const student = (await tx.select().from(students).where(eq(students.id, studentId)).limit(1))[0];
      if (student) {
        const start = student.subscriptionUntil && Date.parse(student.subscriptionUntil) > Date.now() ? Date.parse(student.subscriptionUntil) : Date.now();
        const until = new Date(start + subscriptionDays * 24 * 60 * 60 * 1000).toISOString();
        await tx.update(students).set({ subscriptionUntil: until }).where(eq(students.id, student.id));
      }
    }
    return { ok: true as const, orderId: order.id };
  });
  if (!result.ok) return jsonError(result.status === 'not-found' ? 'Order not found for this payment.' : 'This order is no longer pending.', result.status === 'not-found' ? 404 : 409);
  return Response.json({ ok: true, orderId: result.orderId, status: 'Verified' });
}
