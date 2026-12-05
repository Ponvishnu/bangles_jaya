import { getPublishedSequences } from '@/lib/sequences';

export async function GET() {
  return Response.json(await getPublishedSequences(), {
    headers: { 'Cache-Control': 'no-store' },
  });
}
