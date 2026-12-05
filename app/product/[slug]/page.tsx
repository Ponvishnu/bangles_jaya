import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProduct, getProducts, getSettings } from '@/lib/data';
import { ProductCustomizer } from './product-customizer';
import { getLanguage } from '@/lib/i18n';
import { getProductDisplayImage, getProductHeroVisual } from '@/lib/product-visuals';
import { ProductCard } from '@/components/product-card';
import { ProductGallery } from '@/components/product-gallery';

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProduct(slug);
  return { title: p?.name || 'Piece not found', description: p?.description };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [p, allProducts, lang, settings] = await Promise.all([
    getProduct(slug),
    getProducts(),
    getLanguage(),
    getSettings(),
  ]);
  if (!p) notFound();

  let customOptions = {};
  try {
    customOptions = JSON.parse(settings.customizationOptions || '{}');
  } catch {}

  const image = getProductDisplayImage(p.slug, p.image);
  const heroVisual = getProductHeroVisual(p);
  const tamil = lang === 'ta';
  const related = allProducts
    .filter((item) => item.slug !== p.slug && item.category === p.category)
    .slice(0, 4);

  return (
    <div className="wrap">
      <div className="product-detail">
        <div>
          <ProductGallery
            name={p.name}
            category={p.category}
            image={image}
            videoUrl={heroVisual.heroVideo}
            badgeLabel={p.isDemo ? (tamil ? 'மாதிரி வடிவம்' : 'Studio sample') : tamil ? 'கைவினை' : 'Handmade'}
          />
          <p className="gallery-note">
            {p.category === 'Bangles'
              ? tamil
                ? 'ஜெயா பிரைடல் பேங்கிள்ஸ் ஸ்டுடியோவின் கைவினை வடிவம்.'
                : 'A handcrafted design from the Jaya Bridal Bangles studio.'
              : tamil
                ? 'விழா மற்றும் மணப்பெண் கூந்தல் அலங்கார வடிவம்.'
                : 'Product details and photos can be updated in the studio.'}
          </p>
        </div>
        <div className="detail-info">
          <span className="eyebrow">
            {p.category} · {p.occasion}
          </span>
          <h1>{p.name}</h1>
          <div className="swatch-preview-list" style={{ margin: '10px 0 14px' }}>
            <span className="swatch-chip">{p.color}</span>
            <span className="swatch-chip">{p.material}</span>
            <span className="swatch-chip">
              {p.stock > 0
                ? tamil
                  ? `${p.stock} கையிருப்பில்`
                  : `${p.stock} available`
                : tamil
                  ? 'தயாரிப்பில்'
                  : 'Made to order'}
            </span>
          </div>
          <div className="price">
            <small>
              {p.isDemo
                ? tamil
                  ? 'மாதிரி விலை · இறுதி விலையை ஸ்டுடியோ உறுதி செய்யும்'
                  : 'Sample price · final price confirmed by the studio'
                : tamil
                  ? 'விலை'
                  : 'Price'}
            </small>
            ₹{p.price.toLocaleString('en-IN')}
          </div>
          <p>{p.description}</p>
          <p className="notice">
            {p.isDemo
              ? tamil
                ? 'இது ஒரு மாதிரி வடிவம் மற்றும் விலை. தயாரிப்பதற்கு முன் உங்கள் இறுதித் தேர்வுகள் மற்றும் டெலிவரி விவரங்களை உறுதி செய்வோம்.'
                : 'This is a demo design and sample price. We’ll confirm your final selections, timing, and delivery details before your order is prepared.'
              : tamil
                ? 'உங்கள் இறுதித் தேர்வுகள், நேரம் மற்றும் டெலிவரி விவரங்களை ஸ்டுடியோ உறுதி செய்யும்.'
                : 'We’ll confirm your final selections, timing, and delivery details before your order is prepared.'}
          </p>
          <ProductCustomizer
            product={{ slug: p.slug, name: p.name, price: p.price, image }}
            lang={lang}
            customOptions={customOptions}
          />
          <div className="trust-item" style={{ marginTop: 22 }}>
            <span aria-hidden="true">✦</span>
            <div>
              <strong>{tamil ? 'உதவி வேண்டுமா?' : 'Need a little help?'}</strong>
              <span>
                <Link className="text-link" href="/contact">
                  {tamil
                    ? 'அளவு அல்லது தனிப்பயன் வடிவம் குறித்து எங்களிடம் கேளுங்கள்.'
                    : 'Ask us about sizing or custom design.'}
                </Link>
              </span>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">{tamil ? 'மேலும் தேர்வுகள்' : 'More to explore'}</span>
              <h2>{tamil ? 'இதே பிரிவின் பிற வடிவங்கள்' : 'Similar handcrafted pieces'}</h2>
            </div>
            <Link className="text-link" href={p.category === 'Hair Accessories' ? '/hair-accessories' : '/bangles'}>
              {tamil ? 'அனைத்தையும் பாருங்கள் →' : 'View full collection →'}
            </Link>
          </div>
          <div className="product-grid">
            {related.map((item, idx) => (
              <ProductCard key={item.slug} product={item} index={idx} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
