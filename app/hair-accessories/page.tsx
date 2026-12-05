import { getProducts } from '@/lib/data';
import { ProductListing } from '@/components/product-listing';
import { getLanguage, messages } from '@/lib/i18n';

export const metadata = { title: 'Hair Accessories' };

export default async function Hair() {
  const [products, lang] = await Promise.all([getProducts(), getLanguage()]);
  const tamil = lang === 'ta';

  return (
    <div className="wrap">
      <header className="page-hero">
        <span className="eyebrow">{tamil ? 'நிறைவான அழகு' : 'Finishing touches'}</span>
        <h1>{messages[lang].hairTitle}</h1>
        <p>
          {tamil
            ? 'உங்கள் ஜடை, கொண்டை அல்லது விழா அலங்காரத்திற்காக கோயில் பாணி மற்றும் முத்து விவரங்கள்.'
            : 'Temple-inspired pins and pearl details for your braid, bun, or celebration look.'}
        </p>
      </header>
      <ProductListing products={products} category="Hair Accessories" />
    </div>
  );
}
