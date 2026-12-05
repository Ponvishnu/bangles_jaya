import { createHmac } from 'node:crypto';
import { client, ensureDb } from '@/lib/db';

/** A single-statement, database-backed upload quota that survives serverless instances. */
export async function allowUpload(request: Request, purpose: string, limit: number, windowMs: number) {
  await ensureDb();
  const ip = request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const key = createHmac('sha256', process.env.SESSION_SECRET || 'local-upload-quota-key-only')
    .update(`${purpose}:${ip}`).digest('hex');
  const now = Date.now();
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const result = await client.execute({
    sql: `INSERT INTO upload_quotas (key, window_started_at, count) VALUES (?, ?, 1)
      ON CONFLICT(key) DO UPDATE SET
        count = CASE WHEN upload_quotas.window_started_at < excluded.window_started_at THEN 1 ELSE upload_quotas.count + 1 END,
        window_started_at = CASE WHEN upload_quotas.window_started_at < excluded.window_started_at THEN excluded.window_started_at ELSE upload_quotas.window_started_at END
      RETURNING count`,
    args: [key, windowStart],
  });
  if (now % (15 * 60_000) < 1000) await client.execute({ sql: 'DELETE FROM upload_quotas WHERE window_started_at < ?', args: [now - 24 * 60 * 60_000] });
  return Number(result.rows[0]?.count || 0) <= limit;
}
