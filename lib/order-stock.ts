import { and, eq, sql } from 'drizzle-orm';
import { db, ensureDb } from '@/lib/db';
import { orders, products } from '@/lib/db/schema';

type ReleaseReason = 'demo-complete' | 'cancelled';

/** Release a pending order's stock exactly once. Paid orders are never restocked here. */
export async function releasePendingOrder(
  orderId: number,
  reason: ReleaseReason,
  expectedEmail?: string,
) {
  await ensureDb();
  return db.transaction(async tx => {
    const order = (await tx.select().from(orders).where(eq(orders.id, orderId)).limit(1))[0];
    if (!order) return { ok: false as const, status: 'not-found' as const };
    if (expectedEmail && order.email.trim().toLowerCase() !== expectedEmail.trim().toLowerCase()) {
      return { ok: false as const, status: 'not-found' as const };
    }
    if (reason === 'demo-complete' && order.paymentMethod !== 'Demo payment') {
      return { ok: false as const, status: 'not-demo' as const };
    }
    if (order.paymentStatus === 'Verified') return { ok: false as const, status: 'paid' as const };
    if (reason === 'demo-complete' && order.paymentStatus === 'Demo complete') {
      return { ok: true as const, status: 'Demo complete' as const };
    }
    if (reason === 'cancelled' && order.deliveryStatus === 'Cancelled') {
      return { ok: true as const, status: 'Cancelled' as const };
    }
    if (reason === 'demo-complete' && order.paymentStatus !== 'Pending') {
      return { ok: false as const, status: 'not-pending' as const };
    }

    const shouldRelease = order.paymentStatus === 'Pending' && order.stockReleased === 0;
    if (shouldRelease) {
      let lines: unknown = [];
      try { lines = JSON.parse(order.items); } catch { /* Malformed historic data must not block order status updates. */ }
      if (Array.isArray(lines)) {
        for (const line of lines) {
          if (!line || typeof line !== 'object') continue;
          const item = line as { slug?: unknown; quantity?: unknown };
          if (typeof item.slug !== 'string' || !Number.isInteger(item.quantity) || Number(item.quantity) < 1) continue;
          await tx.update(products)
            .set({ stock: sql`${products.stock} + ${Number(item.quantity)}` })
            .where(eq(products.slug, item.slug));
        }
      }
    }

    if (reason === 'demo-complete') {
      await tx.update(orders).set({
        paymentStatus: 'Demo complete',
        paymentReference: `DEMO-${orderId}-${Date.now()}`,
        stockReleased: shouldRelease ? 1 : order.stockReleased,
      }).where(eq(orders.id, orderId));
      return { ok: true as const, status: 'Demo complete' as const };
    }

    await tx.update(orders).set({
      deliveryStatus: 'Cancelled',
      paymentStatus: order.paymentStatus === 'Pending' ? 'Failed' : order.paymentStatus,
      stockReleased: shouldRelease ? 1 : order.stockReleased,
    }).where(and(eq(orders.id, orderId), eq(orders.deliveryStatus, order.deliveryStatus)));
    return { ok: true as const, status: 'Cancelled' as const };
  });
}
