'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { SequenceFrame } from '@/lib/sequences';

let registered = false;

export function ScrollSequenceCanvas({
  frames,
  triggerRef,
  activeIndex,
  onProgressChange,
  aspectRatio = '1 / 1',
  alt,
  priority = false,
}: {
  frames: SequenceFrame[];
  triggerRef: React.RefObject<HTMLElement | null>;
  activeIndex: number;
  onProgressChange: (index: number, ratio: number) => void;
  aspectRatio?: string;
  alt: string;
  priority?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loadedImagesRef = useRef<(HTMLImageElement | null)[]>([]);
  const ratioRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const [posterReady, setPosterReady] = useState(false);
  const [loadedCount, setLoadedCount] = useState(0);
  const [nearViewport, setNearViewport] = useState(priority);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Detect reduced motion preference safely
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Lazy-preload frames only when near the viewport (unless priority hero)
  useEffect(() => {
    if (priority || nearViewport) return;
    const el = triggerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: '420px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [priority, nearViewport, triggerRef]);

  // Draw blended sequence frame on Canvas with devicePixelRatio sharpness
  const renderCanvas = () => {
    const canvas = canvasRef.current;
    const images = loadedImagesRef.current;
    if (!canvas || !frames.length) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const targetW = Math.max(240, Math.round(rect.width * dpr));
    const targetH = Math.max(240, Math.round(rect.height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const total = frames.length;
    const exact = ratioRef.current * Math.max(0, total - 1);
    const idxA = Math.min(total - 1, Math.max(0, Math.floor(exact)));
    const idxB = Math.min(total - 1, idxA + 1);
    const blend = exact - idxA;

    const imgA = images[idxA] || images.find(Boolean) || null;
    const imgB = images[idxB];
    if (!imgA) return;

    ctx.clearRect(0, 0, targetW, targetH);

    // Subtle progressive camera zoom (1.0 -> 1.055) tied to scroll progress
    const camScale = 1 + ratioRef.current * 0.055;

    const drawCovered = (img: HTMLImageElement, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const baseScale = Math.max(targetW / img.naturalWidth, targetH / img.naturalHeight) * camScale;
      const dw = img.naturalWidth * baseScale;
      const dh = img.naturalHeight * baseScale;
      const dx = (targetW - dw) / 2;
      const dy = (targetH - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
    };

    drawCovered(imgA, 1);
    if (imgB && idxB !== idxA && blend > 0.01) {
      drawCovered(imgB, blend);
    }
  };

  // Progressive frame loader
  useEffect(() => {
    if (!nearViewport || !frames.length) return;
    let cancelled = false;
    loadedImagesRef.current = new Array(frames.length).fill(null);
    setLoadedCount(0);

    frames.forEach((frame, idx) => {
      const img = new window.Image();
      img.decoding = 'async';
      img.onload = () => {
        if (cancelled) return;
        loadedImagesRef.current[idx] = img;
        setLoadedCount((c) => c + 1);
        if (idx === 0) setPosterReady(true);
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(renderCanvas);
      };
      img.src = frame.url;
    });

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frames, nearViewport]);

  // GSAP ScrollTrigger binding
  useEffect(() => {
    const triggerEl = triggerRef.current;
    if (!triggerEl || !frames.length || reducedMotion) return;

    if (!registered) {
      gsap.registerPlugin(ScrollTrigger);
      registered = true;
    }

    const st = ScrollTrigger.create({
      trigger: triggerEl,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.35,
      onUpdate: (self) => {
        ratioRef.current = self.progress;
        const idx = Math.min(
          frames.length - 1,
          Math.max(0, Math.round(self.progress * (frames.length - 1)))
        );
        onProgressChange(idx, self.progress);
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(renderCanvas);
      },
    });

    const onResize = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(renderCanvas);
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      st.kill();
      window.removeEventListener('resize', onResize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frames.length, reducedMotion, triggerRef]);

  // Sync manual stage jumps
  useEffect(() => {
    if (!frames.length) return;
    if (reducedMotion || loadedImagesRef.current.length) {
      const targetRatio = frames.length > 1 ? activeIndex / (frames.length - 1) : 0;
      if (Math.abs(targetRatio - ratioRef.current) > 0.08) {
        ratioRef.current = targetRatio;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(renderCanvas);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, reducedMotion]);

  const posterUrl = frames[reducedMotion ? frames.length - 1 : 0]?.url || '/products/jaya-bangle-gold.webp';

  return (
    <div className="sequence-canvas-stage" style={{ aspectRatio }}>
      {/* Immediate crisp poster image while frames warm up or when reduced motion is enabled */}
      <Image
        src={posterUrl}
        alt={alt}
        fill
        priority={priority}
        loading={priority ? undefined : 'eager'}
        unoptimized
        sizes="(max-width: 767px) 86vw, 42vw"
        style={{
          objectFit: 'cover',
          opacity: posterReady && !reducedMotion ? 0 : 1,
          transition: 'opacity 0.25s ease',
        }}
      />
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          className="sequence-canvas-el"
          aria-hidden="true"
          style={{ opacity: posterReady ? 1 : 0 }}
        />
      )}
      {!reducedMotion && loadedCount < frames.length && nearViewport && (
        <span className="sequence-loader-pill" aria-hidden="true">
          {loadedCount}/{frames.length}
        </span>
      )}
    </div>
  );
}
