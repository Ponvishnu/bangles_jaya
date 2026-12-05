import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { readSession } from '@/lib/auth';
import { jsonError, originAllowed, rateLimit } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid request origin.', 403);
  if (!process.env.BLOB_READ_WRITE_TOKEN) return jsonError('Video uploads need a connected Vercel Blob store.', 503);
  if (!rateLimit(request, 'admin-video-upload', 12)) return jsonError('Please wait before uploading another video.', 429);
  const session = await readSession();
  if (session?.role !== 'admin') return jsonError('Unauthorized.', 401);

  try {
    const body = await request.json() as HandleUploadBody;
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async pathname => {
        if (!pathname || pathname.includes('..')) throw new Error('Invalid lesson video name.');
        return {
          allowedContentTypes: ['video/mp4', 'video/webm'],
          maximumSizeInBytes: 150 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return Response.json(result);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : 'Video upload failed.', 400);
  }
}
