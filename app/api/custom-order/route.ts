import { z } from 'zod';
import { ensureDb, db } from '@/lib/db';
import { orders } from '@/lib/db/schema';
import { getSettings } from '@/lib/data';
import { cleanText, jsonError, originAllowed, rateLimit } from '@/lib/http';

const schema = z.object({
  name: z.string().trim().min(2).max(100), phone: z.string().trim().min(8).max(20), email: z.string().email().max(180),
  address: z.string().trim().max(500).optional(), budget: z.string().max(50).optional(), eventDate: z.string().max(20).optional(),
  notes: z.string().trim().min(8).max(1000), imageUrl: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid request origin.', 403);
  if (!rateLimit(request, 'custom-order', 5)) return jsonError('Please wait before sending another request.', 429);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('Please check your contact details and request.');
  await ensureDb();
  const x = parsed.data;
  const details = { kind: 'Custom request', budget: x.budget || '', eventDate: x.eventDate || '', imageUrl: x.imageUrl || '' };
  const address = cleanText(x.address || 'Custom inquiry', 500);
  const notes = cleanText(x.notes, 1000);
  const row = await db.insert(orders).values({
    customerName: cleanText(x.name, 100), phone: cleanText(x.phone, 20), email: x.email.toLowerCase(),
    address, items: JSON.stringify([details]), notes, total: 0, discount: 0, paymentMethod: 'Inquiry',
    paymentStatus: 'Inquiry', stockReleased: 1, deliveryStatus: 'New', createdAt: new Date().toISOString(),
  }).returning({ id: orders.id });
  const settings = await getSettings();
  const ownerEmail = settings.ownerEmail || process.env.OWNER_EMAIL;
  let emailNotified = false;
  if (process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL && ownerEmail) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: process.env.RESEND_FROM_EMAIL, to: [ownerEmail], subject: 'New custom design request #' + row[0].id, text: 'Custom design request #' + row[0].id + '\\nName: ' + x.name + '\\nPhone: ' + x.phone + '\\nEmail: ' + x.email + '\\nAddress: ' + address + '\\nRequest: ' + notes }),
      });
      emailNotified = response.ok;
    } catch { emailNotified = false; }
  }
  return Response.json({ id: row[0].id, emailNotified, ownerWhatsapp: settings.ownerWhatsapp || '' }, { status: 201 });
}
