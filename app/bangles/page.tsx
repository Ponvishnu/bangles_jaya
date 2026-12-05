import { getProducts } from '@/lib/data';
import { ProductListing } from '@/components/product-listing';
import { getLanguage, messages } from '@/lib/i18n';

export const metadata = { title: 'Handmade Bangles' };

export default async function Bangles({
  searchParams,
}: {
  searchParams: Promise<{ occasion?: string }>;
}) {
  const [products, lang, query] = await Promise.all([getProducts(), getLanguage(), searchParams]);
  const tamil = lang === 'ta';

  return (
    <div className="wrap">
      <header className="page-hero">
        <span className="eyebrow">{tamil ? 'வளையல் தொகுப்பு' : 'The bangle edit'}</span>
        <h1>{messages[lang].shopTitle}</h1>
        <p>
          {tamil
            ? 'பாரம்பரிய நுணுக்கத்துடன் கைவினையாக உருவாக்கப்பட்ட வளையல்கள். விலைகள் மாதிரி விலைகளாகக் காட்டப்பட்டுள்ளன.'
            : 'Hand-finished pairs and sets made with traditional detail and room for your own style. Sample prices are shown while the studio is being set up.'}
        </p>
      </header>
      <ProductListing products={products} category="Bangles" occasion={query.occasion} />
    </div>
  );
}
