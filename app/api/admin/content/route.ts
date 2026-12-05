import { ensureDb, db } from '@/lib/db';
import { settings } from '@/lib/db/schema';
import { getSettings } from '@/lib/data';
import { originAllowed, jsonError } from '@/lib/http';
import { z } from 'zod';

const allowedKeys = [
  'businessName',
  'brandLogo',
  'cornerRibbonEnabled',
  'adminOffers',
  'ownerWhatsapp',
  'ownerEmail',
  'heroTitle',
  'heroSubtitle',
  'heroImage',
  'heroVideo',
  'heroVideoMobile',
  'featuredProductLimit',
  'featuredAutoAdvanceSeconds',
  'bangleVideo',
  'hairpinVideo',
  'aboutHeadline',
  'aboutCopy',
  'deliveryPolicy',
  'customPolicy',
  'privacyPolicy',
  'termsPolicy',
  'returnsPolicy',
  'customizationOptions',
  'classTitle',
  'classStartsAt',
  'classRoomUrl',
  'classSubscriptionPrice',
  'classSubscriptionDays',
  'aiEnabled',
  'aiName',
  'aiNameTa',
  'aiWelcome',
  'aiWelcomeTa',
  'aiSystemPrompt',
  'aiSuggestions',
];

export async function GET() {
  await ensureDb();
  return Response.json(await getSettings());
}

export async function PUT(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  const x = z.record(z.string().max(12000)).safeParse(await request.json().catch(() => null));
  if (!x.success) return jsonError('Content was invalid.');

  if (x.data.adminOffers) {
    try {
      const parsed = JSON.parse(x.data.adminOffers);
      if (
        !Array.isArray(parsed) ||
        parsed.length > 8 ||
        parsed.some(
          (item: any) =>
            !item ||
            typeof item.title !== 'string' ||
            item.title.length > 120 ||
            (item.titleTa !== undefined && typeof item.titleTa !== 'string') ||
            (item.detail !== undefined && typeof item.detail !== 'string') ||
            (item.detailTa !== undefined && typeof item.detailTa !== 'string') ||
            (item.code !== undefined && typeof item.code !== 'string') ||
            (item.href !== undefined && typeof item.href !== 'string')
        )
      ) {
        return jsonError('Admin offers must be a valid JSON list of up to 8 offer items.');
      }
    } catch {
      return jsonError('Admin offers must be valid JSON.');
    }
  }

  const options = x.data.customizationOptions;
  if (options) {
    try {
      const parsed = JSON.parse(options);
      for (const key of ['Color', 'Size', 'Design', 'Embellishments']) {
        if (
          !Array.isArray(parsed[key]) ||
          parsed[key].length > 8 ||
          parsed[key].some((value: unknown) => typeof value !== 'string' || value.length > 32)
        ) {
          return jsonError('Customization options need valid lists of up to eight short values.');
        }
      }
    } catch {
      return jsonError('Customization options must be valid JSON.');
    }
  }

  if (x.data.aiSuggestions) {
    try {
      const parsed = JSON.parse(x.data.aiSuggestions);
      if (
        !Array.isArray(parsed) ||
        parsed.length > 6 ||
        parsed.some(
          (item: any) =>
            !item ||
            typeof item.en !== 'string' ||
            typeof item.ta !== 'string' ||
            typeof item.prompt !== 'string'
        )
      ) {
        return jsonError('AI suggestions must be a JSON array of up to 6 items with en, ta, and prompt.');
      }
    } catch {
      return jsonError('AI suggestions must be valid JSON.');
    }
  }

  if (x.data.classRoomUrl) {
    try {
      if (new URL(x.data.classRoomUrl).protocol !== 'https:') {
        return jsonError('Use a secure HTTPS class room link.');
      }
    } catch {
      return jsonError('Enter a valid class room URL.');
    }
  }

  if (x.data.ownerWhatsapp && !/^\d{8,15}$/.test(x.data.ownerWhatsapp)) {
    return jsonError('WhatsApp must include the country code and contain digits only.');
  }
  if (x.data.ownerEmail && !z.string().email().safeParse(x.data.ownerEmail).success) {
    return jsonError('Enter a valid owner email address.');
  }
  if (
    x.data.featuredProductLimit &&
    (!/^\d+$/.test(x.data.featuredProductLimit) ||
      Number(x.data.featuredProductLimit) < 1 ||
      Number(x.data.featuredProductLimit) > 12)
  ) {
    return jsonError('Featured product count must be between 1 and 12.');
  }
  if (
    x.data.featuredAutoAdvanceSeconds &&
    (!/^\d+$/.test(x.data.featuredAutoAdvanceSeconds) ||
      Number(x.data.featuredAutoAdvanceSeconds) < 4 ||
      Number(x.data.featuredAutoAdvanceSeconds) > 20)
  ) {
    return jsonError('Automatic featured-product change must be between 4 and 20 seconds.');
  }
  if (
    x.data.classSubscriptionPrice &&
    (!/^\d+$/.test(x.data.classSubscriptionPrice) ||
      Number(x.data.classSubscriptionPrice) < 1 ||
      Number(x.data.classSubscriptionPrice) > 100000)
  ) {
    return jsonError('Class subscription price must be a whole rupee amount.');
  }
  if (
    x.data.classSubscriptionDays &&
    (!/^\d+$/.test(x.data.classSubscriptionDays) ||
      Number(x.data.classSubscriptionDays) < 1 ||
      Number(x.data.classSubscriptionDays) > 365)
  ) {
    return jsonError('Subscription duration must be between 1 and 365 days.');
  }

  await ensureDb();
  for (const [key, value] of Object.entries(x.data)) {
    if (!allowedKeys.includes(key)) continue;
    await db
      .insert(settings)
      .values({ key, value: value.trim() })
      .onConflictDoUpdate({ target: settings.key, set: { value: value.trim() } });
  }
  return Response.json({ ok: true });
}
