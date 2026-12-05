import { originAllowed, jsonError, rateLimit } from '@/lib/http';
import { releasePendingOrder } from '@/lib/order-stock';
import { z } from 'zod';

const schema = z.object({ email: z.string().email().max(180) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  if (!rateLimit(request, 'order-cancel', 6)) return jsonError('Please wait before retrying.', 429);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('Order details are invalid.');
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return jsonError('Order not found.', 404);
  const result = await releasePendingOrder(id, 'cancelled', parsed.data.email);
  if (!result.ok) {
    if (result.status === 'not-found') return jsonError('Order not found.', 404);
    if (result.status === 'paid') return jsonError('A paid order cannot be cancelled here. Contact the studio for help.', 409);
    return jsonError('This order can no longer be cancelled online.', 409);
  }
  return Response.json({ ok: true, status: result.status });
}
