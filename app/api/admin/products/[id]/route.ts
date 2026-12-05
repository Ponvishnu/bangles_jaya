import { eq } from 'drizzle-orm';
import { ensureDb, db } from '@/lib/db';
import { products } from '@/lib/db/schema';
import { jsonError, originAllowed } from '@/lib/http';

function cleanOptions(value: unknown) {
  if (typeof value !== 'string' || value.length > 6000) return null;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? JSON.stringify(parsed) : null;
  } catch {
    return null;
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  const { id: raw } = await params;
  const id = Number(raw);
  const input = await request.json().catch(() => null);
  if (!Number.isInteger(id) || !input) return jsonError('Product is invalid.');
  await ensureDb();
  const old = (await db.select().from(products).where(eq(products.id, id)).limit(1))[0];
  if (!old) return jsonError('Product not found.', 404);

  const allowed = ['name', 'slug', 'category', 'occasion', 'color', 'material', 'price', 'stock', 'image', 'description'];
  const patch: Record<string, string | number> = { updatedAt: new Date().toISOString() };
  for (const key of allowed) {
    if (input[key] === undefined) continue;
    patch[key] = key === 'price' || key === 'stock'
      ? Math.max(0, Number(input[key]) || 0)
      : String(input[key]).trim().slice(0, key === 'description' ? 1000 : key === 'image' ? 500 : 120);
  }
  if (input.featured !== undefined) patch.featured = input.featured ? 1 : 0;
  if (input.isDemo !== undefined) patch.isDemo = input.isDemo ? 1 : 0;
  if (input.options !== undefined) {
    const options = cleanOptions(input.options);
    if (!options) return jsonError('Product visual settings must be valid JSON.');
    patch.options = options;
  }
  try {
    await db.update(products).set(patch).where(eq(products.id, id));
    return Response.json({ ok: true });
  } catch {
    return jsonError('Could not save product changes.', 400);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  await ensureDb();
  const { id } = await params;
  await db.delete(products).where(eq(products.id, Number(id)));
  return Response.json({ ok: true });
}
