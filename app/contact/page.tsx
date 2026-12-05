import Link from 'next/link';
import { getSettings } from '@/lib/data';
import { getLanguage, messages } from '@/lib/i18n';

export const metadata = { title: 'Contact the studio' };

export default async function Contact() {
  const [settings, lang] = await Promise.all([getSettings(), getLanguage()]);
  const phone = settings.ownerWhatsapp || '';
  const email = settings.ownerEmail || '';
  const tamil = lang === 'ta';

  return (
    <div className="wrap">
      <header className="page-hero">
        <span className="eyebrow">{tamil ? 'உங்களிடமிருந்து கேட்க ஆவல்' : 'We would love to hear from you'}</span>
        <h1>{messages[lang].contactTitle}</h1>
        <p>
          {tamil
            ? 'அளவு, தனிப்பயன் வடிவம் அல்லது ஆர்டர் பற்றிய கேள்விகளா? எங்களைத் தொடர்புகொள்ளுங்கள்.'
            : 'Questions about size, a custom design, or an order? Reach out and we’ll get back to you.'}
        </p>
      </header>
      <div className="steps" style={{ marginBottom: 40 }}>
        {phone ? (
          <a className="step-card" href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">
            <span className="step-num">01</span>
            <h3>{tamil ? 'வாட்ஸ்அப்' : 'WhatsApp'}</h3>
            <p>
              {tamil
                ? 'ஸ்டுடியோவுக்கு நேரடியாகச் செய்தி அனுப்புங்கள்.'
                : 'Message the studio directly. This opens a prefilled WhatsApp conversation.'}
            </p>
            <strong className="text-link">{tamil ? 'வாட்ஸ்அப் திறக்கவும் →' : 'Open WhatsApp →'}</strong>
          </a>
        ) : (
          <div className="step-card">
            <span className="step-num">01</span>
            <h3>{tamil ? 'வாட்ஸ்அப்' : 'WhatsApp'}</h3>
            <p>
              {tamil
                ? 'வாட்ஸ்அப் எண் இன்னும் சேர்க்கப்படவில்லை.'
                : 'The studio has not added its WhatsApp contact yet.'}
            </p>
          </div>
        )}
        {email ? (
          <a className="step-card" href={`mailto:${email}`}>
            <span className="step-num">02</span>
            <h3>{tamil ? 'மின்னஞ்சல்' : 'Email'}</h3>
            <p>
              {tamil
                ? `${email} முகவரிக்கு உங்கள் ஆர்டர் விவரங்களை எழுதுங்கள்.`
                : `Write to ${email} with your order or custom design details.`}
            </p>
            <strong className="text-link">{tamil ? 'மின்னஞ்சல் அனுப்புக →' : 'Send an email →'}</strong>
          </a>
        ) : (
          <div className="step-card">
            <span className="step-num">02</span>
            <h3>{tamil ? 'மின்னஞ்சல்' : 'Email'}</h3>
            <p>
              {tamil
                ? 'மின்னஞ்சல் முகவரி இன்னும் சேர்க்கப்படவில்லை.'
                : 'The studio has not added its contact email yet.'}
            </p>
          </div>
        )}
        <Link className="step-card" href="/custom-order">
          <span className="step-num">03</span>
          <h3>{tamil ? 'தனிப்பயன் கோரிக்கை' : 'Custom request'}</h3>
          <p>
            {tamil
              ? 'மாதிரிப் புகைப்படம், பட்ஜெட் மற்றும் நிகழ்வு தேதியைப் பகிருங்கள்.'
              : 'Upload a reference photo, share your budget, and let us know your event date.'}
          </p>
          <strong className="text-link">{tamil ? 'கோரிக்கையைத் தொடங்குக →' : 'Start your request →'}</strong>
        </Link>
      </div>
    </div>
  );
}
