import { readSession } from '@/lib/auth';
import { jsonError, originAllowed, rateLimit } from '@/lib/http';
import { saveLessonVideo } from '@/lib/storage';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid request origin.', 403);
  const session = await readSession();
  if (session?.role !== 'admin') return jsonError('Unauthorized.', 401);
  if (!rateLimit(request, 'admin-video-local', 8)) return jsonError('Please wait before uploading another video.', 429);
  if (Number(request.headers.get('content-length') || 0) > 12 * 1024 * 1024 + 65536) return jsonError('Local video uploads must be 12 MB or smaller.', 413);
  const data = await request.formData();
  const file = data.get('file');
  if (!(file instanceof File)) return jsonError('Choose an MP4 or WebM video.');
  try { return Response.json({ url: await saveLessonVideo(file) }, { status: 201 }); }
  catch (error) { return jsonError(error instanceof Error ? error.message : 'Video upload failed.'); }
}
