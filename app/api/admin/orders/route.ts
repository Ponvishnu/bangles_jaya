import { ensureDb } from '@/lib/db';import { getOrders } from '@/lib/data';
export async function GET(){await ensureDb();return Response.json(await getOrders())}
