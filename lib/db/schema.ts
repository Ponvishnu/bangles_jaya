import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const products = sqliteTable('products', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  occasion: text('occasion').notNull(),
  color: text('color').notNull(),
  material: text('material').notNull(),
  price: integer('price').notNull(),
  stock: integer('stock').notNull().default(0),
  image: text('image').notNull(),
  description: text('description').notNull(),
  featured: integer('featured').notNull().default(0),
  isDemo: integer('is_demo').notNull().default(1),
  options: text('options').notNull().default('{}'),
  updatedAt: text('updated_at').notNull(),
});

export const orders = sqliteTable('orders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  customerName: text('customer_name').notNull(),
  phone: text('phone').notNull(),
  email: text('email').notNull(),
  address: text('address').notNull(),
  items: text('items').notNull(),
  notes: text('notes').notNull().default(''),
  total: integer('total').notNull(),
  discount: integer('discount').notNull().default(0),
  paymentMethod: text('payment_method').notNull(),
  paymentStatus: text('payment_status').notNull(),
  paymentReference: text('payment_reference').notNull().default(''),
  gatewayOrderId: text('gateway_order_id').notNull().default(''),
  stockReleased: integer('stock_released').notNull().default(0),
  deliveryStatus: text('delivery_status').notNull().default('New'),
  requestedDelivery: text('requested_delivery').notNull().default(''),
  createdAt: text('created_at').notNull(),
});

export const students = sqliteTable('students', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  progress: text('progress').notNull().default('[]'),
  subscriptionUntil: text('subscription_until').notNull().default(''),
  createdAt: text('created_at').notNull(),
});

export const lessons = sqliteTable('lessons', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  description: text('description').notNull(),
  videoUrl: text('video_url').notNull().default(''),
  materialUrl: text('material_url').notNull().default(''),
  order: integer('order').notNull(),
});

export const faqs = sqliteTable('faqs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  category: text('category').notNull(),
  questionTa: text('question_ta').notNull().default(''),
  answerTa: text('answer_ta').notNull().default(''),
});

export const reviews = sqliteTable('reviews', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  author: text('author').notNull(),
  rating: integer('rating').notNull(),
  text: text('text').notNull(),
  isDemo: integer('is_demo').notNull().default(1),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export const uploadQuotas = sqliteTable('upload_quotas', {
  key: text('key').primaryKey(),
  windowStartedAt: integer('window_started_at').notNull(),
  count: integer('count').notNull(),
});

export const aiLogs = sqliteTable('ai_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  question: text('question').notNull(),
  topic: text('topic').notNull().default('general'),
  lang: text('lang').notNull().default('en'),
  source: text('source').notNull().default('studio-db'),
  createdAt: text('created_at').notNull(),
});

export const imageSequences = sqliteTable('image_sequences', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  sectionKey: text('section_key').notNull().unique(),
  title: text('title').notNull(),
  framesJson: text('frames_json').notNull().default('[]'),
  published: integer('published').notNull().default(1),
  updatedAt: text('updated_at').notNull(),
});

export const chatMessages = sqliteTable('chat_messages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  sessionId: text('session_id').notNull(),
  role: text('role').notNull(),
  content: text('content').notNull(),
  topic: text('topic').notNull().default('general'),
  source: text('source').notNull().default('studio-db'),
  lang: text('lang').notNull().default('en'),
  adminRead: integer('admin_read').notNull().default(0),
  createdAt: text('created_at').notNull(),
});

export const collectionThemes = sqliteTable('collection_themes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  nameTa: text('name_ta').notNull().default(''),
  subtitle: text('subtitle').notNull().default(''),
  subtitleTa: text('subtitle_ta').notNull().default(''),
  primaryColor: text('primary_color').notNull().default('#7A1838'),
  secondaryColor: text('secondary_color').notNull().default('#F7F0E5'),
  accentColor: text('accent_color').notNull().default('#D6AE63'),
  background: text('background').notNull().default('linear-gradient(145deg, #421323 0%, #7A1838 100%)'),
  bannerImage: text('banner_image').notNull().default('/products/jaya-bangle-gold.webp'),
  videoUrl: text('video_url').notNull().default(''),
  typography: text('typography').notNull().default('serif-editorial'),
  effect: text('effect').notNull().default('gold-shimmer'),
  sortOrder: integer('sort_order').notNull().default(1),
  published: integer('published').notNull().default(1),
  updatedAt: text('updated_at').notNull(),
});
