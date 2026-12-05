import { originAllowed, jsonError, rateLimit } from '@/lib/http';
import { releasePendingOrder } from '@/lib/order-stock';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  if (!rateLimit(request, 'demo-payment', 8)) return jsonError('Please wait before retrying.', 429);
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) return jsonError('Order not found.', 404);
  const result = await releasePendingOrder(id, 'demo-complete');
  if (!result.ok) {
    if (result.status === 'not-found') return jsonError('Order not found.', 404);
    if (result.status === 'not-demo') return jsonError('This order uses live payment.', 400);
    if (result.status === 'paid') return jsonError('This order has already been paid.', 409);
    return jsonError('This demo order is no longer pending.', 409);
  }
  return Response.json({ ok: true, status: result.status });
}
