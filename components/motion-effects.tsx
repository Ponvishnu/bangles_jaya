'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { MotionConfig, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Flower2 } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        key={pathname}
        className="page-transition"
        initial={reduced ? false : { opacity: 0.94, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.18, ease: 'easeOut' }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}

export function ScrollReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0.92, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: reduced ? 0 : 0.52, delay: reduced ? 0 : delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0.9, y: 18, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.06 }}
      transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function ParallaxVisual({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [-10, 14]);
  return (
    <motion.div ref={ref} className={className} style={{ y }}>
      {children}
    </motion.div>
  );
}

export function PageMotionEffects() {
  const sparkleRef = useRef<HTMLSpanElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      pathname.startsWith('/admin') ||
      pathname.startsWith('/class/dashboard') ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      syncTouch: false,
    });

    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Subtle non-pinned GSAP entrance animations for section headers & gold dividers
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.section-head').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0.72, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            ease: 'power2.out',
            scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          }
        );
      });
    });

    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [pathname]);

  useEffect(() => {
    const sparkle = sparkleRef.current;
    if (
      !sparkle ||
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    let frame = 0;
    let hideTimer = 0;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        sparkle.style.transform = `translate3d(${event.clientX - 6}px, ${event.clientY - 6}px, 0) rotate(${Math.random() * 24 - 12}deg)`;
        sparkle.style.opacity = '0.85';
        window.clearTimeout(hideTimer);
        hideTimer = window.setTimeout(() => {
          if (sparkle) sparkle.style.opacity = '0';
        }, 160);
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
      window.clearTimeout(hideTimer);
    };
  }, []);

  return <span ref={sparkleRef} className="cursor-sparkle" aria-hidden="true">✦</span>;
}

const petalGlyphs = ['✿', '❀', '✾', '✿'];
export function HeroAtmosphere() {
  const reduced = useReducedMotion();
  return (
    <div className="hero-atmosphere" aria-hidden="true">
      <div className="hero-floral-corner">
        <Flower2 size={38} />
        <Flower2 size={24} />
        <span>✦</span>
      </div>
      <div className="hero-petals">
        {petalGlyphs.map((glyph, index) => (
          <motion.span
            key={index}
            className={`floating-petal petal-${index + 1}`}
            animate={
              reduced
                ? undefined
                : { y: [0, 380], x: [0, index % 2 ? -14 : 16, 2], rotate: [0, 120, 260], opacity: [0, 0.55, 0.4, 0] }
            }
            transition={{ duration: 14 + index * 2, delay: index * 2.5, repeat: Infinity, ease: 'linear' }}
          >
            {glyph}
          </motion.span>
        ))}
      </div>
    </div>
  );
}
