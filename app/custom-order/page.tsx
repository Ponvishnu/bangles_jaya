import Image from 'next/image';
import Link from 'next/link';
import { CustomOrderForm } from './request-form';
import { getLanguage, messages } from '@/lib/i18n';
import { getProducts } from '@/lib/data';
import { getProductDisplayImage } from '@/lib/product-visuals';

export const metadata = { title: 'Custom Bridal Order' };

export default async function CustomOrder() {
  const [lang, allProducts] = await Promise.all([getLanguage(), getProducts()]);
  const tamil = lang === 'ta';
  const inspiration = allProducts.slice(0, 3);

  return (
    <div className="wrap">
      <header className="page-hero">
        <span className="eyebrow">{tamil ? 'உங்கள் தருணத்திற்காக' : 'Made around your moment'}</span>
        <h1>{messages[lang].customTitle}</h1>
        <p>
          {tamil
            ? 'நீங்கள் கொண்டாடும் நிகழ்வு, விருப்ப நிறங்கள் மற்றும் பட்ஜெட்டைச் சொல்லுங்கள். எங்கள் கைவினைக் குழு சாத்தியமான விவரங்களை உறுதிப்படுத்தும்.'
            : 'Tell us what you are celebrating, share your colors and budget, and our studio will follow up to confirm what is possible.'}
        </p>
      </header>
      <div className="custom-order-layout section" style={{ paddingTop: 10 }}>
        <div>
          <div className="studio-photo-mosaic">
            {inspiration.map((item, idx) => (
              <Link
                key={item.slug}
                href={`/product/${item.slug}`}
                className={`studio-mosaic-tile ${idx === 0 ? 'is-featured' : ''}`}
              >
                <Image
                  src={getProductDisplayImage(item.slug, item.image)}
                  alt={`${item.name} reference photography`}
                  fill
                  sizes="(max-width: 767px) 46vw, 24vw"
                  priority={idx === 0}
                />
                <span>{item.name}</span>
              </Link>
            ))}
          </div>
          <h2 style={{ fontSize: 30, marginTop: 22 }}>
            {tamil ? 'விவரங்களில் உங்கள் கதை.' : 'Your story, in the details.'}
          </h2>
          <p>
            {tamil
              ? 'உங்கள் சேலை அல்லது உடையின் புகைப்படம் இருந்தால் பகிரலாம். நிகழ்வு தேதி மூலம் தயாரிப்பு நேரத்தை உறுதி செய்ய உதவும்.'
              : 'A reference photo is helpful, but never required. Your event date lets us check timing before we make a promise.'}
          </p>
          <div className="notice">
            {tamil
              ? 'இந்தக் கோரிக்கை ஒரு விசாரணை மட்டுமே, உறுதிப்படுத்தப்பட்ட ஆர்டர் அல்ல. கட்டணம் செலுத்தும் முன் நாங்கள் உங்களைத் தொடர்பு கொள்வோம்.'
              : 'This request is an inquiry, not a confirmed order. We will contact you before any payment is due.'}
          </div>
        </div>
        <CustomOrderForm lang={lang} />
      </div>
    </div>
  );
}
