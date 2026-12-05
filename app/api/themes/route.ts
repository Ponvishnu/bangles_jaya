import { getCollectionThemes } from '@/lib/collection-themes';

export async function GET() {
  const themes = await getCollectionThemes(true);
  return Response.json(themes, { headers: { 'Cache-Control': 'no-store' } });
}
