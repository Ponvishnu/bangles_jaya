'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import gsap from 'gsap';
import { getProductDisplayImage } from '@/lib/product-visuals';
import type { CollectionThemeConfig } from '@/lib/collection-themes';

type CatalogProduct = {
  slug: string;
  name: string;
  category: string;
  occasion: string;
  color: string;
  material: string;
  price: number;
  stock: number;
  image: string;
  description: string;
  featured: number;
  isDemo: number;
};

function matchesTheme(slug: string, p: CatalogProduct) {
  switch (slug) {
    case 'bridal-rose':
      return p.category === 'Bangles' && (p.occasion.toLowerCase() === 'bridal' || /rose|ruby|bridal/i.test(p.name));
    case 'emerald-heritage':
      return /green|emerald|mango/i.test(`${p.color} ${p.name}`);
    case 'golden-tradition':
      return /gold|temple|kada|antique/i.test(`${p.color} ${p.material} ${p.name}`);
    case 'pearl-royal':
      return /pearl|ivory|jasmine|moonlight/i.test(`${p.color} ${p.material} ${p.name}`);
    case 'pink-signature':
      return /pink|rose|lotus/i.test(`${p.color} ${p.material} ${p.name}`);
    case 'kemp-couture':
      return /kemp|red|crimson/i.test(`${p.color} ${p.material} ${p.name}`);
    case 'designer-hairpins':
      return p.category === 'Hair Accessories';
    case 'handmade-keepsakes':
      return p.occasion.toLowerCase() === 'gifting' || p.isDemo === 1;
    default:
      return true;
  }
}

function isDarkBackground(bg: string) {
  const hexMatch = bg.match(/#([0-9a-fA-F]{6})/);
  if (!hexMatch) return false;
  const hex = hexMatch[1];
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 120;
}

export function CollectionStory({
  products,
  initialThemes = [],
  tamil,
}: {
  products: CatalogProduct[];
  initialThemes?: CollectionThemeConfig[];
  tamil: boolean;
}) {
  const [themes, setThemes] = useState<CollectionThemeConfig[]>(initialThemes);
  const [activeSlug, setActiveSlug] = useState<string>(initialThemes[0]?.slug || 'bridal-rose');
  const stageRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setThemes(initialThemes);
  }, [initialThemes]);

  useEffect(() => {
    fetch('/api/themes', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setThemes(data);
        }
      })
      .catch(() => {});
  }, []);

  const activeTheme = useMemo(
    () => themes.find((t) => t.slug === activeSlug) || themes[0],
    [themes, activeSlug]
  );

  const items = useMemo(() => {
    if (!activeTheme) return products.slice(0, 6);
    const matched = products.filter((p) => matchesTheme(activeTheme.slug, p));
    return (matched.length ? matched : products).slice(0, 6);
  }, [products, activeTheme]);

  const lead = items[0] || products[0];

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!stageRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        stageRef.current,
        { opacity: 0.45, y: 12 },
        { opacity: 1, y: 0, duration: 0.44, ease: 'power2.out' }
      );
      if (railRef.current) {
        gsap.fromTo(
          railRef.current.children,
          { opacity: 0.55, y: 10 },
          { opacity: 1, y: 0, duration: 0.35, stagger: 0.04, ease: 'power2.out' }
        );
      }
    });
    return () => ctx.revert();
  }, [activeTheme?.slug]);

  if (!activeTheme) return null;

  const darkSurface = isDarkBackground(activeTheme.background);
  const sectionHref =
    activeTheme.slug === 'designer-hairpins'
      ? '/hair-accessories'
      : activeTheme.slug === 'handmade-keepsakes'
        ? '/gifts'
        : '/bangles';

  return (
    <section
      className={`collection-story-section section ${darkSurface ? 'is-dark-theme' : 'is-light-theme'}`}
      data-effect={activeTheme.effect}
      data-typography={activeTheme.typography}
      style={
        {
          background: activeTheme.background,
          '--collection-primary': activeTheme.primaryColor,
          '--collection-secondary': activeTheme.secondaryColor,
          '--collection-accent': activeTheme.accentColor,
        } as React.CSSProperties
      }
      aria-label={tamil ? 'தொகுப்புகளின் கதை' : 'Curated bridal collections'}
    >
      <div className="wrap">
        <div className="section-head">
          <div>
            <span className="eyebrow" style={{ color: activeTheme.accentColor }}>
              {tamil ? 'சிறப்புத் தொகுப்புகள்' : 'Collection identities'}
            </span>
            <h2 style={{ color: darkSurface ? '#F7F0E5' : '#29211F' }}>
              {tamil ? 'ஒவ்வொரு தருணத்திற்குமான தனித்துவ அழகு' : 'Signature colour edits & craft'}
            </h2>
          </div>
          <Link
            className="text-link"
            href={sectionHref}
            style={{ color: darkSurface ? activeTheme.accentColor : activeTheme.primaryColor }}
          >
            {tamil && activeTheme.nameTa ? activeTheme.nameTa : activeTheme.name} →
          </Link>
        </div>

        <div className="collection-pill-rail" role="tablist" aria-label="Collection themes">
          {themes.map((entry) => (
            <button
              key={entry.slug}
              type="button"
              role="tab"
              aria-selected={activeTheme.slug === entry.slug}
              className={`collection-story-tab ${activeTheme.slug === entry.slug ? 'is-active' : ''}`}
              onClick={() => setActiveSlug(entry.slug)}
            >
              <span
                className="collection-tab-swatch"
                style={{ background: entry.primaryColor, borderColor: entry.accentColor }}
                aria-hidden="true"
              />
              {tamil && entry.nameTa ? entry.nameTa : entry.name}
            </button>
          ))}
        </div>

        {lead && (
          <div ref={stageRef} className="collection-feature-panel">
            <div className="collection-feature-media">
              {activeTheme.videoUrl ? (
                <video
                  key={activeTheme.videoUrl}
                  src={activeTheme.videoUrl}
                  poster={activeTheme.bannerImage || getProductDisplayImage(lead.slug, lead.image)}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  className="commercial-hero-video"
                />
              ) : (
                <Image
                  src={activeTheme.bannerImage || getProductDisplayImage(lead.slug, lead.image)}
                  alt={lead.name}
                  fill
                  loading="eager"
                  sizes="(max-width: 767px) 92vw, 38vw"
                />
              )}
              <span className="product-badge">
                {tamil && activeTheme.nameTa ? activeTheme.nameTa : activeTheme.name}
              </span>
            </div>
            <div className="collection-feature-copy">
              <span className="eyebrow">
                {tamil && activeTheme.nameTa ? activeTheme.nameTa : activeTheme.name}
              </span>
              <h3>{tamil && activeTheme.nameTa ? activeTheme.nameTa : activeTheme.name}</h3>
              <p>{tamil && activeTheme.subtitleTa ? activeTheme.subtitleTa : activeTheme.subtitle}</p>
              <div className="collection-lead-meta">
                <strong>{lead.name}</strong>
                <span>
                  {lead.color} · {lead.material} · ₹{lead.price.toLocaleString('en-IN')}
                </span>
                <small>
                  {lead.stock > 0
                    ? tamil
                      ? `${lead.stock} கையிருப்பில்`
                      : `${lead.stock} available in studio`
                    : tamil
                      ? 'ஆர்டருக்கு ஏற்ப தயாரிப்பு'
                      : 'Made to order'}
                </small>
              </div>
              <div className="hero-actions" style={{ marginTop: 14 }}>
                <Link className="button small" href={`/product/${lead.slug}`}>
                  {tamil ? 'வடிவத்தைப் பாருங்கள்' : 'View piece'} <ArrowRight size={15} />
                </Link>
                <Link className="button secondary small" href={sectionHref}>
                  {tamil ? 'முழுத் தொகுப்பு' : 'Explore collection'}
                </Link>
              </div>
            </div>
          </div>
        )}

        <div ref={railRef} className="collection-horizontal-rail">
          {items.map((product) => (
            <Link key={product.slug} href={`/product/${product.slug}`} className="collection-rail-card">
              <div className="collection-rail-img">
                <Image
                  src={getProductDisplayImage(product.slug, product.image)}
                  alt={product.name}
                  fill
                  loading="eager"
                  sizes="(max-width: 767px) 58vw, 220px"
                />
                <span className="collection-rail-stock">
                  {product.stock > 0
                    ? tamil
                      ? 'கையிருப்பு'
                      : `${product.stock} left`
                    : tamil
                      ? 'ஆர்டர்'
                      : 'Custom'}
                </span>
              </div>
              <div className="collection-rail-meta">
                <span>
                  {product.color} · {product.material}
                </span>
                <strong>{product.name}</strong>
                <b>₹{product.price.toLocaleString('en-IN')}</b>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
