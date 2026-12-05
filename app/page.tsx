import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Flower2,
  Gift,
  GraduationCap,
  HeartHandshake,
  MessageCircle,
  PackageCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tags,
} from 'lucide-react';
import { getProducts, getReviews, getSettings } from '@/lib/data';
import { getLanguage, messages } from '@/lib/i18n';
import { getCollectionThemes } from '@/lib/collection-themes';
import { ProductCard } from '@/components/product-card';
import { ScrollReveal, StaggerReveal } from '@/components/motion-effects';
import { CollectionStory } from '@/components/collection-story';
import { ReviewsCarousel } from '@/components/reviews-carousel';
import { getProductDisplayImage } from '@/lib/product-visuals';
import { FeaturedProductStage } from '@/components/featured-product-stage';

export const metadata = { title: 'Handmade Bridal Bangles & Hair Accessories' };

export default async function Home() {
  const [all, reviews, settings, lang, collectionThemes] = await Promise.all([
    getProducts(),
    getReviews(),
    getSettings(),
    getLanguage(),
    getCollectionThemes(true),
  ]);
  const t = messages[lang];
  const tamil = lang === 'ta';

  const bangles = all.filter((product) => product.category === 'Bangles');
  const normalBangles = bangles
    .filter((p) => p.occasion === 'Festive' || p.occasion === 'Daily')
    .slice(0, 4);
  const normalSlugs = new Set(normalBangles.map((p) => p.slug));
  const premiumBangles = bangles
    .filter((p) => !normalSlugs.has(p.slug) && (p.occasion === 'Bridal' || p.featured))
    .slice(0, 4);
  const hairAccessories = all.filter((p) => p.category === 'Hair Accessories').slice(0, 4);
  const gallery = all.slice(0, 6);
  const featuredLimit = Math.max(1, Math.min(12, Number(settings.featuredProductLimit) || 5));
  const featuredProducts = all.filter((product) => Boolean(product.featured)).slice(0, featuredLimit);

  const portals = [
    {
      href: '/bangles',
      icon: ShoppingBag,
      title: tamil ? 'வளையல்கள் கடை' : 'Shop bangles',
      copy: tamil ? 'கைவினை வடிவங்களைப் பார்த்து உங்கள் ஆர்டரைத் தொடங்குங்கள்.' : 'Explore handcrafted designs and start an order.',
    },
    {
      href: '/hair-accessories',
      icon: Flower2,
      title: tamil ? 'கூந்தல் அலங்காரம்' : 'Hairpins & combs',
      copy: tamil ? 'ஜடை, கொண்டை மற்றும் விழா அலங்காரங்கள்.' : 'Lotus pins, pearl combs, and temple hairpieces.',
    },
    {
      href: '/custom-order',
      icon: Sparkles,
      title: tamil ? 'தனிப்பயன் வடிவம்' : 'Custom bangles',
      copy: tamil ? 'உங்கள் உடை, நிறம் மற்றும் விருப்பங்களைப் பகிருங்கள்.' : 'Match your saree shades, size, and kemp details.',
    },
    {
      href: '/class',
      icon: GraduationCap,
      title: tamil ? 'ஆன்லைன் வகுப்பு' : 'Online class',
      copy: tamil ? 'பாடங்களைப் பார்த்து உங்கள் முன்னேற்றத்தைச் சேமியுங்கள்.' : 'Learn silk-thread craft step by step at home.',
    },
    {
      href: '/track-order',
      icon: PackageCheck,
      title: tamil ? 'ஆர்டரைப் பின்தொடர' : 'Track your order',
      copy: tamil ? 'ஆர்டர் எண் மற்றும் மின்னஞ்சல் மூலம் நிலையைப் பாருங்கள்.' : 'Check payment and delivery progress securely.',
    },
    {
      href: '/reviews',
      icon: Star,
      title: tamil ? 'வாடிக்கையாளர் கருத்துகள்' : 'Reviews',
      copy: tamil ? 'வடிவங்கள் மற்றும் சேவையைப் பற்றிப் படியுங்கள்.' : 'Read notes from people who love handmade pieces.',
    },
    {
      href: '/gifts',
      icon: Gift,
      title: tamil ? 'பரிசுத் தேர்வுகள்' : 'Gifts',
      copy: tamil ? 'அன்புடன் வழங்க அழகான கைவினைத் தேர்வுகள்.' : 'Handcrafted pieces chosen for thoughtful gifting.',
    },
    {
      href: '/offers',
      icon: Tags,
      title: tamil ? 'சலுகைகள்' : 'Offers',
      copy: tamil ? 'தற்போதைய கடை சலுகைகள் மற்றும் தேர்வுகள்.' : 'See current studio offers and featured pieces.',
    },
  ];

  const phone = settings.ownerWhatsapp || '';

  const occasionLinks = tamil
    ? [
        ['மணப்பெண் தொகுப்பு', '/bangles?occasion=Bridal', 'திருமணத்திற்கான கைவினை வடிவங்கள்'],
        ['விழாக்கால அழகு', '/bangles?occasion=Festive', 'பட்டு நூல் மற்றும் ஜரி அலங்காரம்'],
        ['தினசரி அணிவகை', '/bangles?occasion=Daily', 'மென்மையான முத்து மற்றும் எளிய வடிவம்'],
        ['பரிசுத் தொகுப்பு', '/bangles?occasion=Gifting', 'அன்புடன் வழங்கும் பரிசுப் பெட்டிகள்'],
      ]
    : [
        ['Bridal', '/bangles?occasion=Bridal', 'Heirloom wedding sets'],
        ['Festive', '/bangles?occasion=Festive', 'Vibrant silk-thread stacks'],
        ['Daily', '/bangles?occasion=Daily', 'Lightweight everyday elegance'],
        ['Gifting', '/bangles?occasion=Gifting', 'Thoughtfully boxed keepsakes'],
      ];

  const trustItems = tamil
    ? [
        [<HeartHandshake key="h" />, 'அன்புடன் கையால்', 'சிறிய தொகுப்புகளில் நேர்த்தியான கைவினை'],
        [<Sparkles key="s" />, 'உங்களுக்கான வடிவமைப்பு', 'சேலை நிறத்திற்கேற்ற தனிப்பயன் வளையல்'],
        [<PackageCheck key="p" />, 'உறுதிப்படுத்தப்பட்ட டெலிவரி', 'ஒவ்வொரு ஆர்டருக்கும் தெளிவான தகவல்'],
        [<BadgeCheck key="b" />, 'பாதுகாப்பான கட்டணம்', 'ஆன்லைன் மற்றும் நேரடி கட்டண வசதி'],
      ]
    : [
        [<HeartHandshake key="h" />, 'Made with care', 'Small-batch handmade pieces'],
        [<Sparkles key="s" />, 'Made for you', 'Custom saree color matching'],
        [<PackageCheck key="p" />, 'Delivery clarity', 'Confirmed with every order'],
        [<BadgeCheck key="b" />, 'Secure checkout', 'Online & offline options'],
      ];

  const structured = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: settings.businessName || 'Jaya Bridal Bangles',
    description: settings.heroSubtitle || t.homeDescription,
    telephone: settings.ownerWhatsapp ? `+${settings.ownerWhatsapp}` : undefined,
    email: settings.ownerEmail,
    priceRange: '₹₹',
    address: { '@type': 'PostalAddress', addressCountry: 'IN' },
  }).replace(/</g, '\\u003c');

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structured }} />

      {featuredProducts.length > 0 ? (
        <FeaturedProductStage
          products={featuredProducts}
          tamil={tamil}
          autoAdvanceSeconds={Math.max(4, Math.min(20, Number(settings.featuredAutoAdvanceSeconds) || 8))}
        />
      ) : (
        <section className="featured-empty-hero">
          <div className="wrap">
            <span className="eyebrow">{tamil ? 'ஜெயா பிரைடல் பேங்கிள்ஸ்' : 'Jaya Bridal Bangles'}</span>
            <h1>{tamil ? 'முதன்மை வடிவங்கள் விரைவில்' : 'Featured designs are coming soon.'}</h1>
            <Link className="button gold" href="/bangles">
              {tamil ? 'வளையல்களைப் பாருங்கள்' : 'Explore the collection'} <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      )}

      {/* Craft Promise Strip */}
      <section className="trust-strip">
        <div className="wrap trust-grid">
          {trustItems.map(([icon, title, desc]: any) => (
            <div className="trust-item" key={title}>
              {icon}
              <div>
                <strong>{title}</strong>
                <span>{desc}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Click-driven collection discovery; normal scrolling resumes after the featured stage. */}
      <CollectionStory products={all} initialThemes={collectionThemes} tamil={tamil} />

      {/* Occasion Discovery */}
      <section className="section">
        <ScrollReveal className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">{tamil ? 'உங்கள் தருணம்' : 'Find your moment'}</span>
              <h2>{tamil ? 'நிகழ்வுகளின் அடிப்படையில்' : 'Shop by occasion'}</h2>
            </div>
            <p>
              {tamil
                ? 'திருமண மேடை முதல் அன்றாட மகிழ்ச்சி வரை உங்களுக்கான கைவினைத் தேர்வுகள்.'
                : 'From the wedding aisle to festive mornings and little celebrations in between.'}
            </p>
          </div>
          <div className="occasion-grid">
            {occasionLinks.map(([label, href, sub]) => (
              <Link key={label} href={href} className="occasion-card">
                <span>
                  {label}
                  <br />
                  <small>{sub} →</small>
                </span>
                <i aria-hidden="true">✿</i>
              </Link>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* Chapter 1: Normal & Everyday Bangles */}
      {normalBangles.length > 0 && (
        <section className="section section-blush">
          <ScrollReveal className="wrap">
            <div className="section-head">
              <div>
                <span className="story-chapter-pill">
                  {tamil ? 'அத்தியாயம் 01 · சாதாரண & விழா வளையல்கள்' : 'Chapter 01 · Everyday & Festive'}
                </span>
                <h2>{tamil ? 'மென்மையான சாதாரண & விழா வளையல்கள்' : 'Normal & Festive Silk-Thread Bangles'}</h2>
              </div>
              <Link className="text-link" href="/bangles?occasion=Festive">
                {tamil ? 'அனைத்தையும் பாருங்கள் →' : 'View all bangles →'}
              </Link>
            </div>
            <div className="product-grid">
              {normalBangles.map((product, index) => (
                <StaggerReveal key={product.slug} delay={index * 0.05}>
                  <ProductCard product={product} index={index} />
                </StaggerReveal>
              ))}
            </div>
          </ScrollReveal>
        </section>
      )}

      {/* Chapter 2: Premium Bridal Bangles */}
      <section className="section">
        <ScrollReveal className="wrap">
          <div className="section-head">
            <div>
              <span className="story-chapter-pill">
                {tamil ? 'அத்தியாயம் 02 · பிரீமியம் மணப்பெண் தொகுப்பு' : 'Chapter 02 · Premium Bridal Edit'}
              </span>
              <h2>{tamil ? 'உங்கள் வாழ்க்கையின் பொன்னான நாட்களுக்கு' : 'Premium Bridal & Heirloom Sets'}</h2>
            </div>
            <Link className="text-link" href="/bangles?occasion=Bridal">
              {tamil ? 'மணப்பெண் தொகுப்பைப் பாருங்கள் →' : 'Discover bridal sets →'}
            </Link>
          </div>
          <div className="product-grid">
            {premiumBangles.map((product, index) => (
              <StaggerReveal key={product.slug} delay={index * 0.05}>
                <ProductCard product={product} index={index} />
              </StaggerReveal>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* Hair accessories */}
      <section className="section">
        <ScrollReveal className="wrap">
          <div className="section-head">
            <div>
              <span className="story-chapter-pill">
                {tamil ? 'கைவினை கூந்தல் அலங்காரம்' : 'Handmade hair accessories'}
              </span>
              <h2>{tamil ? 'தாமரை ஹேர்பின்கள், முத்து சீப்புகள் & வங்கி' : 'Handmade Hairpins & Bridal Adornments'}</h2>
            </div>
            <Link className="text-link" href="/hair-accessories">
              {tamil ? 'கூந்தல் அலங்காரங்களைப் பாருங்கள் →' : 'Explore hair accessories →'}
            </Link>
          </div>

          {hairAccessories.length > 0 && (
            <div className="product-grid">
              {hairAccessories.map((product, index) => (
                <StaggerReveal key={product.slug} delay={index * 0.05}>
                  <ProductCard product={product} index={index} />
                </StaggerReveal>
              ))}
            </div>
          )}
        </ScrollReveal>
      </section>

      <section className="section section-wine">
        <ScrollReveal className="wrap">
          <div className="custom-order-callout">
            <div>
              <span className="eyebrow">{tamil ? 'உங்கள் சேலைக்கேற்ற வடிவம்' : 'Designed around your saree'}</span>
              <h2>{tamil ? 'உங்கள் தருணத்திற்கான தனிப்பயன் வளையல்கள்' : 'A custom bangle set for your moment'}</h2>
              <p>
                {tamil
                  ? 'நிறம், அளவு, கல் வேலைப்பாடு மற்றும் உங்கள் குறிப்பு படத்தை பகிருங்கள். ஸ்டுடியோ உங்கள் உண்மையான தேவையை உறுதிப்படுத்தும்.'
                  : 'Share your colour, size, stone preference, and a reference photo. The studio will confirm your actual requirements before making the piece.'}
              </p>
            </div>
            <Link className="button gold" href="/custom-order">
              {tamil ? 'தனிப்பயன் ஆர்டரைத் தொடங்குங்கள்' : 'Start a custom request'} <ArrowRight size={17} />
            </Link>
          </div>
        </ScrollReveal>
      </section>

      {/* Studio gallery */}
      <section className="section section-blush">
        <ScrollReveal className="wrap">
          <div className="section-head">
            <div>
              <span className="story-chapter-pill">
                {tamil ? 'அத்தியாயம் 05 · வாடிக்கையாளர் படைப்புகள்' : 'Chapter 05 · Customer Creations & Craft'}
              </span>
              <h2>{tamil ? 'பொறுமையாக உருவாக்கப்பட்டு, என்றும் நினைவில் நிற்கும்' : 'Made Slowly, Worn Forever'}</h2>
            </div>
            <Link className="text-link" href="/about">
              {tamil ? 'எங்கள் கைவினைப் பற்றி →' : 'More about our craft →'}
            </Link>
          </div>
          <div className="gallery-grid boutique-gallery">
            {gallery.map((product) => (
              <Link href={`/product/${product.slug}`} className="gallery-tile" key={product.slug}>
                <Image
                  src={getProductDisplayImage(product.slug, product.image)}
                  alt={product.name}
                  fill
                  loading="eager"
                  sizes="(max-width: 767px) 44vw, 22vw"
                />
                <span>{product.name}</span>
              </Link>
            ))}
          </div>
          <p className="gallery-note">
            {tamil
              ? 'ஜெயா பிரைடல் பேங்கிள்ஸ் ஸ்டுடியோவின் கைவினை வடிவங்கள்.'
              : 'Handcrafted designs from the Jaya Bridal Bangles studio.'}
          </p>
        </ScrollReveal>
      </section>

      {/* Community Reviews */}
      <section className="section">
        <ScrollReveal className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">{tamil ? 'வாடிக்கையாளர் அன்பு' : 'Kind words from our community'}</span>
              <h2>{tamil ? 'மகிழ்ச்சியான தருணங்கள்' : 'Little moments, loved'}</h2>
            </div>
            <Link className="text-link" href="/reviews">
              {tamil ? 'அனைத்துக் கருத்துகளும் →' : 'Read every note →'}
            </Link>
          </div>
          {reviews.length > 0 ? (
            <ReviewsCarousel reviews={reviews} />
          ) : (
            <div className="bridal-edit">
              <div>
                <span className="bridal-flower" aria-hidden="true">
                  ✦
                </span>
                <h3>{tamil ? 'உங்கள் அனுபவத்தைப் பகிருங்கள்' : 'Crafted for memories worth sharing'}</h3>
                <p>
                  {tamil
                    ? 'உரிமையாளர் ஸ்டுடியோவில் அங்கீகரிக்கப்பட்ட வாடிக்கையாளர் கருத்துகள் வெளியிடப்பட்டதும் இங்கே தோன்றும்.'
                    : 'Verified customer notes published from the studio appear right here as orders are delivered and reviewed.'}
                </p>
                <Link className="button secondary" href="/custom-order">
                  {tamil ? 'தனிப்பயன் வடிவமைப்பைத் தொடங்குங்கள்' : 'Design your piece'} <ArrowRight size={16} />
                </Link>
              </div>
              <div className="bridal-mini-grid">
                {gallery.slice(0, 3).map((product) => (
                  <Link href={`/product/${product.slug}`} key={`rev-${product.slug}`}>
                    <Image
                      src={getProductDisplayImage(product.slug, product.image)}
                      alt={product.name}
                      fill
                      loading="eager"
                      sizes="(max-width: 767px) 28vw, 16vw"
                    />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </ScrollReveal>
      </section>

      {/* Free Online Learning Academy Banner */}
      <section className="section bottom-pad">
        <ScrollReveal className="wrap">
          <div className="class-banner">
            <div>
              <span className="eyebrow">
                <GraduationCap size={15} /> {tamil ? 'எங்கள் ஸ்டுடியோவின் பரிசு' : 'A gift from our studio'}
              </span>
              <h2>{tamil ? 'பட்டு நூல் வளையல் கலையைக் கற்றுக்கொள்ளுங்கள்' : 'Learn the art of silk-thread bangles'}</h2>
              <p>
                {tamil
                  ? 'வீட்டிலிருந்தபடியே படிப்படியாகக் கற்றுக்கொள்ள இலவச முன்னோட்டப் பாடங்கள், பொருள் பட்டியல் மற்றும் மாணவர் டாஷ்போர்டு.'
                  : 'A step-by-step workshop for curious hands and creative hearts. Watch the free preview, sign in, and save your lesson progress.'}
              </p>
            </div>
            <Link href="/class" className="button gold">
              {tamil ? 'வகுப்பைப் பாருங்கள்' : 'Explore the free class'} <ArrowRight size={17} />
            </Link>
          </div>
        </ScrollReveal>
      </section>

      {/* Studio Quick Portals */}
      <section className="section portal-hub">
        <ScrollReveal className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">{tamil ? 'அனைத்தும் ஒரே இடத்தில்' : 'One place for every step'}</span>
              <h2>{tamil ? 'உங்களுக்குத் தேவையான போர்ட்டல்' : 'Choose your portal'}</h2>
            </div>
            <p>
              {tamil
                ? 'கடை, தனிப்பயன் ஆர்டர், வகுப்பு, பரிசுகள் மற்றும் சலுகைகளைப் பாருங்கள்.'
                : 'Browse designs, create a custom piece, join a class, track an order, or see gifts and offers.'}
            </p>
          </div>
          <div className="portal-grid">
            {portals.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} className="portal-card">
                  <span className="portal-icon">
                    <Icon size={21} />
                  </span>
                  <span className="portal-card-title">{item.title}</span>
                  <span className="portal-card-copy">{item.copy}</span>
                  <span className="portal-arrow">
                    <ArrowRight size={17} />
                  </span>
                </Link>
              );
            })}
          </div>
        </ScrollReveal>
      </section>

      {/* Concierge Contact CTA */}
      <section className="section contact-cta">
        <div className="wrap contact-cta-inner">
          <div>
            <span className="eyebrow">{tamil ? 'உதவி வேண்டுமா?' : 'A little help, whenever you need it'}</span>
            <h2>{tamil ? 'அழகானதை ஒன்றாக உருவாக்கலாம்.' : 'Let’s create something lovely.'}</h2>
            <p>
              {tamil
                ? 'உங்கள் சேலை நிறம், நிகழ்வு தேதி அல்லது மனதில் உள்ள வடிவத்தைப் பற்றிச் சொல்லுங்கள்.'
                : 'Tell us about your outfit, event date, or an idea you’ve been dreaming about.'}
            </p>
          </div>
          <div className="hero-actions" style={{ marginTop: 0 }}>
            {phone && (
              <a
                className="button gold"
                href={`https://wa.me/${phone}?text=${encodeURIComponent(
                  'Vanakkam! I would love help with a custom bangle design.'
                )}`}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={18} /> {t.whatsapp}
              </a>
            )}
            <Link className="button secondary" href="/contact">
              {tamil ? 'ஸ்டுடியோவைத் தொடர்புகொள்ளுங்கள்' : 'Contact the studio'}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
