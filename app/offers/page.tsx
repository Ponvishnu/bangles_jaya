import Link from 'next/link';
import { ArrowRight, Sparkles, Tags } from 'lucide-react';
import { getProducts } from '@/lib/data';
import { getLanguage } from '@/lib/i18n';
import { ProductCard } from '@/components/product-card';

export const metadata = { title: 'Studio Offers' };

export default async function OffersPage() {
  const [all, lang] = await Promise.all([getProducts(), getLanguage()]);
  const products = all.slice(0, 6);
  const tamil = lang === 'ta';

  return (
    <div className="wrap">
      <header className="page-hero gift-hero">
        <span className="eyebrow">
          <Tags size={15} /> {tamil ? 'ஸ்டுடியோ சலுகைகள்' : 'Studio offers'}
        </span>
        <h1>{tamil ? 'சிறப்பு அன்புப் பரிசு.' : 'A little extra love.'}</h1>
        <p>
          {tamil
            ? 'தற்போதைய கடை சலுகைகள் மற்றும் தேர்ந்தெடுக்கப்பட்ட கைவினை வடிவங்கள்.'
            : 'Current shop offers and selected handmade designs, all in one place.'}
        </p>
      </header>
      <section className="class-banner" style={{ marginBottom: 24 }}>
        <div>
          <span className="eyebrow">
            <Sparkles size={15} /> {tamil ? 'முதல் ஆர்டர் வரவேற்பு' : 'First order welcome'}
          </span>
          <h2>{tamil ? 'உங்கள் முதல் ஆர்டரில் 5% தள்ளுபடி' : '5% off your first order'}</h2>
          <p>
            {tamil
              ? 'செக் அவுட்டில் முதல் ஆர்டர் தகுதியை ஸ்டுடியோ தானாகச் சரிபார்த்து தள்ளுபடியைச் சேர்க்கும்.'
              : 'The studio checks first-order eligibility and applies the offer automatically at checkout. Your final total appears before you confirm.'}
          </p>
        </div>
        <Link className="button" href="/bangles">
          {tamil ? 'தொகுப்பைப் பாருங்கள்' : 'Shop the collection'} <ArrowRight size={16} />
        </Link>
      </section>
      <section className="section section-blush" style={{ borderRadius: 28, padding: '32px 24px' }}>
        <div className="section-head">
          <div>
            <span className="eyebrow">{tamil ? 'சிறிய தொகுப்பு' : 'Made in small batches'}</span>
            <h2>{tamil ? 'சிறப்பு வடிவங்கள்' : 'Featured pieces'}</h2>
          </div>
          <Link className="text-link" href="/bangles">
            {tamil ? 'அனைத்து வளையல்களும் →' : 'See all bangles →'}
          </Link>
        </div>
        <div className="product-grid">
          {products.map((product, index) => (
            <ProductCard key={product.slug} product={product} index={index} />
          ))}
        </div>
      </section>
      <p className="gift-note" style={{ marginTop: 24 }}>
        {tamil ? 'ஒருங்கிணைந்த பரிசுத் தொகுப்பிற்கு, ' : 'For a coordinated gift set, '}
        <Link className="text-link" href="/custom-order">
          {tamil ? 'தனிப்பயன் வடிவமைப்பைக் கோருங்கள் →' : 'request a custom design →'}
        </Link>
      </p>
    </div>
  );
}
