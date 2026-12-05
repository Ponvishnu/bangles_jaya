import { CheckoutProgress } from '@/components/checkout-progress';
import { CheckoutForm } from './checkout-form';
import { getLanguage, messages } from '@/lib/i18n';

export const metadata = { title: 'Secure Checkout' };

export default async function Checkout() {
  const lang = await getLanguage();
  const tamil = lang === 'ta';

  return (
    <div className="wrap">
      <header className="page-hero">
        <span className="eyebrow">{tamil ? 'கடைசிப் படி' : 'Almost yours'}</span>
        <h1>{messages[lang].checkoutTitle}</h1>
        <p>
          {tamil
            ? 'தயாரிப்பு மற்றும் டெலிவரி ஏற்பாடுகளுக்கு முன் உங்கள் ஆர்டர் ஸ்டுடியோவுடன் உறுதி செய்யப்படும்.'
            : 'Your order is confirmed with the studio before making and delivery arrangements.'}
        </p>
      </header>
      <CheckoutProgress active={2} />
      <CheckoutForm />
    </div>
  );
}
