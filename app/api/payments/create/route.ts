import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { ensureDb, db } from '@/lib/db';
import { orders } from '@/lib/db/schema';
import { jsonError, originAllowed, rateLimit } from '@/lib/http';

const schema = z.object({ orderId: z.number().int().positive() });

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  if (!rateLimit(request, 'payment-create', 5)) return jsonError('Please wait before retrying.', 429);
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) return jsonError('Live payment is not configured.', 503);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('Order details are invalid.');
  await ensureDb();
  const order = (await db.select().from(orders).where(eq(orders.id, parsed.data.orderId)).limit(1))[0];
  if (!order) return jsonError('Order not found.', 404);
  if (order.paymentMethod !== 'Razorpay' || order.paymentStatus !== 'Pending' || order.stockReleased !== 0) {
    return jsonError('This order is no longer available for payment.', 409);
  }
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST', headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: order.total * 100, currency: 'INR', receipt: `jaya-${order.id}`, notes: { orderId: String(order.id) } }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || typeof data.id !== 'string') return jsonError('Could not start secure payment. Please contact the studio.', 502);
  await db.update(orders).set({ gatewayOrderId: data.id }).where(eq(orders.id, order.id));
  return Response.json({ keyId: process.env.RAZORPAY_KEY_ID, razorpayOrderId: data.id, amount: data.amount, currency: data.currency, orderId: order.id });
}
