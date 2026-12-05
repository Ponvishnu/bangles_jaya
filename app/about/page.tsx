import type { Metadata } from 'next';
import Image from 'next/image';
import { getSettings } from '@/lib/data';
import { getLanguage, messages } from '@/lib/i18n';

export const metadata: Metadata = { title: 'About the Studio' };

export default async function About() {
  const [s, lang] = await Promise.all([getSettings(), getLanguage()]);
  const tamil = lang === 'ta';

  return (
    <div className="wrap">
      <header className="page-hero">
        <span className="eyebrow">{tamil ? 'எங்கள் சிறிய ஸ்டுடியோ' : 'Our little studio'}</span>
        <h1>{tamil ? messages.ta.aboutTitle : s.aboutHeadline || 'Tradition, made personal.'}</h1>
        <p>
          {tamil
            ? 'தென்னிந்தியாவில் உங்கள் சிறப்பு தருணங்களுக்காக கையால் உருவாக்கப்படும் அழகிய வளையல்கள் மற்றும் கூந்தல் அலங்காரங்கள்.'
            : s.aboutCopy?.split('.')[0] ||
              'Jaya Bridal Bangles is a small South Indian studio creating handmade adornments for the moments you carry with you.'}
          .
        </p>
      </header>
      <div className="about-grid section" style={{ paddingTop: 10 }}>
        <div className="studio-photo-mosaic">
          <div className="studio-mosaic-tile is-featured">
            <Image
              src="/products/jaya-bangle-gold.webp"
              alt="Handcrafted antique gold bridal bangle set"
              fill
              sizes="(max-width: 767px) 92vw, 38vw"
              priority
            />
          </div>
          <div className="studio-mosaic-tile">
            <Image
              src="/products/jaya-bangle-custom-red.webp"
              alt="Crimson silk thread and kemp bangle details"
              fill
              sizes="(max-width: 767px) 44vw, 18vw"
            />
          </div>
          <div className="studio-mosaic-tile">
            <Image
              src="/products/hair-lotus-pins.webp"
              alt="Handmade floral lotus bridal hairpins"
              fill
              sizes="(max-width: 767px) 44vw, 18vw"
            />
          </div>
        </div>
        <div>
          <span className="eyebrow">{tamil ? 'அக்கறையுடன் கையால்' : 'Made slowly, with care'}</span>
          <h2>{tamil ? 'ஒவ்வொரு வடிவமும் உங்களைக் கேட்டுத் தொடங்குகிறது.' : 'Every detail starts with listening.'}</h2>
          <p style={{ lineHeight: 1.8 }}>
            {s.aboutCopy ||
              'A color from your saree. A motif that reminds you of home. A tiny finishing detail that makes a piece feel like yours. We believe celebration adornments should carry a little of your story.'}
          </p>
          <p style={{ lineHeight: 1.8 }}>
            {tamil
              ? 'உங்கள் யோசனைகளைப் பகிருங்கள்; தயாரிப்புக்கு முன் சரியான பொருட்கள், விலை மற்றும் நேரத்தை உறுதி செய்வோம்.'
              : 'Each sample design in this catalog is a starting point. Share your ideas and we will confirm the right materials, price, and timing before anything is made.'}
          </p>
        </div>
      </div>
      <section className="trust-strip" style={{ borderRadius: 24, margin: '15px 0 36px', paddingInline: 24 }}>
        <div className="trust-grid">
          {(tamil
            ? [
                ['கைவினை', 'சிறிய தொகுப்புகளில் நேர்த்தியான உருவாக்கம்'],
                ['தனிப்பயன்', 'உங்கள் நிகழ்வுக்கு ஏற்ற வடிவமைப்பு'],
                ['நம்பிக்கை', 'தெளிவான விலை மற்றும் உறுதிப்படுத்தல்'],
                ['பயிற்சி', 'வீட்டிலிருந்து கற்க ஆன்லைன் வகுப்புகள்'],
              ]
            : [
                ['Handmade', 'Small batches, thoughtful finishing'],
                ['Personal', 'Options to suit your occasion'],
                ['Honest', 'Clear sample prices and confirmation'],
                ['Academy', 'Step-by-step online bangle classes'],
              ]
          ).map(([a, b]) => (
            <div className="trust-item" key={a}>
              <span className="brand-mark" style={{ width: 34, height: 34, fontSize: 16 }}>
                ✧
              </span>
              <div>
                <strong>{a}</strong>
                <span>{b}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
