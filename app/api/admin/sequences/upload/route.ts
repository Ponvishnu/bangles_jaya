import { randomUUID } from 'node:crypto';
import { readSession } from '@/lib/auth';
import { jsonError, originAllowed, rateLimit } from '@/lib/http';
import { saveSequenceFrame } from '@/lib/storage';
import { allowUpload } from '@/lib/upload-quota';
import type { SequenceFrame, SequenceSectionKey } from '@/lib/sequences';

export const runtime = 'nodejs';

const validSections = new Set<SequenceSectionKey>(['hero-bangle', 'customized-bangles', 'hairpins']);

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid request origin.', 403);
  if ((await readSession())?.role !== 'admin') return jsonError('Unauthorized.', 401);

  if (!rateLimit(request, 'admin-seq-upload', 40) || !(await allowUpload(request, 'admin-seq', 250, 60 * 60_000))) {
    return jsonError('Upload rate limit reached. Please wait briefly.', 429);
  }

  let data: FormData;
  try {
    data = await request.formData();
  } catch {
    return jsonError('Choose valid image files to upload.');
  }

  const sectionRaw = String(data.get('sectionKey') || 'hero-bangle') as SequenceSectionKey;
  if (!validSections.has(sectionRaw)) return jsonError('Invalid sequence section key.');

  const files = data.getAll('files').filter((item): item is File => item instanceof File && item.size > 0);
  if (!files.length) return jsonError('Select at least one image frame.');
  if (files.length > 30) return jsonError('Upload up to 30 frames per batch.');

  // Automatically sort consecutive frame names (e.g. bangle_001.webp, bangle_002.webp, ...)
  const sortedFiles = [...files].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
  );

  try {
    const uploadedFrames: SequenceFrame[] = [];
    for (let idx = 0; idx < sortedFiles.length; idx++) {
      const file = sortedFiles[idx];
      const saved = await saveSequenceFrame(file, sectionRaw);
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      uploadedFrames.push({
        id: randomUUID(),
        url: saved.url,
        filename: file.name,
        order: idx + 1,
        label: cleanName || `Stage ${String(idx + 1).padStart(2, '0')}`,
        labelTa: cleanName || `நிலை ${String(idx + 1).padStart(2, '0')}`,
        width: saved.width,
        height: saved.height,
        sizeBytes: saved.sizeBytes,
      });
    }
    return Response.json({ frames: uploadedFrames }, { status: 201 });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : 'Could not process image frames.');
  }
}
