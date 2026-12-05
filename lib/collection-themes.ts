import { asc, eq } from 'drizzle-orm';
import { db, ensureDb } from './db';
import { collectionThemes } from './db/schema';

export type CollectionThemeConfig = {
  id?: number;
  slug: string;
  name: string;
  nameTa: string;
  subtitle: string;
  subtitleTa: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  background: string;
  bannerImage: string;
  videoUrl: string;
  typography: 'serif-editorial' | 'classic-royal' | 'modern-sans';
  effect: 'gold-shimmer' | 'floral-veil' | 'silk-sheen' | 'minimal';
  sortOrder: number;
  published: boolean;
  updatedAt: string;
};

export const DEFAULT_COLLECTION_THEMES: CollectionThemeConfig[] = [
  {
    slug: 'bridal-rose',
    name: 'Bridal Rose',
    nameTa: 'மணப்பெண் ரோஜா',
    subtitle: 'Royal burgundy velvet, silk thread & champagne gold heirloom sets.',
    subtitleTa: 'திருமணத்திற்கான ரோஜா பட்டு நூல் மற்றும் தங்க கெம்ப் வளையல் அடுக்குகள்.',
    primaryColor: '#7A1838',
    secondaryColor: '#F7F0E5',
    accentColor: '#D6AE63',
    background: 'linear-gradient(145deg, #421323 0%, #7A1838 55%, #5C142B 100%)',
    bannerImage: '/products/jaya-bangle-red.webp',
    videoUrl: '/videos/hero-bangle-showcase.mp4',
    typography: 'serif-editorial',
    effect: 'gold-shimmer',
    sortOrder: 1,
    published: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
  },
  {
    slug: 'emerald-heritage',
    name: 'Emerald Heritage',
    nameTa: 'மரகத பாரம்பரியம்',
    subtitle: 'Deep temple emerald accents, antique gold mango motifs & traditional lustre.',
    subtitleTa: 'பசுமை மரகத நிறம், மாங்காய் வடிவம் மற்றும் பாரம்பரிய தங்கப் பொலிவு.',
    primaryColor: '#194938',
    secondaryColor: '#F7F0E5',
    accentColor: '#D6AE63',
    background: 'linear-gradient(145deg, #102F24 0%, #1C4E3D 58%, #153B2E 100%)',
    bannerImage: '/products/jaya-bangle-green.webp',
    videoUrl: '/videos/bridal-bangle-macro.mp4',
    typography: 'classic-royal',
    effect: 'silk-sheen',
    sortOrder: 2,
    published: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
  },
  {
    slug: 'golden-tradition',
    name: 'Golden Tradition',
    nameTa: 'தங்கப் பாரம்பரியம்',
    subtitle: 'Warm heirloom antique gold kadas, temple coins & champagne brasswork.',
    subtitleTa: 'பாரம்பரிய தங்க காசு வேலைப்பாடு மற்றும் நுணுக்கமான தங்கக் கடா வளையல்கள்.',
    primaryColor: '#6A471A',
    secondaryColor: '#FDF7EC',
    accentColor: '#D6AE63',
    background: 'linear-gradient(145deg, #3D280E 0%, #6A471A 56%, #4D3212 100%)',
    bannerImage: '/products/jaya-bangle-gold.webp',
    videoUrl: '/videos/bridal-bangle-macro.mp4',
    typography: 'classic-royal',
    effect: 'gold-shimmer',
    sortOrder: 3,
    published: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
  },
  {
    slug: 'pearl-royal',
    name: 'Pearl Royal',
    nameTa: 'முத்து அரசவளம்',
    subtitle: 'Warm ivory pearls, brushed champagne gold & serene bridal grace.',
    subtitleTa: 'மென்மையான முத்து மணிகள் மற்றும் தங்க வேலைப்பாடுகள் கொண்ட நேர்த்தியான வடிவம்.',
    primaryColor: '#5B4539',
    secondaryColor: '#F7F0E5',
    accentColor: '#A77B38',
    background: 'linear-gradient(145deg, #FBF7F0 0%, #EFE4D3 100%)',
    bannerImage: '/products/hair-jasmine-comb.webp',
    videoUrl: '/videos/hairpin-showcase.mp4',
    typography: 'serif-editorial',
    effect: 'floral-veil',
    sortOrder: 4,
    published: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
  },
  {
    slug: 'pink-signature',
    name: 'Pink Signature',
    nameTa: 'ரோஸ் சிக்னேச்சர்',
    subtitle: 'Dusty lotus rose pink silk thread, floral Kemp & radiant rose-gold.',
    subtitleTa: 'தாமரை ரோஜா பட்டு நூல், மலர் கெம்ப் கற்கள் மற்றும் ரோஸ்-கோல்ட் ஒளி.',
    primaryColor: '#8F3153',
    secondaryColor: '#FDF7F9',
    accentColor: '#D98CA5',
    background: 'linear-gradient(145deg, #561B32 0%, #8F3153 58%, #6D223D 100%)',
    bannerImage: '/products/jaya-bangle-pink.webp',
    videoUrl: '/videos/hero-bangle-showcase.mp4',
    typography: 'serif-editorial',
    effect: 'floral-veil',
    sortOrder: 5,
    published: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
  },
  {
    slug: 'kemp-couture',
    name: 'Kemp Stone Work',
    nameTa: 'கெம்ப் கல் வேலைப்பாடு',
    subtitle: 'Deep cabochon rubies & hand-set temple Kemp bridal stacks.',
    subtitleTa: 'ஆழ்ந்த சிவப்பு கெம்ப் கற்கள் கையால் பதிக்கப்பட்ட மணப்பெண் வளையல்கள்.',
    primaryColor: '#691228',
    secondaryColor: '#FAF2EB',
    accentColor: '#D6AE63',
    background: 'linear-gradient(145deg, #421323 0%, #691228 60%, #4E1021 100%)',
    bannerImage: '/products/jaya-bangle-custom-red.webp',
    videoUrl: '/videos/bridal-bangle-macro.mp4',
    typography: 'classic-royal',
    effect: 'silk-sheen',
    sortOrder: 6,
    published: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
  },
  {
    slug: 'designer-hairpins',
    name: 'Designer Hair Pins',
    nameTa: 'டிசைனர் ஹேர்பின்கள்',
    subtitle: 'Lotus Kemp bridal pins, jasmine pearl combs & temple jada vankis.',
    subtitleTa: 'தாமரை கெம்ப் ஹேர்பின்கள், மல்லிகை முத்து சீப்புகள் மற்றும் கோயில் ஜடை வங்கி.',
    primaryColor: '#7A1838',
    secondaryColor: '#F7F0E5',
    accentColor: '#D98CA5',
    background: 'linear-gradient(145deg, #FDF8F3 0%, #F4E6EC 100%)',
    bannerImage: '/products/hair-lotus-pins.webp',
    videoUrl: '/videos/hairpin-showcase.mp4',
    typography: 'serif-editorial',
    effect: 'floral-veil',
    sortOrder: 7,
    published: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
  },
  {
    slug: 'handmade-keepsakes',
    name: 'Handmade Keepsakes',
    nameTa: 'கைவினைப் பரிசுத் தொகுப்பு',
    subtitle: 'Custom color-matched studio pieces & celebratory gift sets.',
    subtitleTa: 'உங்கள் சேலை நிறத்திற்கேற்ற தனிப்பயன் மற்றும் பரிசுத் தொகுப்புகள்.',
    primaryColor: '#421323',
    secondaryColor: '#F7F0E5',
    accentColor: '#D6AE63',
    background: 'linear-gradient(145deg, #F9F2E8 0%, #EFE2CE 100%)',
    bannerImage: '/products/hair-temple-vanki.webp',
    videoUrl: '/videos/hero-bangle-showcase.mp4',
    typography: 'modern-sans',
    effect: 'gold-shimmer',
    sortOrder: 8,
    published: true,
    updatedAt: '2026-12-04T00:00:00.000Z',
  },
];

function mapRow(row: typeof collectionThemes.$inferSelect): CollectionThemeConfig {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    nameTa: row.nameTa,
    subtitle: row.subtitle,
    subtitleTa: row.subtitleTa,
    primaryColor: row.primaryColor,
    secondaryColor: row.secondaryColor,
    accentColor: row.accentColor,
    background: row.background,
    bannerImage: row.bannerImage,
    videoUrl: row.videoUrl,
    typography: (row.typography as CollectionThemeConfig['typography']) || 'serif-editorial',
    effect: (row.effect as CollectionThemeConfig['effect']) || 'gold-shimmer',
    sortOrder: row.sortOrder,
    published: Boolean(row.published),
    updatedAt: row.updatedAt,
  };
}

export async function getCollectionThemes(publishedOnly = false): Promise<CollectionThemeConfig[]> {
  await ensureDb();
  const existing = await db.select().from(collectionThemes).orderBy(asc(collectionThemes.sortOrder), asc(collectionThemes.id));
  if (existing.length === 0) {
    const now = new Date().toISOString();
    for (const def of DEFAULT_COLLECTION_THEMES) {
      await db
        .insert(collectionThemes)
        .values({
          slug: def.slug,
          name: def.name,
          nameTa: def.nameTa,
          subtitle: def.subtitle,
          subtitleTa: def.subtitleTa,
          primaryColor: def.primaryColor,
          secondaryColor: def.secondaryColor,
          accentColor: def.accentColor,
          background: def.background,
          bannerImage: def.bannerImage,
          videoUrl: def.videoUrl,
          typography: def.typography,
          effect: def.effect,
          sortOrder: def.sortOrder,
          published: def.published ? 1 : 0,
          updatedAt: now,
        })
        .onConflictDoNothing();
    }
    const seeded = await db
      .select()
      .from(collectionThemes)
      .orderBy(asc(collectionThemes.sortOrder), asc(collectionThemes.id));
    return (publishedOnly ? seeded.filter((r) => r.published === 1) : seeded).map(mapRow);
  }
  return (publishedOnly ? existing.filter((r) => r.published === 1) : existing).map(mapRow);
}

export async function upsertCollectionTheme(theme: Omit<CollectionThemeConfig, 'updatedAt'>) {
  await ensureDb();
  const now = new Date().toISOString();
  const existing = await db
    .select()
    .from(collectionThemes)
    .where(eq(collectionThemes.slug, theme.slug))
    .limit(1);

  if (existing[0]) {
    await db
      .update(collectionThemes)
      .set({
        name: theme.name,
        nameTa: theme.nameTa,
        subtitle: theme.subtitle,
        subtitleTa: theme.subtitleTa,
        primaryColor: theme.primaryColor,
        secondaryColor: theme.secondaryColor,
        accentColor: theme.accentColor,
        background: theme.background,
        bannerImage: theme.bannerImage,
        videoUrl: theme.videoUrl,
        typography: theme.typography,
        effect: theme.effect,
        sortOrder: theme.sortOrder,
        published: theme.published ? 1 : 0,
        updatedAt: now,
      })
      .where(eq(collectionThemes.slug, theme.slug));
    return existing[0].id;
  }

  const inserted = await db
    .insert(collectionThemes)
    .values({
      slug: theme.slug,
      name: theme.name,
      nameTa: theme.nameTa,
      subtitle: theme.subtitle,
      subtitleTa: theme.subtitleTa,
      primaryColor: theme.primaryColor,
      secondaryColor: theme.secondaryColor,
      accentColor: theme.accentColor,
      background: theme.background,
      bannerImage: theme.bannerImage,
      videoUrl: theme.videoUrl,
      typography: theme.typography,
      effect: theme.effect,
      sortOrder: theme.sortOrder,
      published: theme.published ? 1 : 0,
      updatedAt: now,
    })
    .returning({ id: collectionThemes.id });
  return inserted[0]?.id;
}
