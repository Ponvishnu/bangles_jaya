import { eq } from 'drizzle-orm';
import { readSession } from '@/lib/auth';
import { ensureDb, db } from '@/lib/db';
import { orders, students } from '@/lib/db/schema';
import { getSettings } from '@/lib/data';
import { jsonError, originAllowed, rateLimit } from '@/lib/http';

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid request origin.', 403);
  if (!rateLimit(request, 'class-subscribe', 3)) return jsonError('Please wait before retrying.', 429);
  const session = await readSession();
  if (session?.role !== 'student' || !session.userId) return jsonError('Sign in to subscribe to the class.', 401);
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) return jsonError('Secure online class subscription is not configured. Please contact the studio.', 503);
  await ensureDb();
  const student = (await db.select().from(students).where(eq(students.id, session.userId)).limit(1))[0];
  if (!student) return jsonError('Student account not found.', 404);
  if (student.subscriptionUntil && Date.parse(student.subscriptionUntil) > Date.now()) return jsonError('Your class subscription is already active.', 409);
  const settings = await getSettings();
  const amount = Number(settings.classSubscriptionPrice);
  if (!Number.isInteger(amount) || amount < 1) return jsonError('The studio has not set the class subscription price yet.', 503);
  const inserted = await db.insert(orders).values({
    customerName: student.name, phone: '', email: student.email, address: 'Online class subscription',
    items: JSON.stringify([{ kind: 'Class subscription', name: 'Silk-thread bangle class access', quantity: 1, unitPrice: amount }]),
    notes: 'class-subscription:' + student.id, total: amount, discount: 0, paymentMethod: 'Razorpay', paymentStatus: 'Pending',
    stockReleased: 0, deliveryStatus: 'New', createdAt: new Date().toISOString(),
  }).returning({ id: orders.id });
  return Response.json({ orderId: inserted[0].id, amount }, { status: 201 });
}
