import { Gift } from 'lucide-react';
import { getLanguage } from '@/lib/i18n';
import { getProducts } from '@/lib/data';
import { ProductListing } from '@/components/product-listing';

export const metadata = { title: 'Handcrafted Gifts' };

export default async function GiftsPage() {
  const [products, lang] = await Promise.all([getProducts(), getLanguage()]);
  const giftProducts = products.filter((product) => product.occasion.toLowerCase() === 'gifting');
  const tamil = lang === 'ta';

  return (
    <div className="wrap">
      <header className="page-hero gift-hero">
        <span className="eyebrow">
          <Gift size={15} /> {tamil ? 'அன்புடன் வழங்குங்கள்' : 'A little something, made by hand'}
        </span>
        <h1>{tamil ? 'பரிசுகள்.' : 'Gifts to treasure.'}</h1>
        <p>
          {tamil
            ? 'சிறப்பு தருணங்களுக்கு கைவினையாக உருவாக்கப்பட்ட வளையல் பரிசுகள்.'
            : 'Thoughtful handcrafted bangles and hair adornments for weddings, birthdays, and the people you love.'}
        </p>
      </header>
      <ProductListing products={giftProducts} />
      {!giftProducts.length && (
        <div className="empty-state">
          {tamil
            ? 'பரிசு வடிவங்கள் சேர்க்கப்படுகின்றன. அனைத்து கைவினை வடிவங்களையும் கடையில் பாருங்கள்.'
            : 'Gift pieces are being added. Browse all handcrafted designs in the shop.'}
        </div>
      )}
      <p className="gift-note">
        {tamil ? 'தனிப்பயன் பரிசு வேண்டுமா? ' : 'Need a personalized gift? '}
        <a className="text-link" href="/custom-order">
          {tamil
            ? 'உங்கள் நிறம் மற்றும் நிகழ்வை ஸ்டுடியோவுடன் பகிருங்கள் →'
            : 'Share your colors and occasion with the studio →'}
        </a>
      </p>
    </div>
  );
}
