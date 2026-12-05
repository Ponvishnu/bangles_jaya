import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const databaseUrl = process.env.DATABASE_URL || 'file:./data/local.db';
if (databaseUrl.startsWith('file:')) mkdirSync(path.resolve(process.cwd(), 'data'), { recursive: true });
export const client = createClient({ url: databaseUrl, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
export const db = drizzle(client, { schema });
let ready: Promise<void> | undefined;
export function ensureDb() {
  ready ||= (async () => {
    await client.batch([
      `CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, category TEXT NOT NULL, occasion TEXT NOT NULL, color TEXT NOT NULL, material TEXT NOT NULL, price INTEGER NOT NULL, stock INTEGER NOT NULL DEFAULT 0, image TEXT NOT NULL, description TEXT NOT NULL, featured INTEGER NOT NULL DEFAULT 0, is_demo INTEGER NOT NULL DEFAULT 1, options TEXT NOT NULL DEFAULT '{}', updated_at TEXT NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, address TEXT NOT NULL, items TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '', total INTEGER NOT NULL, discount INTEGER NOT NULL DEFAULT 0, payment_method TEXT NOT NULL, payment_status TEXT NOT NULL, payment_reference TEXT NOT NULL DEFAULT '', gateway_order_id TEXT NOT NULL DEFAULT '', stock_released INTEGER NOT NULL DEFAULT 0, delivery_status TEXT NOT NULL DEFAULT 'New', requested_delivery TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS students (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password_hash TEXT NOT NULL, progress TEXT NOT NULL DEFAULT '[]', subscription_until TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS lessons (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, description TEXT NOT NULL, video_url TEXT NOT NULL DEFAULT '', material_url TEXT NOT NULL DEFAULT '', "order" INTEGER NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS faqs (id INTEGER PRIMARY KEY AUTOINCREMENT, question TEXT NOT NULL, answer TEXT NOT NULL, category TEXT NOT NULL, question_ta TEXT NOT NULL DEFAULT '', answer_ta TEXT NOT NULL DEFAULT '')`,
      `CREATE TABLE IF NOT EXISTS reviews (id INTEGER PRIMARY KEY AUTOINCREMENT, author TEXT NOT NULL, rating INTEGER NOT NULL, text TEXT NOT NULL, is_demo INTEGER NOT NULL DEFAULT 1)`,
      `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS upload_quotas (key TEXT PRIMARY KEY, window_started_at INTEGER NOT NULL, count INTEGER NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS ai_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, question TEXT NOT NULL, topic TEXT NOT NULL DEFAULT 'general', lang TEXT NOT NULL DEFAULT 'en', source TEXT NOT NULL DEFAULT 'studio-db', created_at TEXT NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS image_sequences (id INTEGER PRIMARY KEY AUTOINCREMENT, section_key TEXT NOT NULL UNIQUE, title TEXT NOT NULL, frames_json TEXT NOT NULL DEFAULT '[]', published INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS chat_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id TEXT NOT NULL, role TEXT NOT NULL, content TEXT NOT NULL, topic TEXT NOT NULL DEFAULT 'general', source TEXT NOT NULL DEFAULT 'studio-db', lang TEXT NOT NULL DEFAULT 'en', admin_read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS collection_themes (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, name_ta TEXT NOT NULL DEFAULT '', subtitle TEXT NOT NULL DEFAULT '', subtitle_ta TEXT NOT NULL DEFAULT '', primary_color TEXT NOT NULL DEFAULT '#7A1838', secondary_color TEXT NOT NULL DEFAULT '#F7F0E5', accent_color TEXT NOT NULL DEFAULT '#D6AE63', background TEXT NOT NULL DEFAULT '', banner_image TEXT NOT NULL DEFAULT '', video_url TEXT NOT NULL DEFAULT '', typography TEXT NOT NULL DEFAULT 'serif-editorial', effect TEXT NOT NULL DEFAULT 'gold-shimmer', sort_order INTEGER NOT NULL DEFAULT 1, published INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL)`
    ], 'write');
    const orderColumns = await client.execute('PRAGMA table_info(orders)');
    if (!orderColumns.rows.some(row => row.name === 'gateway_order_id')) await client.execute("ALTER TABLE orders ADD COLUMN gateway_order_id TEXT NOT NULL DEFAULT ''");
    if (!orderColumns.rows.some(row => row.name === 'requested_delivery')) await client.execute("ALTER TABLE orders ADD COLUMN requested_delivery TEXT NOT NULL DEFAULT ''");
    if (!orderColumns.rows.some(row => row.name === 'stock_released')) {
      // Existing orders predate inventory reservation, so they must never release stock retroactively.
      await client.execute('ALTER TABLE orders ADD COLUMN stock_released INTEGER NOT NULL DEFAULT 1');
    }
    const studentColumns = await client.execute('PRAGMA table_info(students)');
    if (!studentColumns.rows.some(row => row.name === 'subscription_until')) await client.execute("ALTER TABLE students ADD COLUMN subscription_until TEXT NOT NULL DEFAULT ''");
    const chatColumns = await client.execute('PRAGMA table_info(chat_messages)');
    if (!chatColumns.rows.some(row => row.name === 'admin_read')) await client.execute("ALTER TABLE chat_messages ADD COLUMN admin_read INTEGER NOT NULL DEFAULT 0");
    if (process.env.NODE_ENV !== 'production' && !process.argv.includes('--production')) await seedDb();
  })();
  return ready;
}

export async function seedDb() {
  const rowCount=async(table:'products'|'faqs'|'lessons'|'reviews'|'settings')=>{const r=await client.execute(`SELECT COUNT(*) AS count FROM ${table}`);return Number(r.rows[0]?.count||0)};
  if (await rowCount('products') === 0) {
    const catalog = [
      ['Temple Bloom Bridal Set','Bangles','Bridal','Ruby','Gold finish',4890,'Hand-finished temple motifs with ruby-toned stones. Made for your wedding morning.',1],
      ['Rose Silk Stack','Bangles','Festive','Rose','Silk thread',1850,'A soft rose and antique-gold combination for celebrations and gifting.',1],
      ['Mango Motif Pair','Bangles','Bridal','Green','Gold finish',2650,'Classic mango motifs with deep green accents and a comfortable inner finish.',1],
      ['Kemp Heritage Set','Bangles','Bridal','Red','Kemp stone',5200,'A statement set inspired by heirloom South Indian bridal jewellery.',1],
      ['Moonlight Daily Pair','Bangles','Daily','Ivory','Pearl',990,'Lightweight pearl detail designed to bring a little occasion to everyday wear.',0],
      ['Antique Gold Kada','Bangles','Gifting','Gold','Antique finish',2150,'A versatile handcrafted kada with engraved floral details.',1],
      ['Lotus Hair Pins','Hair Accessories','Bridal','Pink','Kemp stone',1290,'A pair of lotus-inspired hair pins for a bun, braid, or half-up style.',1],
      ['Jasmine Pearl Comb','Hair Accessories','Festive','Ivory','Pearl',1650,'Pearl and gold-tone comb that sits beautifully with jasmine or flowers.',1],
      ['Temple Hair Vanki','Hair Accessories','Bridal','Gold','Gold finish',2350,'An ornate hair accessory with temple-inspired detailing.',0],
      ['Festive Silk Pair','Bangles','Festive','Maroon','Silk thread',1490,'Rich maroon silk thread and tiny gold details, wrapped by hand.',0],
      ['Bridal Garden Set','Bangles','Bridal','Multicolor','Custom mix',6250,'A colorful bridal set, made to coordinate with your saree and ceremony.',1],
      ['Tiny Gifting Stack','Bangles','Gifting','Pink','Mixed materials',1190,'A thoughtful, adjustable gift set packed ready to give.',0]
    ] as const;
    for (let i=0;i<catalog.length;i++) {
      const p=catalog[i];
      await client.execute({sql:'INSERT INTO products (slug,name,category,occasion,color,material,price,stock,image,description,featured,options,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',args:[p[0].toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,''),p[0],p[1],p[2],p[3],p[4],p[5],10,`/products/product-${(i%6)+1}.svg`,p[6],p[7],JSON.stringify({colors:['Ruby','Rose','Green','Gold','Ivory'],sizes:['2.2','2.4','2.6','2.8'],designs:['Classic','Temple','Floral'],stones:['None','Kemp','Pearl'] }),new Date().toISOString()]});
    }
  }
  if (await rowCount('faqs') === 0) for (const [q,a,c,qt,at] of [
    ['How do I choose my bangle size?','Measure the widest part of your hand, then compare it with our size guide. If you are unsure, message us and we will help.','Orders','வளையல் அளவை எப்படி தேர்வு செய்வது?','உங்கள் கையின் அகலமான பகுதியை அளந்து, அளவு வழிகாட்டியுடன் ஒப்பிடுங்கள். உறுதியாகத் தெரியவில்லை என்றால் எங்களுக்கு செய்தி அனுப்புங்கள்.'],
    ['Can you match my saree or blouse?','Yes. Share a clear reference photo and your preferred budget in the custom order form. We will confirm the design before making it.','Custom orders','உங்கள் சேலை அல்லது ரவிக்கையுடன் பொருத்த முடியுமா?','ஆம். தனிப்பயன் ஆர்டர் படிவத்தில் தெளிவான புகைப்படத்தையும் பட்ஜெட்டையும் பகிருங்கள். தயாரிப்பதற்கு முன் வடிவத்தை உறுதிப்படுத்துவோம்.'],
    ['How long does a custom order take?','Timing depends on the design and current workload. Add your event date to your request and we will confirm what is possible.','Delivery','தனிப்பயன் ஆர்டருக்கு எவ்வளவு நேரம் ஆகும்?','வடிவம் மற்றும் தற்போதைய வேலைப்பளுவைப் பொறுத்து நேரம் மாறும். நிகழ்வு தேதியைச் சேருங்கள்; சாத்தியமான நேரத்தை உறுதிப்படுத்துவோம்.'],
    ['Do you ship across India?','Delivery options and charges are confirmed with your order. Please share your PIN code at checkout.','Delivery','இந்தியா முழுவதும் அனுப்புகிறீர்களா?','டெலிவரி வசதியும் கட்டணமும் ஆர்டருடன் உறுதிப்படுத்தப்படும். செக் அவுட்டில் உங்கள் PIN குறியீட்டைப் பகிருங்கள்.'],
    ['What is included in the free class?','The free silk-thread bangle class includes a guided lesson list and downloadable materials in your student dashboard.','Class','இலவச வகுப்பில் என்ன உள்ளது?','இலவச பட்டு நூல் வளையல் வகுப்பில் படிப்படியான பாடங்களும் பதிவிறக்கக் கூடிய பொருள் பட்டியலும் உள்ளன.'],
    ['How do I contact Jaya Bridal Bangles?','Use the WhatsApp button or send a note through the contact page. We will reply as soon as we can.','Contact','ஜயா பிரைடல் பேங்கிள்ஸை எப்படித் தொடர்புகொள்வது?','வாட்ஸ்அப் பொத்தானைப் பயன்படுத்துங்கள் அல்லது தொடர்புப் பக்கத்தில் செய்தி அனுப்புங்கள். விரைவில் பதிலளிப்போம்.']
  ]) await client.execute({sql:'INSERT INTO faqs (question,answer,category,question_ta,answer_ta) VALUES (?,?,?,?,?)',args:[q,a,c,qt,at]});
  if (await rowCount('lessons') === 0) for (const [i,[t,d]] of [
    ['Welcome & your toolkit','Meet your materials and prepare a tidy, comfortable workspace.'],
    ['Choosing silk thread','Learn how to select thread colors and prepare them for wrapping.'],
    ['Wrap the bangle base','Follow the core wrapping technique at an easy pace.'],
    ['Finishing touches','Add embellishments and finish the ends neatly.']].entries()) await client.execute({sql:'INSERT INTO lessons (title,description,video_url,material_url,"order") VALUES (?,?,?,?,?)',args:[t,d,'','',i+1]});
  if(await rowCount('reviews')===0) for(const [author,rating,text] of [['Demo customer',5,'The colors were lovely and the finishing felt thoughtful.'],['Demo customer',5,'I could share my outfit colors and get a coordinated set.'],['Demo student',5,'The class steps were easy to follow at home.']]) await client.execute({sql:'INSERT INTO reviews (author,rating,text,is_demo) VALUES (?,?,?,1)',args:[author,rating,text]});
  if(await rowCount('settings')===0) for(const [key,value] of Object.entries({
    businessName:'Jaya Bridal Bangles', ownerWhatsapp:process.env.OWNER_WHATSAPP||'', ownerEmail:process.env.OWNER_EMAIL||'', classSubscriptionPrice:'',
    heroTitle:'A little tradition, made just for you', heroSubtitle:'Handcrafted bridal bangles and hair adornments, thoughtfully made in South India.',
    classSubscriptionDays:'30', aboutHeadline:'Tradition, made personal.', aboutCopy:'Jaya Bridal Bangles is a small South Indian studio creating handmade adornments for the moments you carry with you. A color from your saree, a motif that reminds you of home, or a tiny detail that makes the piece feel like yours — every design starts with listening.',
    deliveryPolicy:'', customPolicy:'', privacyPolicy:'', termsPolicy:'', returnsPolicy:''
  })) await client.execute({sql:'INSERT INTO settings (key,value) VALUES (?,?)',args:[key,value]});
}
