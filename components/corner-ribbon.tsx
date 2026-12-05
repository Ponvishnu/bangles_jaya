'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';

export function CornerRibbon({
  businessName = 'Jaya Bridal Bangles',
  enabled = true,
}: {
  businessName?: string;
  enabled?: boolean;
}) {
  const ribbonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ribbonRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0.78, scale: 0.9, rotate: -3, x: -8, y: -8 },
        {
          opacity: 1,
          scale: 1,
          rotate: 0,
          x: 0,
          y: 0,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform',
        }
      );
    }, ribbonRef);

    return () => ctx.revert();
  }, []);

  if (!enabled) return null;

  return (
    <div ref={ribbonRef} className="corner-ribbon-anchor brand-ribbon">
      <div className="corner-ribbon-stage" aria-hidden="true">
        <span className="corner-ribbon-wrap-fold" />
        <span className="corner-ribbon-shadow" />
      </div>
      <div className="corner-ribbon-art">
        <Image
          src="/corner-ribbon-logo.webp"
          alt={businessName}
          width={982}
          height={682}
          priority
          unoptimized
          className="corner-ribbon-img"
        />
        <span className="corner-ribbon-sheen" aria-hidden="true" />
      </div>
      <Link
        href="/"
        className="corner-ribbon-knot-hitbox"
        aria-label={`${businessName} Home`}
        title={businessName}
      />
    </div>
  );
}
