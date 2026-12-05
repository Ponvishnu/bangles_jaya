import { createHmac, timingSafeEqual } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { ensureDb, db } from '@/lib/db';
import { orders, students } from '@/lib/db/schema';
import { getSettings } from '@/lib/data';
import { releasePendingOrder } from '@/lib/order-stock';

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = request.headers.get('x-razorpay-signature');
  if (!secret || !signature) return Response.json({ error: 'Webhook is not configured.' }, { status: 503 });
  const raw = await request.text();
  const expected = createHmac('sha256', secret).update(raw).digest('hex');
  const expectedBytes = Buffer.from(expected);
  const actual = Buffer.from(signature);
  if (actual.length !== expectedBytes.length || !timingSafeEqual(actual, expectedBytes)) {
    return Response.json({ error: 'Invalid signature.' }, { status: 401 });
  }
  let event: any;
  try { event = JSON.parse(raw); } catch { return Response.json({ error: 'Invalid event payload.' }, { status: 400 }); }
  const payment = event?.payload?.payment?.entity;
  if (!payment?.id || !payment?.order_id) return Response.json({ received: true });
  await ensureDb();
  const settings = await getSettings();
  const subscriptionDays = Math.max(1, Math.min(365, Number(settings.classSubscriptionDays) || 30));
  const order = (await db.select().from(orders).where(eq(orders.gatewayOrderId, String(payment.order_id))).limit(1))[0];
  if (!order || order.paymentMethod !== 'Razorpay') return Response.json({ received: true });

  if (event.event === 'payment.captured') {
    if (Number(payment.amount) !== order.total * 100 || payment.currency !== 'INR') {
      return Response.json({ error: 'Payment amount does not match the order.' }, { status: 400 });
    }
    await db.transaction(async tx => {
      const current = (await tx.select().from(orders).where(eq(orders.id, order.id)).limit(1))[0];
      if (current?.paymentStatus === 'Pending' && current.stockReleased === 0) {
        await tx.update(orders).set({ paymentStatus: 'Verified', paymentReference: String(payment.id) }).where(eq(orders.id, order.id));
        const subscription = current.notes.match(/^class-subscription:(\d+)$/);
        if (subscription) {
          const studentId = Number(subscription[1]);
          const student = (await tx.select().from(students).where(eq(students.id, studentId)).limit(1))[0];
          if (student) {
            const start = student.subscriptionUntil && Date.parse(student.subscriptionUntil) > Date.now() ? Date.parse(student.subscriptionUntil) : Date.now();
            const until = new Date(start + subscriptionDays * 24 * 60 * 60 * 1000).toISOString();
            await tx.update(students).set({ subscriptionUntil: until }).where(eq(students.id, student.id));
          }
        }
      }
    });
  } else if (event.event === 'payment.failed' && order.paymentStatus === 'Pending') {
    await releasePendingOrder(order.id, 'cancelled');
  }
  return Response.json({ received: true });
}
