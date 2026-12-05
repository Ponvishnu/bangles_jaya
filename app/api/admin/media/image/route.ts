import { readSession } from '@/lib/auth';
import { jsonError, originAllowed, rateLimit } from '@/lib/http';
import { saveImage } from '@/lib/storage';
import { allowUpload } from '@/lib/upload-quota';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid request origin.', 403);
  if ((await readSession())?.role !== 'admin') return jsonError('Unauthorized.', 401);
  if (Number(request.headers.get('content-length') || 0) > 5 * 1024 * 1024 + 65536) return jsonError('Images must be 5 MB or smaller.', 413);
  if (!rateLimit(request, 'admin-image', 20) || !await allowUpload(request, 'admin-image', 100, 60 * 60_000)) {
    return jsonError('Please wait before uploading another image.', 429);
  }
  let data: FormData;
  try { data = await request.formData(); } catch { return jsonError('Choose a valid image to upload.'); }
  const file = data.get('file');
  if (!(file instanceof File)) return jsonError('Choose an image to upload.');
  try { return Response.json({ url: await saveImage(file) }, { status: 201 }); }
  catch (error) { return jsonError(error instanceof Error ? error.message : 'Upload failed.'); }
}
