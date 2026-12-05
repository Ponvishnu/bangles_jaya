# Jaya Bridal Bangles

A mobile-first storefront and studio portal built with Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, Drizzle ORM, and libSQL. It is ready to run locally with a file-backed database and can be deployed to Vercel with Turso and Vercel Blob.

## Run locally

Requirements: Node.js 22 LTS and npm.

```powershell
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The first request creates `data/local.db` and inserts the sample catalog, FAQs, reviews, studio settings, and class lessons. The database persists across local restarts. Checkout uses the clearly marked demo-payment flow until Razorpay credentials are configured.

This workspace already has an ignored, machine-local `.env.local` with a generated starter password; open that file to retrieve it or replace it with your own. Then open `/admin/login`. For a fresh clone, create `.env.local` from `.env.example`, set `ADMIN_PASSWORD` and `SESSION_SECRET`, and restart the server. The local password and secret are never included in the public site or Git. Use new production values for a live site.

```powershell
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

## What is included

- Customer pages for the home page, bangles, hair accessories, product customization, custom requests, reviews, free class, cart, checkout, order confirmation, about, contact, and FAQs.
- English/Tamil language switching, mobile navigation, saved cart, product filters, size and design options, quantity and price estimates, WhatsApp links, and a FAQ/product/class help widget.
- Server-side checkout validation and price calculation. Demo orders are never marked paid. Razorpay payment creation, signature verification, and webhook handling are enabled when its credentials are configured.
- Student signup and login, lesson progress, a downloadable materials checklist, and an admin-editable lesson list.
- Protected admin pages for orders, products, storefront settings, FAQs, reviews, and lessons. Orders can be searched and exported as CSV.
- A customer order lookup at `/track-order`, a customer summary in admin, and an owner guide at `/studio-guide`.
- Admin uploads for the home banner and product photos. Store content also edits customization choices and the live class title, start time, and HTTPS meeting link. Students can join the configured Meet/Zoom link during its access window after signing in. Class lessons accept an MP4/WebM upload or hosted video URL; Vercel Blob is used for larger hosted video files.
- Local image uploads in development and Vercel Blob storage when `BLOB_READ_WRITE_TOKEN` is set.
- SEO metadata, sitemap, robots rules, LocalBusiness structured data, security headers, and styled error/not-found pages.

The included catalog and review text are sample content and are marked as demo. Replace sample product data, prices, reviews, contact details, lesson links, and policies before advertising the site. The admin portal edits product data, selected home/about/contact settings, FAQs, reviews, and lessons; fixed interface copy is currently maintained in the app source.

## Project commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Type-check, then build for production |
| `npm start` | Serve a production build locally |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript without emitting files |
| `npm run db:migrate` | Create the database tables if missing |
| `npm run seed` | Initialize and seed an empty database |
| `npm run deploy:check` | Check required environment values and database connectivity |
| `npm run test:e2e` | Run Playwright responsive and customer/admin journeys |

The production build script runs `tsc --noEmit` before `next build`. Next's own duplicate type-check step is disabled in `next.config.mjs` because this workspace's process sandbox blocks Next's child-process checker; the explicit check remains mandatory in `npm run build` and Vercel uses that script.

## Admin and business settings

Set `ADMIN_PASSWORD` and a random `SESSION_SECRET` of at least 32 characters in `.env.local` for local use or in your hosting provider's private environment settings for production. The production server refuses to start with missing or weak values. Generate a secret with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Set `OWNER_WHATSAPP` to the country code plus number, digits only (for example, `919876543210`), and set `OWNER_EMAIL`. These values supply the WhatsApp and email contact links and the initial database settings. Change them before the first database initialization, or update the values in the admin portal afterwards. `NEXT_PUBLIC_SITE_URL` should be the canonical public URL in production.

To remove sample reviews, use the Reviews tab in admin. For each sample product, either replace its details and uncheck **Mark as demo product / sample price**, or delete it. Add only genuine customer feedback that you have permission to publish. There are no preloaded customer orders or student accounts.

## Environment variables

See `.env.example` for the complete list. `DATABASE_URL=file:./data/local.db` is the local default. Hosted Vercel deployments should use a Turso `libsql://` URL and `DATABASE_AUTH_TOKEN`. Image uploads on serverless hosting require `BLOB_READ_WRITE_TOKEN` so files do not rely on temporary local disk. `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` enable payments; leave both blank for the demo flow. `RESEND_API_KEY` enables owner email notifications; without it, the site provides a prefilled email link. Automated WhatsApp messaging requires WhatsApp Business API credentials; the working fallback is a prefilled `wa.me` link.

For the complete Vercel, Turso, Blob, Razorpay, domain, backup, and launch steps, follow [DEPLOY.md](./DEPLOY.md).

## Assumptions

- Prices are stored as whole Indian rupees; payment requests are converted to paise for Razorpay.
- Sample product prices, stock, reviews, and course descriptions are demonstration data and need owner review before launch.
- Custom requests are inquiries; the studio confirms final design, price, and delivery timing before payment.
- Delivery availability and charges are confirmed with the customer rather than estimated from a shipping provider.
- The initial language switch and core navigation support English and Tamil; some longer product descriptions and fixed interface copy remain English until edited or translated.
- The admin login uses one owner password configured through the environment. Student accounts are separate and stored with bcrypt password hashes.
- Next.js 16.4.6 is used instead of the prompt's Next.js 14 because Next.js 14 is out of support. The app uses the current Next.js proxy convention and async request APIs.

## Checks and known verification limits

`npm run lint`, `npm run typecheck`, and `npm run build` are the local static checks. Playwright suites are provided for 375px, 768px, and 1440px widths, both languages, and the main shopper/student/admin flows. Browser binaries must be installed with `npx playwright install chromium` before those suites can run. Production Lighthouse scores and a live payment/webhook flow need to be measured against a deployed site with real integrations and owner content; they are not claimed by this repository setup alone.
