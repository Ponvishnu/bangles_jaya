# Deploy Jaya Bridal Bangles

This guide uses Vercel for the Next.js app, Turso for persistent SQLite-compatible data, and Vercel Blob for uploaded product/custom-order images. Vercel serverless local disk is not a durable database or upload store, so configure Turso and Blob before launch.

## 1. Prepare the repository

1. Create a private GitHub repository and push this project, including `package-lock.json` and `.env.example`.
2. Do not commit `.env.local`, `.env`, database files, upload files, API keys, or passwords. They are excluded by `.gitignore`.
3. Replace the sample catalog, demo reviews, studio contact details, policies, and lesson videos before launch. Development seeds sample data; production does not seed demo content automatically.
4. The app uses Next.js 16.4.6 because Next.js 14 is no longer supported. Use Node.js 22.x for local deployment commands.

## 2. Create and initialize Turso

1. Create a Turso account and install the Turso CLI using the current official installation guide.
2. Create a database in a region close to the business and note its database URL. It will look like `libsql://<database-name>-<organization>.turso.io`.
3. Create an application token and keep it private.
4. On a trusted local machine, set these variables in the current PowerShell session (replace the sample values):

   ```powershell
   $env:DATABASE_URL = 'libsql://<database-name>-<organization>.turso.io'
   $env:DATABASE_AUTH_TOKEN = '<Turso application token>'
   npm run db:migrate
   npm run seed
   ```

   The migration creates tables if absent; seeding fills empty catalog/content tables with clearly labelled samples. Keep the sample catalog out of the live storefront until you replace or remove it in admin.

## 3. Create the Vercel project and Blob store

1. Import the GitHub repository in Vercel and keep the detected Next.js framework settings. The build command is `npm run build`.
2. In the Vercel project, create a Blob store and copy its read/write token. Keep the token private.
3. Add these environment variables to Vercel's **Production** environment. Add them to Preview too if you want preview deployments to use the same integrations. Avoid sharing live credentials with untrusted preview branches.

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Turso `libsql://` URL. Do not use `file:./data/local.db` on Vercel. |
| `DATABASE_AUTH_TOKEN` | Yes | Turso application token. |
| `SESSION_SECRET` | Yes | Random secret, at least 32 characters. Generate a new value; do not reuse the example. |
| `ADMIN_PASSWORD` | Yes | Strong, unique owner password; 14+ characters with mixed character types. |
| `BLOB_READ_WRITE_TOKEN` | Yes for persistent uploads | Token for the Vercel Blob store. Without it uploads fall back to temporary server disk. |
| `OWNER_WHATSAPP` | Yes for WhatsApp contact | Country code and phone number, digits only, e.g. `919876543210`. Replace the example number. |
| `OWNER_EMAIL` | Yes for contact and notifications | Owner inbox. |
| `NEXT_PUBLIC_OWNER_WHATSAPP` | Recommended | Same digits-only number used for public WhatsApp buttons. |
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical HTTPS URL, e.g. `https://www.example.com`. Update after choosing your domain. |
| `RAZORPAY_KEY_ID` | Optional | Razorpay key ID. Use test keys until the webhook and order flow are verified. |
| `RAZORPAY_KEY_SECRET` | Optional | Matching Razorpay API secret. If either Razorpay key is set, set both. |
| `RAZORPAY_WEBHOOK_SECRET` | Required with Razorpay | Separate signing secret configured for the webhook endpoint. It is not the Razorpay API key secret. |
| `RESEND_API_KEY` | Optional | Resend API key for automatic owner order email. |
| `RESEND_FROM_EMAIL` | Required with Resend | Sender address on a domain verified in Resend, for example `Jaya Bridal Bangles <orders@your-domain.in>`. |

4. Save the variables and redeploy after any change. Local development can use demo checkout; production readiness checks require Razorpay test/live keys and its separate webhook secret. Admin lesson videos use authenticated Vercel Blob client uploads and support MP4/WebM files up to 150 MB. Product and custom order reference images use persistent Blob storage in production.

## 4. Deploy and verify

1. Deploy from Vercel and wait for the deployment to finish.
2. Open the deployed URL and check the home page, product listing, product customizer, cart, checkout, FAQs, class signup/login, and `/admin/login`.
3. Sign in to `/admin/login` with `ADMIN_PASSWORD`. Replace sample products/prices, delete demo reviews, and enter the verified business contact details. Use **Edit store policies** for privacy, terms, delivery, returns, and custom-order terms. Add and preview the class video content.
4. Submit a custom order with an image and confirm it appears in admin. Confirm the image URL is a Vercel Blob URL.
5. Place a low-risk test order. Until Razorpay keys are configured, the confirmation page must say it was a demo and not paid.
6. Run `npm run deploy:check -- --production` from a trusted local terminal with the production environment values available. It checks persistent database/storage configuration, payment integration settings, business contacts, non-demo catalog/reviews, video lessons, policy text, and database connectivity. It creates missing tables but does not seed sample data in production mode.
7. Check the browser console and the Vercel function logs for errors. Run the Playwright suites and Lighthouse against the actual deployment before advertising it.

## 5. Connect a domain and HTTPS

1. Add your domain in Vercel project settings.
2. Apply the exact DNS records Vercel shows at your domain registrar.
3. Wait for Vercel to verify the records and issue the HTTPS certificate.
4. Set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS address, redeploy, and verify redirects and the sitemap at `/sitemap.xml`.

## 6. Configure Razorpay

1. Add Razorpay **test** key ID and secret in Vercel, then redeploy.
2. In Razorpay, register the webhook URL `https://<your-domain>/api/payments/webhook` and subscribe to `payment.captured` and `payment.failed`. Store its separate webhook signing secret in `RAZORPAY_WEBHOOK_SECRET`.
3. Complete a test payment and verify the order is marked verified only after signature verification/webhook processing. Check the Razorpay reference in admin.
4. After the business account is approved and the test flow is checked, replace the test keys with live keys and verify a low-value live payment. Never place keys in source code or `NEXT_PUBLIC_` variables.

## 7. Set WhatsApp and email

- Set `OWNER_WHATSAPP`, `NEXT_PUBLIC_OWNER_WHATSAPP`, and `OWNER_EMAIL` to the real contact details. Keep the WhatsApp value digits-only with country code.
- To send automatic order email, verify a sending domain in Resend, then set `RESEND_API_KEY` and `RESEND_FROM_EMAIL`. The application uses that verified sender and the configured owner inbox.
- Automatic WhatsApp messages need WhatsApp Business API credentials and a server-side integration. This project uses a working prefilled `wa.me` link as the fallback; it does not send messages automatically.

## 8. Replace demo data and secure the admin

- In admin, edit products and uncheck **Mark as demo product / sample price** only after setting real product details and prices. Delete samples you do not sell.
- Delete demo reviews and add only customer reviews you have permission to publish.
- Replace studio policies and class lesson details/links. Confirm product and custom-order image uploads use Blob. Public reference uploads are limited to 5 MiB per image and five uploads per IP per hour; product/banner image uploads require an admin session.
- Rotate the admin password and `SESSION_SECRET` if either was exposed. Use unique secrets across production and previews.
- Demo products and reviews are seeded only in development when their tables are empty. Production startup creates the schema but does not insert examples.

## Inventory, policies, and browser checks

- Product stock is reserved atomically when an order is created. A demo completion, payment failure, shopper cancellation, or admin cancellation releases a pending reservation once. Paid orders are not restocked automatically; process any refund separately.
- `/bangles` includes shopper text search for product names, descriptions, colors, materials, and occasions.
- Public policy pages are `/policies/privacy`, `/policies/terms`, `/policies/returns`, and `/policies/delivery`. Empty policy fields display a setup notice; the production check requires owner-approved policy text.
- Run `npm run typecheck`, `npm run test:e2e`, and `npm run test:responsive`. The responsive suite checks 375, 768, and 1440 px in English and Tamil; the browser journeys cover catalog search, stock reservation/release, demo checkout, student progress, and admin product CRUD.

## 9. Backups and updates

- Use Turso's current backup/export facilities and keep a separate, access-controlled copy of important order data. Test a restore procedure periodically.
- Keep a copy of original product images and lesson materials outside the deployment.
- Update dependencies regularly, run lint/typecheck/build and browser journeys, then deploy a preview before promoting to production.
- Back up before schema or data changes. `db:migrate` currently creates missing tables; it does not provide versioned schema migrations or alter existing columns.

## Plans and alternatives

Vercel's Hobby plan is intended for personal, non-commercial use; a commercial business site may need a paid Vercel plan. Check the current plan terms and limits before launch. [Vercel Hobby plan](https://vercel.com/docs/plans/hobby).

Free hosting is not necessarily free commercial hosting or a durable database. Cloudflare Pages has a free plan with platform limits, and this Next.js app would require checking Cloudflare's current Next.js/OpenNext adapter and database/storage setup before switching. Render offers a free tier, but its free web services use an ephemeral filesystem and sleep when idle; production persistence needs a paid persistent disk or external database. See the current [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/) and [Render free service details](https://render.com/docs/free). Keep Turso and Blob or equivalent persistent services whichever host you choose.
