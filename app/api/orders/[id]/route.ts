import { eq } from 'drizzle-orm';
import { ensureDb, db } from '@/lib/db';
import { orders } from '@/lib/db/schema';
import { jsonError, rateLimit } from '@/lib/http';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!rateLimit(request, 'order-status', 8)) return jsonError('Please wait before checking another order.', 429);
  await ensureDb();
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) return jsonError('Order not found.', 404);
  const order = (await db.select().from(orders).where(eq(orders.id, id)).limit(1))[0];
  if (!order) return jsonError('Order not found.', 404);

  const email = new URL(request.url).searchParams.get('email');
  if (!email || email.trim().toLowerCase() !== order.email.toLowerCase()) return jsonError('Order not found.', 404);
  const items = JSON.parse(order.items).map((item: { name?: string; quantity?: number }) => ({ name: item.name || 'Custom request', quantity: item.quantity || 1 }));
  return Response.json({ id: order.id, total: order.total, discount: order.discount, paymentMethod: order.paymentMethod, paymentStatus: order.paymentStatus, paymentReference: order.paymentReference, deliveryStatus: order.deliveryStatus, requestedDelivery: order.requestedDelivery, createdAt: order.createdAt, items });
}

