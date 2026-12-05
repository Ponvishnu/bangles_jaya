import { desc, gte, sql } from 'drizzle-orm';
import { readSession } from '@/lib/auth';
import { db, ensureDb } from '@/lib/db';
import { aiLogs } from '@/lib/db/schema';
import { jsonError } from '@/lib/http';

export async function GET() {
  const session = await readSession();
  if (session?.role !== 'admin') return jsonError('Unauthorized.', 401);

  await ensureDb();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const [totalRow, recent24hRow, recentLogs, topicRows] = await Promise.all([
    db.select({ n: sql<number>`count(*)` }).from(aiLogs),
    db.select({ n: sql<number>`count(*)` }).from(aiLogs).where(gte(aiLogs.createdAt, since)),
    db.select().from(aiLogs).orderBy(desc(aiLogs.id)).limit(15),
    db
      .select({ topic: aiLogs.topic, count: sql<number>`count(*)` })
      .from(aiLogs)
      .groupBy(aiLogs.topic)
      .orderBy(desc(sql`count(*)`))
      .limit(6),
  ]);

  const providerName = process.env.GEMINI_API_KEY
    ? 'Gemini API + Live DB Grounding'
    : process.env.OPENAI_API_KEY
      ? 'OpenAI API + Live DB Grounding'
      : 'Studio Live Catalog Engine';

  return Response.json({
    totalQueries: Number(totalRow[0]?.n || 0),
    last24hQueries: Number(recent24hRow[0]?.n || 0),
    providerConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
    providerName,
    topTopics: topicRows.map((row) => ({ topic: row.topic, count: Number(row.count || 0) })),
    recentLogs,
  });
}
