'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, TouchEvent } from 'react';
import gsap from 'gsap';
import { ArrowRight, ChevronLeft, ChevronRight, Play, ShoppingBag, Sparkles } from 'lucide-react';
import { getProductDisplayImage, getProductHeroVisual, type HeroTheme } from '@/lib/product-visuals';

type FeaturedProduct = {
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
  options: string;
};

const themeColors: Record<HeroTheme, Record<string, string>> = {
  rose: {
    background: 'linear-gradient(142deg, #421323 0%, #7A1838 56%, #59112A 100%)',
    foreground: '#F7F0E5',
    muted: '#EDD5DE',
    accent: '#D6AE63',
    glow: 'rgba(217, 140, 165, 0.42)',
    chipBg: 'rgba(247, 240, 229, 0.12)',
  },
  emerald: {
    background: 'linear-gradient(142deg, #102D22 0%, #1B4E3C 58%, #13392C 100%)',
    foreground: '#F7F0E5',
    muted: '#D2E7DA',
    accent: '#D6AE63',
    glow: 'rgba(214, 174, 99, 0.36)',
    chipBg: 'rgba(247, 240, 229, 0.12)',
  },
  pearl: {
    background: 'linear-gradient(142deg, #F7F0E5 0%, #EFE3CE 60%, #F7F0E5 100%)',
    foreground: '#29211F',
    muted: '#5D4C4E',
    accent: '#A77B38',
    glow: 'rgba(214, 174, 99, 0.34)',
    chipBg: 'rgba(66, 19, 35, 0.08)',
  },
  pink: {
    background: 'linear-gradient(142deg, #54172E 0%, #8C2B51 58%, #6B1F3B 100%)',
    foreground: '#F7F0E5',
    muted: '#F3D6E0',
    accent: '#D98CA5',
    glow: 'rgba(217, 140, 165, 0.46)',
    chipBg: 'rgba(247, 240, 229, 0.12)',
  },
  gold: {
    background: 'linear-gradient(142deg, #3D2812 0%, #6D4B22 58%, #4F3516 100%)',
    foreground: '#F7F0E5',
    muted: '#F0DEC0',
    accent: '#D6AE63',
    glow: 'rgba(214, 174, 99, 0.44)',
    chipBg: 'rgba(247, 240, 229, 0.12)',
  },
};

export function FeaturedProductStage({
  products,
  tamil,
  autoAdvanceSeconds = 8,
}: {
  products: FeaturedProduct[];
  tamil: boolean;
  autoAdvanceSeconds?: number;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [manualTick, setManualTick] = useState(0);
  const [isInView, setIsInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const stageRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const touchStartX = useRef<number | null>(null);
  const reducedMotion = useReducedMotionPreference();
  const product = products[activeIndex] || products[0];
  const visual = useMemo(() => getProductHeroVisual(product), [product]);
  const hasVideo = Boolean(visual.heroVideo || visual.heroVideoMobile) && !videoFailed;
  const colors = themeColors[visual.theme];
  const intervalMs = Math.max(4000, Math.min(20000, (Number(autoAdvanceSeconds) || 8) * 1000));

  useEffect(() => {
    setVideoFailed(false);
  }, [product.slug]);

  useEffect(() => {
    const onVisibilityChange = () => setIsTabVisible(document.visibilityState === 'visible');
    onVisibilityChange();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsInView(entry.isIntersecting);
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (products.length < 2) return;
    const nextProduct = products[(activeIndex + 1) % products.length];
    if (!nextProduct) return;
    const nextVisual = getProductHeroVisual(nextProduct);
    if (nextVisual.poster) {
      const preloader = new window.Image();
      preloader.src = nextVisual.poster;
    }
  }, [activeIndex, products]);

  useEffect(() => {
    if (reducedMotion || !isInView || !isTabVisible || products.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % products.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs, isInView, isTabVisible, manualTick, products.length, reducedMotion]);

  useEffect(() => {
    if (!hasVideo || reducedMotion) return;
    const video = videoRef.current;
    if (video) void video.play().catch(() => {});
  }, [hasVideo, product.slug, reducedMotion]);

  useLayoutEffect(() => {
    if (reducedMotion || !stageRef.current) return;
    const context = gsap.context(() => {
      gsap.killTweensOf('[data-featured-media], [data-featured-copy] > *');
      gsap.fromTo(
        '[data-featured-media]',
        { opacity: 0.55, scale: 1.03 },
        { opacity: 1, scale: 1, duration: 0.55, ease: 'power3.out' }
      );
      gsap.fromTo(
        '[data-featured-copy] > *',
        { opacity: 0.12, y: 10 },
        { opacity: 1, y: 0, duration: 0.4, stagger: 0.04, ease: 'power2.out', delay: 0.04 }
      );
    }, stageRef);
    return () => context.revert();
  }, [product.slug, reducedMotion]);

  function select(index: number) {
    setActiveIndex((index + products.length) % products.length);
    setManualTick((tick) => tick + 1);
  }

  function move(direction: -1 | 1) {
    setActiveIndex((current) => (current + direction + products.length) % products.length);
    setManualTick((tick) => tick + 1);
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = touchStartX.current;
    const end = event.changedTouches[0]?.clientX;
    touchStartX.current = null;
    if (start == null || end == null || Math.abs(end - start) < 36) return;
    move(end < start ? 1 : -1);
  }

  return (
    <section
      ref={stageRef}
      className="featured-product-stage"
      data-theme={visual.theme}
      style={
        {
          '--featured-background': colors.background,
          '--featured-foreground': colors.foreground,
          '--featured-muted': colors.muted,
          '--featured-accent': colors.accent,
          '--featured-glow': colors.glow,
          '--featured-chip-bg': colors.chipBg,
        } as CSSProperties
      }
      aria-label={tamil ? 'முதன்மை மணப்பெண் தொகுப்புகள்' : 'Featured bridal creations'}
    >
      <div className="featured-stage-orbit" aria-hidden="true" />
      <div className="featured-stage-grid wrap">
        <div data-featured-copy className="featured-stage-copy" aria-live="polite">
          <span className="featured-kicker">
            <Sparkles size={13} />{' '}
            {tamil ? 'ஜெயா பிரைடல் பேங்கிள்ஸ் · சிறப்புத் தொகுப்பு' : 'Jaya Bridal Bangles · Boutique Signature'}
          </span>
          <h1>{product.name}</h1>
          <p className="featured-product-meta">
            {product.category} · {product.occasion} · {product.color}
          </p>
          <p className="featured-product-description">{product.description}</p>
          <div className="featured-price-row">
            <strong>₹{product.price.toLocaleString('en-IN')}</strong>
            <span>
              {product.stock > 0
                ? tamil
                  ? `${product.stock} கையிருப்பில்`
                  : `${product.stock} available in studio`
                : tamil
                  ? 'ஆர்டருக்கு ஏற்ப தயாரிக்கப்படும்'
                  : 'Crafted to order'}
            </span>
          </div>
          <div className="featured-stage-actions">
            <Link className="button gold" href={`/product/${product.slug}`}>
              {tamil ? 'வடிவத்தைப் பாருங்கள்' : 'View product'} <ArrowRight size={17} />
            </Link>
            <Link className="featured-shop-link" href="/bangles">
              <ShoppingBag size={16} /> {tamil ? 'தொகுப்பைப் பாருங்கள்' : 'Explore collection'}
            </Link>
          </div>
        </div>

        <div
          className={`featured-stage-media-shell ${hasVideo ? 'has-film' : 'has-photo-depth'}`}
          data-featured-media
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          aria-roledescription="carousel"
          aria-label={tamil ? `${product.name} காட்சி` : `${product.name} presentation`}
        >
          <div className="featured-stage-light" aria-hidden="true" />
          {hasVideo ? (
            <video
              ref={videoRef}
              key={product.slug}
              className="featured-stage-video"
              poster={visual.poster}
              autoPlay={!reducedMotion}
              muted
              loop
              playsInline
              preload="metadata"
              onError={() => setVideoFailed(true)}
            >
              {visual.heroVideoMobile && <source src={visual.heroVideoMobile} media="(max-width: 767px)" />}
              {visual.heroVideo && <source src={visual.heroVideo} />}
            </video>
          ) : (
            <div className="featured-stage-photo-plane" aria-hidden="true">
              <Image
                className="featured-stage-image"
                src={visual.poster}
                alt=""
                fill
                priority
                sizes="(max-width: 767px) 100vw, 56vw"
              />
            </div>
          )}
          <button
            className="featured-stage-arrow is-previous"
            type="button"
            onClick={() => move(-1)}
            aria-label={tamil ? 'முந்தைய வடிவம்' : 'Previous featured product'}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <button
            className="featured-stage-arrow is-next"
            type="button"
            onClick={() => move(1)}
            aria-label={tamil ? 'அடுத்த வடிவம்' : 'Next featured product'}
          >
            <ChevronRight aria-hidden="true" />
          </button>
          <div className="featured-stage-media-caption">
            {hasVideo ? (
              <>
                <Play size={13} fill="currentColor" /> {tamil ? 'தயாரிப்பு திரைப்படம்' : 'Atelier showcase'}
              </>
            ) : (
              <>{tamil ? 'கைவினை நேரடிப் புகைப்படம்' : 'Studio macro craftsmanship'}</>
            )}
          </div>
        </div>
      </div>

      {/* Click-driven Featured Product Selector Rail */}
      {products.length > 1 && (
        <div className="wrap featured-selector-bar">
          <div className="featured-selector-rail" role="tablist" aria-label={tamil ? 'முதன்மை வடிவத் தேர்வு' : 'Select featured product'}>
            {products.map((item, idx) => (
              <button
                key={item.slug}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                className={`featured-selector-item ${idx === activeIndex ? 'is-active' : ''}`}
                onClick={() => select(idx)}
              >
                <span className="featured-selector-thumb">
                  <Image
                    src={getProductDisplayImage(item.slug, item.image)}
                    alt=""
                    width={42}
                    height={42}
                    style={{ objectFit: 'cover' }}
                  />
                </span>
                <span className="featured-selector-text">
                  <strong>{item.name}</strong>
                  <small>₹{item.price.toLocaleString('en-IN')}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function useReducedMotionPreference() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  return reduced;
}
