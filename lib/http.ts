export function originAllowed(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return process.env.NODE_ENV !== 'production' || request.headers.get('sec-fetch-site') === 'same-origin';
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const requestHost = (
      request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ||
      request.headers.get('host') ||
      new URL(request.url).host
    ).toLowerCase();
    return originHost === requestHost;
  } catch { return false; }
}
const buckets = new Map<string, { n: number; until: number }>();
export function rateLimit(request: Request, key: string, limit = 12, windowMs = 60_000) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const bucketKey = `${key}:${ip}`, now = Date.now(), prior = buckets.get(bucketKey);
  if (!prior || prior.until < now) { buckets.set(bucketKey, { n: 1, until: now + windowMs }); return true; }
  prior.n += 1; return prior.n <= limit;
}
export function cleanText(value: unknown, max = 500) { return String(value ?? '').replace(/[<>]/g, '').trim().slice(0, max); }
export function jsonError(message: string, status = 400) { return Response.json({ error: message }, { status }); }
