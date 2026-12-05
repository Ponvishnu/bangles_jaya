import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { readSession } from '@/lib/auth';
import { db, ensureDb } from '@/lib/db';
import { collectionThemes } from '@/lib/db/schema';
import { getCollectionThemes, upsertCollectionTheme } from '@/lib/collection-themes';
import { jsonError, originAllowed } from '@/lib/http';

const themeSchema = z.object({
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().min(2).max(100),
  nameTa: z.string().max(120).optional().default(''),
  subtitle: z.string().max(260).optional().default(''),
  subtitleTa: z.string().max(260).optional().default(''),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#7A1838'),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#F7F0E5'),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#D6AE63'),
  background: z.string().min(4).max(320).default('linear-gradient(145deg, #421323 0%, #7A1838 100%)'),
  bannerImage: z.string().max(500).optional().default('/products/jaya-bangle-gold.webp'),
  videoUrl: z.string().max(500).optional().default(''),
  typography: z.enum(['serif-editorial', 'classic-royal', 'modern-sans']).optional().default('serif-editorial'),
  effect: z.enum(['gold-shimmer', 'floral-veil', 'silk-sheen', 'minimal']).optional().default('gold-shimmer'),
  sortOrder: z.number().int().min(0).max(100).optional().default(1),
  published: z.boolean().optional().default(true),
});

export async function GET() {
  if ((await readSession())?.role !== 'admin') return jsonError('Unauthorized.', 401);
  return Response.json(await getCollectionThemes(false), { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  if ((await readSession())?.role !== 'admin') return jsonError('Unauthorized.', 401);
  const parsed = themeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || 'Invalid theme settings.');
  const id = await upsertCollectionTheme(parsed.data);
  return Response.json({ ok: true, id }, { status: 201 });
}

export async function PUT(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  if ((await readSession())?.role !== 'admin') return jsonError('Unauthorized.', 401);
  const parsed = themeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || 'Invalid theme settings.');
  const id = await upsertCollectionTheme(parsed.data);
  return Response.json({ ok: true, id });
}

export async function DELETE(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  if ((await readSession())?.role !== 'admin') return jsonError('Unauthorized.', 401);
  const url = new URL(request.url);
  const slug = url.searchParams.get('slug') || '';
  if (!slug) return jsonError('Theme slug is required.');
  await ensureDb();
  await db.delete(collectionThemes).where(eq(collectionThemes.slug, slug));
  return Response.json({ ok: true });
}
