import { getProducts } from '@/lib/data';
export async function GET(){return Response.json(await getProducts(),{headers:{'Cache-Control':'no-store'}})}
