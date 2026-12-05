# Cloudflare + Supabase production handoff

இந்த கோப்பு live deployment தொடங்குவதற்கு முன் owner செய்ய வேண்டிய பாதுகாப்பான setup checklist ஆகும். API key, password, database URL போன்றவற்றை chat, Git repository, screenshot, அல்லது source code-ல் ஒருபோதும் அனுப்ப வேண்டாம்.

## முதலில் தேர்வு செய்ய வேண்டிய பாதை

இந்த project இப்போது **Next.js + libSQL/Turso + Vercel Blob** பயன்படுத்துகிறது. அதனால் இன்று production-ready ஆக இருக்கும் மிகக் குறைந்த-risk பாதை Vercel + Turso + Vercel Blob.

Cloudflare + Supabase வேண்டுமெனில் முதலில் இந்த migration செய்ய வேண்டும்:

1. libSQL/SQLite Drizzle schema மற்றும் queries-ஐ Supabase PostgreSQL adapter-க்கு மாற்றுதல்.
2. Vercel Blob upload paths-ஐ Cloudflare R2 அல்லது Supabase Storage-க்கு மாற்றுதல்.
3. Next.js 16 app-ஐ Cloudflare Workers adapter (vinext/OpenNext) compatibility test செய்து deploy செய்வது.
4. Test database, preview Worker, payment webhook ஆகியவை pass ஆன பிறகே production domain-ஐ மாற்றுவது.

MongoDB-ஐ இந்த store-க்கு பரிந்துரைக்கவில்லை. Orders, stock reservation, payments, admin filters ஆகியவை relational transactions மீது இயங்குகின்றன; MongoDB என்பது தேவையற்ற முழு database rewrite ஆகும்.

## Recommended production choice

| Concern | Recommended service | Why |
| --- | --- | --- |
| Web app | Cloudflare Workers | Full-stack Next.js needs Workers, not static Pages. |
| Database | Supabase PostgreSQL | Orders, catalog, customer requests and admin data need transactional SQL. |
| Product/reference uploads | Cloudflare R2 | Durable object storage; separate from database. |
| Payments | Razorpay | Existing checkout integration. |
| Transactional email | Resend (optional) | Owner notifications. |
| AI concierge | Gemini or OpenAI (optional) | Existing API already supports either server-side key. |

## What the owner needs to create

### 1. Cloudflare account

1. Create a Cloudflare account and add the business domain only when it is ready.
2. Create a **Workers** project. For this full-stack Next.js application use Workers, not a static Pages export.
3. Create one R2 bucket, for example `jaya-production-media`.
4. Do **not** share a Cloudflare Global API key.
5. Prefer signing in interactively on the owner computer. If a scoped deployment token is necessary, create a short-lived token with only these permissions:
   - Account: Workers Scripts — Edit
   - Account: R2 Storage — Edit (only if R2 migration is approved)
   - Zone: Workers Routes — Edit
   - Zone: DNS — Edit (only when connecting the domain)
   - Zone: Zone — Read
6. Scope the token to the single Cloudflare account and, for zone permissions, the single business domain. Revoke it after deployment or rotate it immediately afterwards.

The Account ID and the Worker project name are safe identifiers; the token is secret. Store the token locally as `CLOUDFLARE_API_TOKEN` only for the deployment session, never in the repository.

### 2. Supabase account

1. Create one Supabase project in the region nearest to the business/customers.
2. Keep the dashboard project reference handy.
3. After the migration is complete, add the PostgreSQL connection string as a deployment secret named `DATABASE_URL`.
4. If Supabase Storage is selected instead of R2, create a private media bucket and provide only the server-side service-role key as a deployment secret. Never put that key in a `NEXT_PUBLIC_` variable.
5. Do not publish the database password, connection string, service-role key, or reset link in chat.

### 3. Existing application secrets

Set these in the host's encrypted secrets UI only after the deployment target exists:

| Secret | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Supabase PostgreSQL connection after migration. |
| `SESSION_SECRET` | Yes | 32+ random characters for admin sessions. |
| `ADMIN_PASSWORD` or `ADMIN_PASSWORD_HASH` | Yes | Private owner portal authentication. |
| `OWNER_WHATSAPP`, `OWNER_EMAIL` | Yes | Store contacts and order follow-up. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Before paid orders | Payment and verified webhook flow. |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Optional | Automatic owner email notifications. |
| `GEMINI_API_KEY` **or** `OPENAI_API_KEY` | Optional | Real generative AI concierge responses. |

`NEXT_PUBLIC_SITE_URL` is not a secret; set it to the final `https://` domain only after the domain resolves.

## Current official plan reference (verify before purchase)

- Cloudflare Workers Free currently lists $0/month, 100,000 requests/day, and 10ms CPU time/request. Workers Paid starts at $5/month and includes 10 million requests/month. See the [official Cloudflare Workers pricing page](https://www.cloudflare.com/plans/developer-platform/).
- Supabase Free currently lists 500MB database, 1GB storage, and pauses inactive projects after one week. Supabase Pro starts at $25/month and includes backups/log retention appropriate for a commercial store. See [official Supabase pricing](https://supabase.com/pricing).
- Domain, Razorpay, email provider, and AI API charges are separate and depend on the selected plan/usage. Do not buy AI credits until the chatbot provider and monthly limit are chosen.

## Deployment sequence once access is ready

1. Approve the Cloudflare + Supabase migration route above.
2. I migrate database and media adapters in a separate test environment.
3. Owner creates the scoped Cloudflare resources and Supabase project; secrets are entered in provider dashboards, not sent in chat.
4. I deploy a preview Worker, run checkout/admin/upload/mobile tests, then owner reviews it.
5. Configure Razorpay webhook only with the preview/production URL.
6. Deploy production Worker, connect the custom domain, set `NEXT_PUBLIC_SITE_URL`, and run the final production checklist.
7. Revoke/rotate any short-lived deployment token.

Cloudflare's current Next.js guidance recommends Workers for full-stack Next.js apps and describes vinext/OpenNext setup. Read the [official Next.js Workers guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/) before migration. Cloudflare also documents encrypted Worker secrets and `wrangler secret put` in its [official secrets guide](https://developers.cloudflare.com/workers/configuration/secrets/).
