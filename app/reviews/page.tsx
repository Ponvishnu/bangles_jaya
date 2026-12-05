import Link from 'next/link';
import { getReviews } from '@/lib/data';
import { getLanguage, messages } from '@/lib/i18n';

export const metadata = { title: 'Reviews' };

export default async function Reviews() {
  const [list, lang] = await Promise.all([getReviews(), getLanguage()]);
  const tamil = lang === 'ta';

  return (
    <div className="wrap">
      <header className="page-hero">
        <span className="eyebrow">{tamil ? 'எங்கள் சமூகம்' : 'From our community'}</span>
        <h1>{messages[lang].reviewsTitle}</h1>
        <p>
          {tamil
            ? 'எங்கள் ஸ்டுடியோவிலிருந்து ஆர்டர் செய்த வாடிக்கையாளர்களின் உண்மையான கருத்துகள்.'
            : 'Customer feedback shared with permission from the people who ordered from the studio.'}
        </p>
      </header>
      {list.length ? (
        <div className="reviews-grid">
          {list.map((review) => (
            <article className="review-card" key={review.id}>
              <div className="stars">{'★'.repeat(review.rating)}</div>
              <p>“{review.text}”</p>
              <span>
                {review.author}
                <b className="demo-tag">{tamil ? 'வாடிக்கையாளர்' : 'Customer review'}</b>
              </span>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p>
            {tamil
              ? 'சரிபார்க்கப்பட்ட வாடிக்கையாளர் கருத்துகள் வெளியிடப்பட்டதும் இங்கே தோன்றும்.'
              : 'Customer reviews will appear here after the studio publishes verified feedback.'}
          </p>
          <Link className="button secondary" href="/contact" style={{ marginTop: 12 }}>
            {tamil ? 'வடிவமைப்பைப் பற்றி கேளுங்கள் →' : 'Ask us about a design →'}
          </Link>
        </div>
      )}
    </div>
  );
}
