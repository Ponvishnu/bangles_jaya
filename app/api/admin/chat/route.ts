import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { readSession } from '@/lib/auth';
import { ensureDb, db } from '@/lib/db';
import { chatMessages } from '@/lib/db/schema';
import { cleanText, jsonError, originAllowed, rateLimit } from '@/lib/http';

async function requireAdmin() {
  const session = await readSession();
  return session?.role === 'admin';
}

export async function GET() {
  if (!(await requireAdmin())) return jsonError('Unauthorized.', 401);
  await ensureDb();
  const rows = await db.select().from(chatMessages).orderBy(desc(chatMessages.id)).limit(400);
  const bySession = new Map<string, typeof rows>();
  for (const row of rows.reverse()) {
    const messages = bySession.get(row.sessionId) || [];
    messages.push(row);
    bySession.set(row.sessionId, messages);
  }
  const conversations = [...bySession.entries()]
    .map(([sessionId, messages]) => ({
      sessionId,
      messages: messages.slice(-40),
      updatedAt: messages.at(-1)?.createdAt || '',
      unread: messages.filter((message) => message.role === 'you' && message.adminRead === 0).length,
    }))
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  return Response.json({ conversations });
}

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  if (!(await requireAdmin())) return jsonError('Unauthorized.', 401);
  if (!rateLimit(request, 'admin-chat-reply', 30)) return jsonError('Please pause before sending another reply.', 429);
  const parsed = z.object({ sessionId: z.string().regex(/^[a-zA-Z0-9_-]{8,64}$/), message: z.string().trim().min(1).max(1000), lang: z.enum(['en', 'ta']).optional() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('Enter a short reply for a valid conversation.');
  await ensureDb();
  const timestamp = new Date().toISOString();
  const content = cleanText(parsed.data.message, 1000);
  const inserted = await db.insert(chatMessages).values({
    sessionId: parsed.data.sessionId,
    role: 'bot',
    content,
    topic: 'admin-reply',
    source: 'admin',
    lang: parsed.data.lang || 'en',
    adminRead: 1,
    createdAt: timestamp,
  }).returning({ id: chatMessages.id });
  await db.update(chatMessages).set({ adminRead: 1 }).where(eq(chatMessages.sessionId, parsed.data.sessionId));
  return Response.json({ id: inserted[0]?.id || 0, createdAt: timestamp });
}

export async function PATCH(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  if (!(await requireAdmin())) return jsonError('Unauthorized.', 401);
  const parsed = z.object({ sessionId: z.string().regex(/^[a-zA-Z0-9_-]{8,64}$/) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('Conversation is invalid.');
  await ensureDb();
  await db.update(chatMessages).set({ adminRead: 1 }).where(eq(chatMessages.sessionId, parsed.data.sessionId));
  return Response.json({ ok: true });
}
