import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readSession } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await readSession();
  if (session?.role !== 'admin') return Response.json({ error: 'Unauthorized.' }, { status: 401 });

  try {
    const image = await readFile(join(process.cwd(), 'data', 'private', 'orders-reference.webp'));
    return new Response(image, {
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': 'private, no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return Response.json({ error: 'Private order reference is unavailable.' }, { status: 404 });
  }
}
