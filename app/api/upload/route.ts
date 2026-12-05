import { saveImage } from '@/lib/storage';
import { jsonError, originAllowed } from '@/lib/http';
import { allowUpload } from '@/lib/upload-quota';

export const runtime = 'nodejs';

// Public reference uploads are only for the custom-order inquiry flow.
// They are limited to 5 MiB and quota-limited in the persistent database.
export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid request origin.', 403);
  if (Number(request.headers.get('content-length') || 0) > 5 * 1024 * 1024 + 65536) return jsonError('Images must be 5 MB or smaller.', 413);
  if (!await allowUpload(request, 'custom-order-reference', 5, 60 * 60_000)) return jsonError('You have reached the image upload limit. Please try again later.', 429);
  let data: FormData;
  try { data = await request.formData(); } catch { return jsonError('Choose a valid image to upload.'); }
  if (data.get('purpose') !== 'custom-order') return jsonError('This upload is only available for custom order references.', 400);
  const file = data.get('file');
  if (!(file instanceof File)) return jsonError('Choose an image to upload.');
  try { return Response.json({ url: await saveImage(file) }, { status: 201 }); }
  catch (error) { return jsonError(error instanceof Error ? error.message : 'Upload failed.'); }
}
