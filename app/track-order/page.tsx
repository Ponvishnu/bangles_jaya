import { TrackOrderLookup } from './lookup';
import { getLanguage } from '@/lib/i18n';

export const metadata = {
  title: 'Track an Order',
  description: 'Check a Jaya Bridal Bangles order with its number and checkout email.',
};

export default async function TrackOrder() {
  const lang = await getLanguage();
  const tamil = lang === 'ta';
  return (
    <div className="wrap">
      <header className="page-hero">
        <span className="eyebrow">{tamil ? 'வாடிக்கையாளர் ஆர்டர் போர்ட்டல்' : 'Customer order portal'}</span>
        <h1>{tamil ? 'உங்கள் ஆர்டரைச் சரிபாருங்கள்.' : 'Check your order.'}</h1>
        <p>
          {tamil
            ? 'கட்டணம் மற்றும் டெலிவரி நிலையைக் காண உங்கள் ஆர்டர் எண் மற்றும் செக் அவுட் மின்னஞ்சலை உள்ளிடவும்.'
            : 'Enter the order number from your confirmation and your checkout email to see payment and delivery progress.'}
        </p>
      </header>
      <TrackOrderLookup />
    </div>
  );
}
