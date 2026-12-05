import { z } from 'zod';
import { readSession } from '@/lib/auth';
import { jsonError, originAllowed } from '@/lib/http';
import { getAllSequences, upsertSequence, type SequenceSectionKey } from '@/lib/sequences';

const frameSchema = z.object({
  id: z.string().min(1).max(80),
  url: z.string().min(1).max(600),
  filename: z.string().min(1).max(200),
  order: z.number().int().min(1).max(200),
  label: z.string().max(120),
  labelTa: z.string().max(120).optional().default(''),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  sizeBytes: z.number().int().positive().optional(),
});

const putSchema = z.object({
  sectionKey: z.enum(['hero-bangle', 'customized-bangles', 'hairpins']),
  title: z.string().min(2).max(120).optional(),
  published: z.boolean(),
  frames: z.array(frameSchema).max(60),
});

export async function GET() {
  if ((await readSession())?.role !== 'admin') return jsonError('Unauthorized.', 401);
  return Response.json(await getAllSequences(), { headers: { 'Cache-Control': 'no-store' } });
}

export async function PUT(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  if ((await readSession())?.role !== 'admin') return jsonError('Unauthorized.', 401);

  const parsed = putSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || 'Invalid sequence payload.');
  }

  await upsertSequence({
    sectionKey: parsed.data.sectionKey as SequenceSectionKey,
    title: parsed.data.title,
    frames: parsed.data.frames,
    published: parsed.data.published,
  });

  return Response.json({ ok: true });
}
