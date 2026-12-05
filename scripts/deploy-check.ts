import './load-env';
import { ensureDb } from '../lib/db';
import { createClient } from '@libsql/client';

async function main() {
  const production = process.argv.includes('--production') || process.env.NODE_ENV === 'production';
  const required = ['DATABASE_URL', 'SESSION_SECRET'];
  if (production)
    required.push(
      'DATABASE_AUTH_TOKEN',
      'BLOB_READ_WRITE_TOKEN',
      'OWNER_WHATSAPP',
      'OWNER_EMAIL',
      'NEXT_PUBLIC_SITE_URL',
      'RAZORPAY_KEY_ID',
      'RAZORPAY_KEY_SECRET',
      'RAZORPAY_WEBHOOK_SECRET'
    );
  const missing = required.filter((key) => !process.env[key]?.trim());
  if (!process.env.ADMIN_PASSWORD?.trim() && !process.env.ADMIN_PASSWORD_HASH?.trim()) {
    missing.push('ADMIN_PASSWORD (or ADMIN_PASSWORD_HASH)');
  }
  if (missing.length) {
    throw new Error(
      `Missing required ${production ? 'production ' : ''}environment variables: ${missing.join(', ')}`
    );
  }

  const databaseUrl = process.env.DATABASE_URL!;
  if (production && databaseUrl.startsWith('file:'))
    throw new Error('Production DATABASE_URL must use persistent remote Turso storage, not a local file.');
  if (production && !databaseUrl.startsWith('libsql://') && !databaseUrl.startsWith('https://'))
    throw new Error('Production DATABASE_URL must be a Turso libsql:// or https:// URL.');
  if (
    production &&
    (process.env.SESSION_SECRET!.length < 32 ||
      /change-this|replace-with|example|development/i.test(process.env.SESSION_SECRET!))
  )
    throw new Error('Production SESSION_SECRET must be a unique random value of at least 32 characters.');
  if (
    production &&
    process.env.ADMIN_PASSWORD &&
    (process.env.ADMIN_PASSWORD.length < 14 ||
      /change-this|password|secret|example/i.test(process.env.ADMIN_PASSWORD))
  )
    throw new Error('Production ADMIN_PASSWORD must be unique and at least 14 characters.');
  if (Boolean(process.env.RAZORPAY_KEY_ID) !== Boolean(process.env.RAZORPAY_KEY_SECRET))
    throw new Error('Set both Razorpay key variables, or leave both empty.');
  if (Boolean(process.env.RESEND_API_KEY) !== Boolean(process.env.RESEND_FROM_EMAIL))
    throw new Error('Set both RESEND_API_KEY and RESEND_FROM_EMAIL, or leave both empty.');
  if (
    production &&
    (!/^\d{8,15}$/.test(process.env.OWNER_WHATSAPP!) || process.env.OWNER_EMAIL!.includes('.example'))
  )
    throw new Error('Set the real studio WhatsApp number and owner email before production.');
  if (production && !/^https:\/\//.test(process.env.NEXT_PUBLIC_SITE_URL!))
    throw new Error('Production NEXT_PUBLIC_SITE_URL must use HTTPS.');
  if (production && Boolean(process.env.RAZORPAY_KEY_ID) && !process.env.RAZORPAY_WEBHOOK_SECRET?.trim())
    throw new Error('Configure the separate Razorpay webhook signing secret before production.');

  const client = createClient({ url: databaseUrl, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  try {
    await client.execute('SELECT 1');
    await ensureDb();
    if (production) {
      const [products, demoProducts, demoReviews, lessons, missingVideos, settings] = await Promise.all([
        client.execute('SELECT COUNT(*) AS count FROM products'),
        client.execute('SELECT COUNT(*) AS count FROM products WHERE is_demo != 0'),
        client.execute('SELECT COUNT(*) AS count FROM reviews WHERE is_demo != 0'),
        client.execute('SELECT COUNT(*) AS count FROM lessons'),
        client.execute("SELECT COUNT(*) AS count FROM lessons WHERE trim(video_url) = ''"),
        client.execute('SELECT key, value FROM settings'),
      ]);
      const content = Object.fromEntries(settings.rows.map((row) => [String(row.key), String(row.value)]));
      const emptyPolicies = ['privacyPolicy', 'termsPolicy', 'returnsPolicy', 'deliveryPolicy'].filter(
        (key) => !content[key]?.trim()
      );
      const incomplete = [
        Number(products.rows[0]?.count || 0) < 1 && 'catalog',
        Number(demoProducts.rows[0]?.count || 0) > 0 && 'sample products/prices',
        Number(demoReviews.rows[0]?.count || 0) > 0 && 'sample reviews',
        Number(lessons.rows[0]?.count || 0) < 1 && 'class lessons',
        Number(missingVideos.rows[0]?.count || 0) > 0 && 'lesson video URLs',
        !content.ownerWhatsapp?.trim() && 'store WhatsApp contact',
        !content.ownerEmail?.trim() && 'store email contact',
        emptyPolicies.length > 0 && `policies (${emptyPolicies.join(', ')})`,
      ].filter(Boolean);
      if (incomplete.length)
        throw new Error(
          `Production content is not ready: ${incomplete.join('; ')}. Update the private admin portal and rerun this check.`
        );
    }
    console.log(`Database connection: OK (${databaseUrl.replace(/:\/\/([^/@]+)@/, '://***@')})`);
    console.log(
      production
        ? 'Production settings and persistent storage: OK.'
        : 'Required local environment values and database connection: OK.'
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Database check failed: ${message}`);
  } finally {
    client.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
