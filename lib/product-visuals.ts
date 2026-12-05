const banglePhotos: Record<string, string> = {
  'temple-bloom-bridal-set': '/products/jaya-bangle-gold.webp',
  'rose-silk-stack': '/products/jaya-bangle-pink.webp',
  'mango-motif-pair': '/products/jaya-bangle-green.webp',
  'kemp-heritage-set': '/products/jaya-bangle-custom-red.webp',
  'moonlight-daily-pair': '/products/jaya-bangle-pink.webp',
  'antique-gold-kada': '/products/jaya-bangle-gold.webp',
  'festive-silk-pair': '/products/jaya-bangle-green.webp',
  'bridal-garden-set': '/products/jaya-bangle-red.webp',
  'tiny-gifting-stack': '/products/jaya-bangle-custom-red.webp',
  'lotus-hair-pins': '/products/hair-lotus-pins.webp',
  'jasmine-pearl-comb': '/products/hair-jasmine-comb.webp',
  'temple-hair-vanki': '/products/hair-temple-vanki.webp',
};

const legacyIllustration = /^\/products\/product-[1-6]\.svg$/;

export const heroThemes = ['rose', 'emerald', 'pearl', 'pink', 'gold'] as const;
export type HeroTheme = (typeof heroThemes)[number];

export type ProductHeroVisual = {
  theme: HeroTheme;
  poster: string;
  heroVideo: string;
  heroVideoMobile: string;
};

type ProductWithVisualOptions = {
  slug: string;
  image?: string | null;
  color?: string | null;
  material?: string | null;
  options?: string | null;
};

type ProductOptions = Record<string, unknown> & {
  hero?: Record<string, unknown>;
};

export function parseProductOptions(raw?: string | null): ProductOptions {
  if (!raw || raw.length > 6000) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as ProductOptions : {};
  } catch {
    return {};
  }
}

function cleanAssetUrl(value: unknown) {
  if (typeof value !== 'string') return '';
  const url = value.trim();
  return url.length <= 500 && (url.startsWith('/') || url.startsWith('https://')) ? url : '';
}

export function inferHeroTheme(color = '', material = ''): HeroTheme {
  const description = `${color} ${material}`.toLowerCase();
  if (/green|emerald/.test(description)) return 'emerald';
  if (/ivory|pearl|white|silver/.test(description)) return 'pearl';
  if (/pink|rose gold/.test(description)) return 'pink';
  if (/red|ruby|maroon|burgundy|kemp/.test(description)) return 'rose';
  return 'gold';
}

/**
 * Product-specific cinematic media is stored inside the existing `options` column.
 * This keeps legacy inventory compatible while allowing each admin-selected product
 * to carry its own theme, poster, desktop video, and mobile video.
 */
export function getProductHeroVisual(product: ProductWithVisualOptions): ProductHeroVisual {
  const options = parseProductOptions(product.options);
  const hero = options.hero && typeof options.hero === 'object' ? options.hero : {};
  const configuredTheme = typeof hero.theme === 'string' && heroThemes.includes(hero.theme as HeroTheme)
    ? hero.theme as HeroTheme
    : inferHeroTheme(product.color || '', product.material || '');

  return {
    theme: configuredTheme,
    poster: cleanAssetUrl(hero.poster) || getProductDisplayImage(product.slug, product.image),
    heroVideo: cleanAssetUrl(hero.heroVideo),
    heroVideoMobile: cleanAssetUrl(hero.heroVideoMobile),
  };
}

/** Map legacy seed SVG paths to curated studio product photography while preserving admin uploads. */
export function getProductDisplayImage(slug: string, image?: string | null) {
  const source = image?.trim();
  if (source && !legacyIllustration.test(source)) return source;
  return banglePhotos[slug] ?? source ?? '/products/jaya-bangle-gold.webp';
}

export function getHeroDisplayImage(image?: string | null) {
  const source = image?.trim();
  return source && !legacyIllustration.test(source) ? source : '/products/jaya-bangle-gold.webp';
}
