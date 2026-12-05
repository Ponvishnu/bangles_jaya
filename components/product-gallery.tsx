'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Expand, Film, Image as ImageIcon, X, ZoomIn, ZoomOut } from 'lucide-react';

export function ProductGallery({
  name,
  category,
  image,
  videoUrl,
  badgeLabel,
}: {
  name: string;
  category: string;
  image: string;
  videoUrl?: string;
  badgeLabel: string;
}) {
  const [viewMode, setViewMode] = useState<'photo' | 'video'>('photo');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  return (
    <div className="product-gallery-shell">
      <div className="detail-image">
        {viewMode === 'video' && videoUrl ? (
          <video
            src={videoUrl}
            poster={image}
            controls
            autoPlay
            muted
            loop
            playsInline
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <Image
            src={image}
            alt={`${name} handcrafted ${category.toLowerCase()} photo`}
            fill
            sizes="(max-width: 767px) 100vw, 50vw"
            priority
          />
        )}
        <span className="product-badge">{badgeLabel}</span>
        {viewMode === 'photo' && (
          <button
            type="button"
            className="detail-zoom-btn"
            onClick={() => {
              setZoomed(false);
              setLightboxOpen(true);
            }}
            aria-label={`Inspect ${name} fullscreen`}
          >
            <Expand size={16} />
            <span>Fullscreen</span>
          </button>
        )}
      </div>

      {videoUrl && (
        <div className="product-gallery-tabs" role="tablist" aria-label="Product view modes">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'photo'}
            className={`mode-pill ${viewMode === 'photo' ? 'is-active' : ''}`}
            onClick={() => setViewMode('photo')}
          >
            <ImageIcon size={13} /> Studio Photo
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'video'}
            className={`mode-pill ${viewMode === 'video' ? 'is-active' : ''}`}
            onClick={() => setViewMode('video')}
          >
            <Film size={13} /> Studio Reel
          </button>
        </div>
      )}

      {lightboxOpen && (
        <div
          className="product-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${name} high resolution preview`}
          onClick={() => setLightboxOpen(false)}
        >
          <div className="product-lightbox-toolbar" onClick={(e) => e.stopPropagation()}>
            <strong>{name}</strong>
            <div style={{ display: 'inline-flex', gap: 8 }}>
              <button
                type="button"
                className="icon-button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
              >
                {zoomed ? <ZoomOut size={17} /> : <ZoomIn size={17} />}
              </button>
              <button
                type="button"
                className="icon-button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close fullscreen viewer"
              >
                <X size={18} />
              </button>
            </div>
          </div>
          <div className="product-lightbox-stage" onClick={(e) => e.stopPropagation()}>
            <div className={`product-lightbox-img ${zoomed ? 'is-zoomed' : ''}`}>
              <Image
                src={image}
                alt={`${name} close-up photography`}
                fill
                sizes="94vw"
                style={{ objectFit: 'contain' }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
