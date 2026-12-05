import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const runtime = 'nodejs';

const mimeTypes: Record<string, string> = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params;
  if (!segments?.length) return new Response('Not found', { status: 404 });

  const uploadRoot = path.resolve(process.cwd(), 'public', 'uploads');
  const resolved = path.resolve(uploadRoot, ...segments);
  if (!resolved.startsWith(uploadRoot + path.sep)) {
    return new Response('Forbidden', { status: 403 });
  }

  const ext = path.extname(resolved).toLowerCase();
  const contentType = mimeTypes[ext];
  if (!contentType) return new Response('Unsupported media type', { status: 415 });

  try {
    const file = await readFile(resolved);
    return new Response(file, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
