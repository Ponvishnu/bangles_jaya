import { and, count, eq, gte, sql } from 'drizzle-orm';
import { ensureDb, db } from '@/lib/db';
import { orders, products } from '@/lib/db/schema';
import { cleanText, jsonError, originAllowed, rateLimit } from '@/lib/http';
import { checkoutSchema } from '@/lib/validation';
import { getSettings } from '@/lib/data';

class OutOfStockError extends Error {}

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid request origin.', 403);
  if (!rateLimit(request, 'order', 5)) return jsonError('Please wait a moment before placing another order.', 429);
  await ensureDb();
  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || 'Please check the order details and try again.');

  const x = parsed.data;
  try {
    const order = await db.transaction(async tx => {
      const quantities = new Map<string, number>();
      for (const item of x.items) quantities.set(item.slug, (quantities.get(item.slug) || 0) + item.quantity);

      const catalog = new Map<string, typeof products.$inferSelect>();
      for (const slug of quantities.keys()) {
        const product = (await tx.select().from(products).where(eq(products.slug, slug)).limit(1))[0];
        if (!product) throw new Error('Design unavailable');
        catalog.set(slug, product);
      }

      // Reserve every line in the same database transaction as the order insert.
      // Conditional updates keep concurrent checkouts from overselling the last piece.
      for (const [slug, quantity] of quantities) {
        const reserved = await tx.update(products)
          .set({ stock: sql`${products.stock} - ${quantity}`, updatedAt: new Date().toISOString() })
          .where(and(eq(products.slug, slug), gte(products.stock, quantity)))
          .returning({ id: products.id });
        if (!reserved.length) throw new OutOfStockError(slug);
      }

      let subtotal = 0;
      const rows = x.items.map(item => {
        const product = catalog.get(item.slug)!;
        const extras = item.customization?.Embellishments && item.customization.Embellishments !== 'None' ? 350 : 0;
        const unitPrice = product.price + extras;
        subtotal += unitPrice * item.quantity;
        return { slug: product.slug, name: product.name, quantity: item.quantity, unitPrice, customization: item.customization || {} };
      });
      const prior = await tx.select({ n: count() }).from(orders).where(eq(orders.email, x.email.toLowerCase()));
      const discount = Number(prior[0]?.n || 0) === 0 ? Math.round(subtotal * 0.05) : 0;
      const gift = x.giftWrap ? 150 : 0;
      const total = subtotal - discount + gift;
      const created = await tx.insert(orders).values({
        customerName: cleanText(x.name, 100), phone: cleanText(x.phone, 20), email: cleanText(x.email, 180).toLowerCase(),
        address: cleanText(x.address, 500), items: JSON.stringify(rows), notes: cleanText(x.notes, 1000), total, discount,
        paymentMethod: x.paymentChoice === 'offline' ? 'Offline payment' : process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET ? 'Razorpay' : 'Demo payment', paymentStatus: 'Pending',
        stockReleased: 0, requestedDelivery: [x.deliveryDate, x.deliveryTime].filter(Boolean).join(' · '), createdAt: new Date().toISOString(),
      }).returning({ id: orders.id });
      return { id: created[0].id, total, subtotal, discount, giftWrap: gift, rows };
    });

    const settings = await getSettings();
    const ownerEmail = settings.ownerEmail || process.env.OWNER_EMAIL;
    if (process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL && ownerEmail) {
      try {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: process.env.RESEND_FROM_EMAIL,
            to: [ownerEmail],
            subject: `New order #${order.id}`,
            text: `New order #${order.id}\nName: ${x.name}\nPhone: ${x.phone}\nEmail: ${x.email}\nAddress: ${x.address}\nRequested delivery: ${[x.deliveryDate, x.deliveryTime].filter(Boolean).join(' · ') || 'To be confirmed'}\nPayment: ${x.paymentChoice === 'offline' ? 'Offline payment' : process.env.RAZORPAY_KEY_ID ? 'Razorpay' : 'Demo payment'}\nTotal ₹${order.total}\n${JSON.stringify(order.rows)}`,
          }),
        });
        if (!response.ok) console.warn('Order email provider returned an unsuccessful status.');
      } catch { console.warn('Order email notification could not be sent.'); }
    }

    return Response.json({
      id: order.id, total: order.total, subtotal: order.subtotal, discount: order.discount, giftWrap: order.giftWrap,
      paymentMode: x.paymentChoice === 'offline' ? 'offline' : process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET ? 'razorpay' : 'demo',
    }, { status: 201 });
  } catch (error) {
    if (error instanceof OutOfStockError) return jsonError('One or more designs are out of stock. Update your bag and try again.', 409);
    if (error instanceof Error && error.message === 'Design unavailable') return jsonError('One of these designs is no longer available. Refresh your bag.', 409);
    console.error('Order could not be placed.', error);
    return jsonError('We could not place your order. Please try again.', 500);
  }
}
