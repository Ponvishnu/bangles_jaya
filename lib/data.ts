import { ensureDb, db } from './db';
import { products, faqs, reviews, lessons, settings, orders } from './db/schema';
import { asc, desc, eq } from 'drizzle-orm';

export async function getProducts() {
  await ensureDb();
  return db.select().from(products).orderBy(desc(products.featured), asc(products.name));
}

export async function getProduct(slug: string) {
  await ensureDb();
  return (await db.select().from(products).where(eq(products.slug, slug)).limit(1))[0] || null;
}

export async function getFaqs() {
  await ensureDb();
  return db.select().from(faqs).orderBy(asc(faqs.id));
}

export async function getReviews() {
  await ensureDb();
  return db.select().from(reviews).where(eq(reviews.isDemo, 0)).orderBy(desc(reviews.id));
}

export async function getLessons() {
  await ensureDb();
  return db.select().from(lessons).orderBy(asc(lessons.order));
}

export async function getSettings() {
  await ensureDb();
  const rows = await db.select().from(settings);
  const values = Object.fromEntries(
    rows.filter((row) => row.key !== 'adminPasswordHash').map((row) => [row.key, row.value])
  ) as Record<string, string>;
  if (values.ownerWhatsapp === '919876543210') values.ownerWhatsapp = '';
  if (values.ownerEmail?.endsWith('@jayabangles.example')) values.ownerEmail = '';
  return values;
}

export async function getOrders() {
  await ensureDb();
  return db.select().from(orders).orderBy(desc(orders.createdAt));
}
