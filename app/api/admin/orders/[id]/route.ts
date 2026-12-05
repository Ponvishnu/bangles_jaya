import { eq } from 'drizzle-orm';
import { ensureDb, db } from '@/lib/db';
import { orders } from '@/lib/db/schema';
import { jsonError, originAllowed } from '@/lib/http';
import { releasePendingOrder } from '@/lib/order-stock';

const allowedStatuses = ['New', 'Confirmed', 'Making', 'Ready to ship', 'Shipped', 'Delivered', 'Cancelled'];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  const { deliveryStatus } = await request.json().catch(() => ({}));
  if (!allowedStatuses.includes(deliveryStatus)) return jsonError('Invalid delivery status.');
  await ensureDb();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return jsonError('Order not found.', 404);
  const order = (await db.select().from(orders).where(eq(orders.id, id)).limit(1))[0];
  if (!order) return jsonError('Order not found.', 404);
  if (order.deliveryStatus === 'Cancelled' && deliveryStatus !== 'Cancelled') {
    return jsonError('A cancelled order cannot be reopened. Create a new order to reserve inventory again.', 409);
  }
  if (deliveryStatus === 'Cancelled') {
    await releasePendingOrder(id, 'cancelled');
    return Response.json({ ok: true, deliveryStatus: 'Cancelled' });
  }
  await db.update(orders).set({ deliveryStatus }).where(eq(orders.id, id));
  return Response.json({ ok: true, deliveryStatus });
}
