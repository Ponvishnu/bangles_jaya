import { getFaqs } from '@/lib/data';
import { getLanguage, messages } from '@/lib/i18n';

export const metadata = { title: 'Frequently Asked Questions' };

export default async function Faq() {
  const [faqs, lang] = await Promise.all([getFaqs(), getLanguage()]);
  const tamil = lang === 'ta';

  return (
    <div className="wrap">
      <header className="page-hero">
        <span className="eyebrow">{tamil ? 'பயனுள்ள தகவல்கள்' : 'Helpful details'}</span>
        <h1>{messages[lang].faqTitle}</h1>
        <p>
          {tamil
            ? 'மேலும் விவரங்களுக்கு வாட்ஸ்அப் அல்லது AI ஜாக்பாட்டில் எங்களைத் தொடர்புகொள்ளுங்கள்.'
            : 'For anything more specific, the studio and Bangles Assistant are right here to help.'}
        </p>
      </header>
      <div className="faq-list" style={{ marginBottom: 40 }}>
        {faqs.map((f) => (
          <article className="faq-item" key={f.id}>
            <span className="tag">{f.category}</span>
            <h3>{tamil && f.questionTa ? f.questionTa : f.question}</h3>
            <p>{tamil && f.answerTa ? f.answerTa : f.answer}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
