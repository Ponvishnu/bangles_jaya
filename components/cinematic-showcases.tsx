'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowRight, Film, Layers } from 'lucide-react';
import { getProductDisplayImage } from '@/lib/product-visuals';
import { ScrollSequenceCanvas } from './scroll-sequence-canvas';
import type { SequenceFrame } from '@/lib/sequences';

type SimpleProduct = {
  slug: string;
  name: string;
  category: string;
  occasion: string;
  color: string;
  material: string;
  price: number;
  image: string;
  isDemo: number;
};

/**
 * Full-screen luxury bridal commercial first impression:
 * real MP4 studio showcase video (muted, autoplay, loop, playsInline) + minimal copy & 2 clear CTAs.
 */
export function CinematicHeroSection({
  tamil,
  eyebrow,
  title,
  subtitle,
  heroPoster,
  heroVideo,
  heroVideoMobile,
}: {
  tamil: boolean;
  eyebrow: string;
  title: string;
  subtitle: string;
  heroPoster: string;
  heroVideo: string;
  heroVideoMobile: string;
}) {
  const reduced = useReducedMotion();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const videoSrc = (isMobile ? heroVideoMobile || heroVideo : heroVideo) || '/videos/hero-bangle-showcase.mp4';

  return (
    <section
      className="commercial-hero"
      aria-label={tamil ? 'ஜெயா பிரைடல் பேங்கிள்ஸ் முதன்மைக் காட்சி' : 'Jaya Bridal Bangles luxury showcase'}
    >
      <div className="wrap commercial-hero-grid">
        <div className="commercial-hero-copy">
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p>{subtitle}</p>
          <div className="hero-actions">
            <Link className="button" href="/bangles">
              {tamil ? 'வளையல்களைப் பாருங்கள்' : 'Explore the collection'} <ArrowRight size={17} />
            </Link>
            <Link className="button secondary" href="/custom-order">
              {tamil ? 'உங்கள் வடிவத்தை உருவாக்குங்கள்' : 'Customize your bangle'}
            </Link>
          </div>
        </div>

        <div className="commercial-hero-stage">
          <div className="commercial-hero-halo" aria-hidden="true" />
          <div className="commercial-hero-frame">
            {reduced ? (
              <Image
                src={heroPoster}
                alt={tamil ? 'மணப்பெண் தங்க வளையல் தொகுப்பு' : 'Handcrafted bridal bangle centerpiece'}
                fill
                priority
                sizes="(max-width: 767px) 92vw, 48vw"
                style={{ objectFit: 'cover' }}
              />
            ) : (
              <video
                key={videoSrc}
                className="commercial-hero-video"
                src={videoSrc}
                poster={heroPoster}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Scroll-controlled photorealistic Bangle Transformation Canvas sequence + toggleable studio macro video reel.
 */
export function BangleTransformationHero({
  tamil,
  initialFrames,
  macroVideoUrl = '/videos/bridal-bangle-macro.mp4',
}: {
  tamil: boolean;
  initialFrames: SequenceFrame[];
  macroVideoUrl?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [frames, setFrames] = useState<SequenceFrame[]>(initialFrames);
  const [stageIndex, setStageIndex] = useState(0);
  const [mode, setMode] = useState<'sequence' | 'video'>('sequence');

  useEffect(() => {
    setFrames(initialFrames);
  }, [initialFrames]);

  useEffect(() => {
    fetch('/api/sequences', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.['hero-bangle']?.frames?.length) {
          setFrames(data['hero-bangle'].frames);
        }
      })
      .catch(() => {});
  }, []);

  const handleProgress = useCallback((idx: number) => {
    setStageIndex((prev) => (prev === idx ? prev : idx));
  }, []);

  const jumpToStage = (index: number) => {
    setMode('sequence');
    const el = containerRef.current;
    if (!el || frames.length <= 1) return;
    const rect = el.getBoundingClientRect();
    const docTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetY = docTop + (index / (frames.length - 1)) * scrollable;
    window.scrollTo({ top: targetY, behavior: reduced ? 'auto' : 'smooth' });
  };

  const activeFrame = frames[stageIndex] || frames[0];
  const activeLabel = (tamil ? activeFrame?.labelTa : activeFrame?.label) || activeFrame?.label || '';

  return (
    <section
      ref={containerRef}
      className={reduced || mode === 'video' ? 'section' : 'cinematic-hero-track'}
      aria-label={tamil ? 'வளையல் வடிவமாற்றக் காட்சி' : 'Bangle craftsmanship transformation'}
    >
      <div className={reduced || mode === 'video' ? '' : 'cinematic-hero-sticky'}>
        <div className="wrap cinematic-theatre-grid">
          <div className="cinematic-stage-frame">
            <div className="cinematic-halo" aria-hidden="true" />
            <div className="cinematic-photo-stage">
              {mode === 'video' && !reduced ? (
                <video
                  className="commercial-hero-video"
                  src={macroVideoUrl}
                  poster={frames[frames.length - 1]?.url || '/sequences/bangle/bangle_004.webp'}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                />
              ) : (
                <ScrollSequenceCanvas
                  frames={frames}
                  triggerRef={containerRef}
                  activeIndex={stageIndex}
                  onProgressChange={handleProgress}
                  aspectRatio="1 / 1"
                  alt={activeLabel || 'Handcrafted bridal bangle transformation'}
                  priority
                />
              )}
            </div>
            <div className="hero-stamp cinematic-stamp">
              <strong>{activeLabel}</strong>
              <span>{tamil ? 'உங்கள் சிறப்பான நாளுக்காக' : 'Consistent geometry & studio finish'}</span>
            </div>
          </div>

          <div className="cinematic-theatre-story">
            <span className="story-chapter-pill">
              {tamil ? 'வளையல் உருவாக்கக் காட்சி' : 'The transformation craft'}
            </span>
            <h2>
              {tamil
                ? 'தங்க அடித்தளத்திலிருந்து மணப்பெண் அழகாக'
                : 'From pure gold bangle to bridal heirloom'}
            </h2>
            <p>
              {tamil
                ? 'பாரம்பரிய தங்க வளையலில் பட்டு நூல் சுற்றப்பட்டு, கெம்ப் கற்கள் மற்றும் முத்து வேலைப்பாடுகள் சேரும் காட்சியை உருட்டிப் பாருங்கள்.'
                : 'Scroll smoothly to guide the camera from a traditional forged gold bangle into luminous silk-thread wrapping, ruby Kemp bezels, and pearl edging.'}
            </p>

            <div className="stage-narrative-card" aria-live="polite">
              <div className="stage-narrative-head">
                <span className="stage-badge">
                  {String(stageIndex + 1).padStart(2, '0')} / {String(frames.length).padStart(2, '0')} · {activeLabel}
                </span>
                <div className="mode-toggle-group">
                  <button
                    type="button"
                    className={`mode-pill ${mode === 'sequence' ? 'is-active' : ''}`}
                    onClick={() => setMode('sequence')}
                  >
                    <Layers size={13} /> {tamil ? 'உருட்டு காட்சி' : 'Scroll scrub'}
                  </button>
                  {!reduced && (
                    <button
                      type="button"
                      className={`mode-pill ${mode === 'video' ? 'is-active' : ''}`}
                      onClick={() => setMode('video')}
                    >
                      <Film size={13} /> {tamil ? 'வீடியோ' : 'Macro film'}
                    </button>
                  )}
                </div>
              </div>
              <div className="stage-dots" role="tablist" aria-label="Transformation stages">
                {frames.map((frame, idx) => (
                  <button
                    key={frame.id}
                    type="button"
                    role="tab"
                    aria-selected={stageIndex === idx}
                    aria-label={`${idx + 1} ${tamil ? frame.labelTa : frame.label}`}
                    className={`stage-dot ${stageIndex === idx ? 'is-active' : idx < stageIndex ? 'is-passed' : ''}`}
                    onClick={() => jumpToStage(idx)}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CustomizedBangleEvolution({
  products,
  initialFrames,
  tamil,
}: {
  products: SimpleProduct[];
  initialFrames: SequenceFrame[];
  tamil: boolean;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [frames, setFrames] = useState<SequenceFrame[]>(initialFrames);
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    setFrames(initialFrames);
  }, [initialFrames]);

  useEffect(() => {
    fetch('/api/sequences', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.['customized-bangles']?.frames?.length) {
          setFrames(data['customized-bangles'].frames);
        }
      })
      .catch(() => {});
  }, []);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start end', 'end start'],
  });
  const beamScale = useSpring(useTransform(scrollYProgress, [0.15, 0.78], [0.08, 1]), {
    stiffness: 110,
    damping: 22,
  });

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    if (v > 0.15 && v < 0.85 && frames.length) {
      const autoIdx = Math.min(frames.length - 1, Math.max(0, Math.floor(((v - 0.15) / 0.7) * frames.length)));
      setSelectedIdx(autoIdx);
    }
  });

  const spotlightProduct = products[selectedIdx % Math.max(1, products.length)] || products[0];
  const activeFrame = frames[selectedIdx % Math.max(1, frames.length)] || frames[0];
  const previewUrl =
    activeFrame?.url ||
    (spotlightProduct ? getProductDisplayImage(spotlightProduct.slug, spotlightProduct.image) : '/products/jaya-bangle-gold.webp');

  return (
    <div ref={trackRef} className="evolution-shell">
      <div className="evolution-progress-bar" aria-hidden="true">
        <motion.span style={{ scaleX: reduced ? 1 : beamScale }} />
      </div>

      <div className="evolution-grid">
        <div
          className="evolution-steps"
          role="tablist"
          aria-label={tamil ? 'வளையல் பரிணாம நிலைகள்' : 'Customized bangle transformation stages'}
        >
          {frames.map((frame, idx) => {
            const title = (tamil ? frame.labelTa : frame.label) || frame.label;
            const prod = products[idx % Math.max(1, products.length)];
            return (
              <button
                key={frame.id}
                type="button"
                role="tab"
                aria-selected={selectedIdx === idx}
                onClick={() => setSelectedIdx(idx)}
                className={`evolution-step-btn ${selectedIdx === idx ? 'is-active' : ''}`}
              >
                <span className="evolution-step-num">{String(idx + 1).padStart(2, '0')}</span>
                <div>
                  <strong>{title}</strong>
                  <span>{prod ? `${prod.color} · ${prod.material}` : frame.filename}</span>
                </div>
              </button>
            );
          })}
        </div>

        {spotlightProduct && (
          <div className="evolution-spotlight">
            <div className="evolution-spotlight-img">
              <Image
                src={previewUrl}
                alt={activeFrame?.label || spotlightProduct.name}
                fill
                loading="eager"
                sizes="(max-width: 767px) 88vw, 34vw"
              />
              <span className="product-badge">
                {(tamil ? activeFrame?.labelTa : activeFrame?.label) || spotlightProduct.occasion}
              </span>
            </div>
            <div className="evolution-spotlight-meta">
              <span className="eyebrow">
                {spotlightProduct.color} · {spotlightProduct.material}
              </span>
              <h3>{spotlightProduct.name}</h3>
              <p>
                {tamil
                  ? 'உங்கள் சேலை நிறம், வளையல் அளவு (2.2 – 2.8), மற்றும் கெம்ப்/முத்து அலங்காரங்களுடன் தனிப்பயனாக்கலாம்.'
                  : 'Customize thread shades, bangle size (2.2–2.8), and Kemp or pearl detailing around this studio design.'}
              </p>
              <div className="evolution-spotlight-foot">
                <strong>₹{spotlightProduct.price.toLocaleString('en-IN')}</strong>
                <Link className="button small" href={`/product/${spotlightProduct.slug}`}>
                  {tamil ? 'வடிவமைக்கவும்' : 'Customize this piece'} <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function HairpinTransformationTheatre({
  initialFrames,
  tamil,
  hairpinVideoUrl = '/videos/hairpin-showcase.mp4',
}: {
  initialFrames: SequenceFrame[];
  tamil: boolean;
  hairpinVideoUrl?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [frames, setFrames] = useState<SequenceFrame[]>(initialFrames);
  const [stageIdx, setStageIdx] = useState(0);
  const [mode, setMode] = useState<'sequence' | 'video'>('sequence');

  useEffect(() => {
    setFrames(initialFrames);
  }, [initialFrames]);

  useEffect(() => {
    fetch('/api/sequences', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.hairpins?.frames?.length) {
          setFrames(data.hairpins.frames);
        }
      })
      .catch(() => {});
  }, []);

  const handleProgress = useCallback((idx: number) => {
    setStageIdx((prev) => (prev === idx ? prev : idx));
  }, []);

  const jumpTo = (idx: number) => {
    setMode('sequence');
    const el = ref.current;
    if (!el || frames.length <= 1) return;
    const rect = el.getBoundingClientRect();
    const docTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    window.scrollTo({ top: docTop + (idx / (frames.length - 1)) * scrollable, behavior: reduced ? 'auto' : 'smooth' });
  };

  const active = frames[stageIdx] || frames[0];
  const activeTitle = (tamil ? active?.labelTa : active?.label) || active?.label || '';

  return (
    <div ref={ref} className={reduced || mode === 'video' ? '' : 'hairpin-theatre-track'}>
      <div className="hairpin-theatre-sticky">
        <div className="hairpin-stage-layout">
          <div className="hairpin-visual-box">
            {mode === 'video' && !reduced ? (
              <video
                className="commercial-hero-video"
                src={hairpinVideoUrl}
                poster={frames[frames.length - 1]?.url || '/sequences/hairpin/hairpin_003.webp'}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
              />
            ) : (
              <ScrollSequenceCanvas
                frames={frames}
                triggerRef={ref}
                activeIndex={stageIdx}
                onProgressChange={handleProgress}
                aspectRatio="1 / 1"
                alt={activeTitle || 'Bridal hairpin transformation'}
              />
            )}
          </div>

          <div className="hairpin-story-panel">
            <div className="stage-narrative-head" style={{ marginBottom: 10 }}>
              <span className="stage-badge">
                {String(stageIdx + 1).padStart(2, '0')} / {String(frames.length).padStart(2, '0')} · {activeTitle}
              </span>
              <div className="mode-toggle-group">
                <button
                  type="button"
                  className={`mode-pill ${mode === 'sequence' ? 'is-active' : ''}`}
                  onClick={() => setMode('sequence')}
                >
                  <Layers size={13} /> {tamil ? 'உருட்டு' : 'Scrub'}
                </button>
                {!reduced && (
                  <button
                    type="button"
                    className={`mode-pill ${mode === 'video' ? 'is-active' : ''}`}
                    onClick={() => setMode('video')}
                  >
                    <Film size={13} /> {tamil ? 'வீடியோ' : 'Film'}
                  </button>
                )}
              </div>
            </div>
            <h3>{activeTitle}</h3>
            <p>
              {tamil
                ? 'எளிய தங்கப் பின்னிலிருந்து தாமரை கெம்ப் கற்கள் மற்றும் முத்து அலங்காரத்துடன் மணப்பெண் கூந்தல் அணிகலனாக மாறும் படிப்படியான காட்சி.'
                : 'Scroll to watch a simple forged gold hairpin gain filigree lotus work, ruby Kemp stones, and freshwater pearl drops.'}
            </p>
            <div className="hairpin-step-list">
              {frames.map((frame, idx) => (
                <button
                  type="button"
                  key={frame.id}
                  onClick={() => jumpTo(idx)}
                  className={`hairpin-step-pill ${stageIdx === idx ? 'is-active' : ''}`}
                >
                  <strong>{String(idx + 1).padStart(2, '0')}</strong>
                  <span>{(tamil ? frame.labelTa : frame.label) || frame.label}</span>
                </button>
              ))}
            </div>
            <Link className="button" href="/hair-accessories" style={{ marginTop: 18 }}>
              {tamil ? 'கூந்தல் அலங்காரங்களைப் பாருங்கள்' : 'Explore hairpins & combs'} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
