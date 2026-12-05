import { ensureDb, db } from '@/lib/db';
import { products } from '@/lib/db/schema';
import { jsonError, originAllowed, rateLimit } from '@/lib/http';
import { z } from 'zod';

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  category: z.string().trim().min(2).max(50),
  occasion: z.string().trim().min(2).max(50),
  color: z.string().trim().min(2).max(50),
  material: z.string().trim().min(2).max(50),
  price: z.number().int().min(0).max(10_000_000),
  stock: z.number().int().min(0).max(100_000),
  image: z.string().trim().max(500),
  description: z.string().trim().max(1000),
  featured: z.boolean().optional(),
  isDemo: z.boolean().optional(),
  options: z.string().max(6000).optional(),
});

function cleanOptions(value: unknown) {
  const source = typeof value === 'string' && value.trim() ? value.trim() : '{}';
  try {
    const parsed = JSON.parse(source);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return JSON.stringify(parsed);
  } catch {
    return null;
  }
}

export async function GET() {
  await ensureDb();
  return Response.json(await db.select().from(products));
}

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  if (!rateLimit(request, 'admin-products', 30)) return jsonError('Please wait before making more edits.', 429);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('Please review the product fields.');
  const options = cleanOptions(parsed.data.options);
  if (!options) return jsonError('Product visual settings must be valid JSON.');
  await ensureDb();
  try {
    const inserted = await db
      .insert(products)
      .values({
        ...parsed.data,
        options,
        featured: parsed.data.featured ? 1 : 0,
        isDemo: parsed.data.isDemo ? 1 : 0,
        updatedAt: new Date().toISOString(),
      })
      .returning();
    return Response.json(inserted[0], { status: 201 });
  } catch {
    return jsonError('A product with that URL slug already exists.', 409);
  }
}
