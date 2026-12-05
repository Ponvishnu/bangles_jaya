'use client';

import { useRef } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

type Review = { id: number; author: string; rating: number; text: string; isDemo: number };
export function ReviewsCarousel({ reviews }: { reviews: Review[] }) {
  const track = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const move = (direction: number) => track.current?.scrollBy({ left: direction * Math.max(280, track.current.clientWidth * 0.82), behavior: reduced ? 'auto' : 'smooth' });
  return <div className="review-carousel-shell">
    <div className="review-carousel" ref={track} aria-label="Customer reviews" tabIndex={0}>
      {reviews.map((review, index) => <motion.article key={review.id} className="review-card carousel-card"
        initial={reduced ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.42, delay: Math.min(index * 0.06, 0.24) }}>
        <div className="stars" aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(review.rating)}</div>
        <p>“{review.text}”</p>
        <span>{review.author}<b className="demo-tag">{review.isDemo ? 'Sample note' : 'Customer'}</b></span>
      </motion.article>)}
    </div>
    <div className="review-controls"><span>Swipe to read every note</span><div><button type="button" onClick={() => move(-1)} aria-label="Previous review"><ArrowLeft size={18} /></button><button type="button" onClick={() => move(1)} aria-label="Next review"><ArrowRight size={18} /></button></div></div>
  </div>;
}
