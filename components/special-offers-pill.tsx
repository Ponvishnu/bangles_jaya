'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronUp, Sparkles, Tag, X } from 'lucide-react';

export type AdminOfferItem = {
  id: string;
  title: string;
  titleTa: string;
  detail: string;
  detailTa: string;
  code: string;
  href: string;
};

export function SpecialOffersPill() {
  const path = usePathname();
  const [offers, setOffers] = useState<AdminOfferItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [lang, setLang] = useState<'en' | 'ta'>('en');
  const reduced = useReducedMotion();

  useEffect(() => {
    const readLang = () => setLang(document.cookie.includes('jaya-lang=ta') ? 'ta' : 'en');
    readLang();

    const loadOffers = () => {
      fetch('/api/settings', { cache: 'no-store' })
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data?.adminOffers)) {
            setOffers(data.adminOffers);
          } else {
            setOffers([]);
          }
          setLoaded(true);
        })
        .catch(() => {
          setOffers([]);
          setLoaded(true);
        });
    };

    const onChatOpen = (event: Event) => {
      const detail = (event as CustomEvent<boolean>).detail;
      setChatOpen(Boolean(detail));
      if (detail) setExpanded(false);
    };

    loadOffers();
    window.addEventListener('offers-updated', loadOffers);
    window.addEventListener('language-changed', readLang);
    window.addEventListener('chat-open-change', onChatOpen);
    return () => {
      window.removeEventListener('offers-updated', loadOffers);
      window.removeEventListener('language-changed', readLang);
      window.removeEventListener('chat-open-change', onChatOpen);
    };
  }, []);

  if (path.startsWith('/admin') || path.startsWith('/class/dashboard')) return null;
  if (!loaded || offers.length === 0 || chatOpen) return null;

  const isProductPage = path.startsWith('/product/');
  const headingText =
    lang === 'ta'
      ? 'சிறப்பு சலுகைகள் & மணப்பெண் தள்ளுபடிகள் ✨'
      : 'Special Offers & Exclusive Bridal Deals ✨';

  return (
    <div
      className={`floating-offers-anchor ${isProductPage ? 'floating-offers-product' : ''}`}
      data-testid="floating-special-offers"
    >
      <AnimatePresence mode="wait" initial={false}>
        {expanded ? (
          <motion.section
            key="offers-panel"
            className="floating-offers-panel"
            aria-label={headingText}
            initial={reduced ? false : { opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="floating-offers-head">
              <div className="floating-offers-head-title">
                <Sparkles size={14} className="floating-offers-spark" />
                <strong>{headingText}</strong>
              </div>
              <button
                type="button"
                className="floating-offers-close"
                onClick={() => setExpanded(false)}
                aria-label={lang === 'ta' ? 'சலுகைகளை சுருக்குக' : 'Collapse offers'}
              >
                <X size={14} />
              </button>
            </div>
            <ul className="floating-offers-list">
              {offers.map((offer) => {
                const title = lang === 'ta' && offer.titleTa ? offer.titleTa : offer.title;
                const detail = lang === 'ta' && offer.detailTa ? offer.detailTa : offer.detail;
                return (
                  <li key={offer.id} className="floating-offer-item">
                    <div className="floating-offer-copy">
                      <strong>{title}</strong>
                      {detail && <p>{detail}</p>}
                    </div>
                    <div className="floating-offer-meta">
                      {offer.code && (
                        <span className="floating-offer-code">
                          <Tag size={11} />
                          {offer.code}
                        </span>
                      )}
                      <Link
                        href={offer.href || '/bangles'}
                        className="floating-offer-cta"
                        onClick={() => setExpanded(false)}
                      >
                        {lang === 'ta' ? 'பார்க்க →' : 'Shop →'}
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </motion.section>
        ) : (
          <motion.button
            key="offers-pill"
            type="button"
            className="floating-offers-pill"
            onClick={() => setExpanded(true)}
            aria-expanded="false"
            aria-label={headingText}
            initial={reduced ? false : { opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.2 }}
          >
            <Sparkles size={13} className="floating-offers-spark" />
            <span className="floating-offers-label">{headingText}</span>
            <ChevronUp size={13} className="floating-offers-chevron" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

