import { eq } from 'drizzle-orm';
import { db, ensureDb } from './db';
import { imageSequences } from './db/schema';

export type SequenceSectionKey = 'hero-bangle' | 'customized-bangles' | 'hairpins';

export type SequenceFrame = {
  id: string;
  url: string;
  filename: string;
  order: number;
  label: string;
  labelTa: string;
  width?: number;
  height?: number;
  sizeBytes?: number;
};

export type ImageSequenceRecord = {
  sectionKey: SequenceSectionKey;
  title: string;
  published: boolean;
  frames: SequenceFrame[];
  updatedAt: string;
};

export const defaultSequences: Record<SequenceSectionKey, ImageSequenceRecord> = {
  'hero-bangle': {
    sectionKey: 'hero-bangle',
    title: 'Hero Bangle Transformation',
    published: true,
    updatedAt: '',
    frames: [
      {
        id: 'default-bangle-1',
        url: '/sequences/bangle/bangle_001.webp',
        filename: 'bangle_001.webp',
        order: 1,
        label: 'Traditional Gold Bangle',
        labelTa: 'பாரம்பரிய தங்க வளையல்',
      },
      {
        id: 'default-bangle-2',
        url: '/sequences/bangle/bangle_002.webp',
        filename: 'bangle_002.webp',
        order: 2,
        label: 'Silk-Thread Wrapping',
        labelTa: 'பட்டு நூல் சுற்றல்',
      },
      {
        id: 'default-bangle-3',
        url: '/sequences/bangle/bangle_003.webp',
        filename: 'bangle_003.webp',
        order: 3,
        label: 'Kemp & Gold Collars',
        labelTa: 'கெம்ப் & தங்க வேலைப்பாடு',
      },
      {
        id: 'default-bangle-4',
        url: '/sequences/bangle/bangle_004.webp',
        filename: 'bangle_004.webp',
        order: 4,
        label: 'Customized Designer Bangle',
        labelTa: 'தனிப்பயன் டிசைனர் வளையல்',
      },
      {
        id: 'default-bangle-5',
        url: '/products/jaya-bangle-gold.webp',
        filename: 'jaya-bangle-gold.webp',
        order: 5,
        label: 'Luxury Bridal Showcase',
        labelTa: 'மணப்பெண் ஆடம்பரத் தொகுப்பு',
      },
    ],
  },
  'customized-bangles': {
    sectionKey: 'customized-bangles',
    title: 'Customized Bangles Progression',
    published: true,
    updatedAt: '',
    frames: [
      {
        id: 'default-custom-1',
        url: '/products/jaya-bangle-pink.webp',
        filename: 'jaya-bangle-pink.webp',
        order: 1,
        label: 'Rose Silk Base',
        labelTa: 'ரோஸ் பட்டு நூல்',
      },
      {
        id: 'default-custom-2',
        url: '/products/jaya-bangle-green.webp',
        filename: 'jaya-bangle-green.webp',
        order: 2,
        label: 'Floral Motif Detail',
        labelTa: 'மலர் வடிவமைப்பு',
      },
      {
        id: 'default-custom-3',
        url: '/products/jaya-bangle-red.webp',
        filename: 'jaya-bangle-red.webp',
        order: 3,
        label: 'Bridal Stone Work',
        labelTa: 'மணப்பெண் கல் வேலை',
      },
      {
        id: 'default-custom-4',
        url: '/products/jaya-bangle-custom-red.webp',
        filename: 'jaya-bangle-custom-red.webp',
        order: 4,
        label: 'Kemp Heritage Finish',
        labelTa: 'கெம்ப் பாரம்பரிய நிறைவு',
      },
    ],
  },
  hairpins: {
    sectionKey: 'hairpins',
    title: 'Hair Pins Transformation',
    published: true,
    updatedAt: '',
    frames: [
      {
        id: 'default-hairpin-1',
        url: '/sequences/hairpin/hairpin_001.webp',
        filename: 'hairpin_001.webp',
        order: 1,
        label: 'Forged Gold Pin',
        labelTa: 'தங்க அடிப்படை பின்',
      },
      {
        id: 'default-hairpin-2',
        url: '/sequences/hairpin/hairpin_002.webp',
        filename: 'hairpin_002.webp',
        order: 2,
        label: 'Lotus & Pearl Base',
        labelTa: 'தாமரை & முத்து அடிப்படை',
      },
      {
        id: 'default-hairpin-3',
        url: '/sequences/hairpin/hairpin_003.webp',
        filename: 'hairpin_003.webp',
        order: 3,
        label: 'Customized Kemp Hairpin',
        labelTa: 'கெம்ப் தாமரை ஹேர்பின்',
      },
      {
        id: 'default-hairpin-4',
        url: '/products/hair-lotus-pins.webp',
        filename: 'hair-lotus-pins.webp',
        order: 4,
        label: 'Designer Bridal Pair',
        labelTa: 'மணப்பெண் ஹேர்பின் ஜோடி',
      },
    ],
  },
};

function parseFrames(raw: string): SequenceFrame[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((f) => f && typeof f.url === 'string')
      .map((f, idx) => ({
        id: String(f.id || `frame-${idx + 1}`),
        url: String(f.url),
        filename: String(f.filename || `frame_${String(idx + 1).padStart(3, '0')}.webp`),
        order: Number(f.order) || idx + 1,
        label: String(f.label || `Stage ${String(idx + 1).padStart(2, '0')}`),
        labelTa: String(f.labelTa || f.label || `நிலை ${String(idx + 1).padStart(2, '0')}`),
        width: typeof f.width === 'number' ? f.width : undefined,
        height: typeof f.height === 'number' ? f.height : undefined,
        sizeBytes: typeof f.sizeBytes === 'number' ? f.sizeBytes : undefined,
      }))
      .sort((a, b) => a.order - b.order);
  } catch {
    return [];
  }
}

export async function getAllSequences(): Promise<Record<SequenceSectionKey, ImageSequenceRecord>> {
  await ensureDb();
  const rows = await db.select().from(imageSequences);
  const result: Record<SequenceSectionKey, ImageSequenceRecord> = {
    'hero-bangle': { ...defaultSequences['hero-bangle'] },
    'customized-bangles': { ...defaultSequences['customized-bangles'] },
    hairpins: { ...defaultSequences.hairpins },
  };
  for (const row of rows) {
    const key = row.sectionKey as SequenceSectionKey;
    if (!result[key]) continue;
    const frames = parseFrames(row.framesJson);
    result[key] = {
      sectionKey: key,
      title: row.title || result[key].title,
      published: Boolean(row.published),
      frames: frames.length ? frames : result[key].frames,
      updatedAt: row.updatedAt,
    };
  }
  return result;
}

export async function getPublishedSequences(): Promise<Record<SequenceSectionKey, ImageSequenceRecord>> {
  const all = await getAllSequences();
  const out = { ...all };
  for (const key of Object.keys(out) as SequenceSectionKey[]) {
    if (!out[key].published || out[key].frames.length === 0) {
      out[key] = defaultSequences[key];
    }
  }
  return out;
}

export async function upsertSequence(input: {
  sectionKey: SequenceSectionKey;
  title?: string;
  frames: SequenceFrame[];
  published: boolean;
}) {
  await ensureDb();
  const now = new Date().toISOString();
  const ordered = input.frames.map((f, idx) => ({ ...f, order: idx + 1 }));
  const existing = (
    await db.select().from(imageSequences).where(eq(imageSequences.sectionKey, input.sectionKey)).limit(1)
  )[0];
  const title = input.title?.trim() || existing?.title || defaultSequences[input.sectionKey].title;

  await db
    .insert(imageSequences)
    .values({
      sectionKey: input.sectionKey,
      title,
      framesJson: JSON.stringify(ordered),
      published: input.published ? 1 : 0,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: imageSequences.sectionKey,
      set: {
        title,
        framesJson: JSON.stringify(ordered),
        published: input.published ? 1 : 0,
        updatedAt: now,
      },
    });
}
