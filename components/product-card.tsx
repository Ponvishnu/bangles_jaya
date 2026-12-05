'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Heart, Plus, Check, Minus } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CartItem } from '@/lib/cart';
import { getProductDisplayImage } from '@/lib/product-visuals';

type Product = {
  slug: string;
  name: string;
  category: string;
  occasion: string;
  color: string;
  material: string;
  price: number;
  image: string;
  description: string;
  featured: number;
  isDemo: number;
};

export function ProductCard({ product: p, index = 0 }: { product: Product; index?: number }) {
  const [saved, setSaved] = useState(false);
  const [added, setAdded] = useState(false);
  const [burst, setBurst] = useState(false);
  const [quantity, setQuantity] = useState(0);
  const [lang, setLang] = useState<'en' | 'ta'>('en');

  useEffect(() => {
    const sync = () => {
      try {
        const cart = JSON.parse(localStorage.getItem('jaya-cart') || '[]') as CartItem[];
        setQuantity(cart.find((item) => item.slug === p.slug)?.quantity || 0);
        setSaved((JSON.parse(localStorage.getItem('jaya-wishlist') || '[]') as string[]).includes(p.slug));
      } catch {
        setQuantity(0);
        setSaved(false);
      }
    };
    const syncLang = () => setLang(document.cookie.includes('jaya-lang=ta') ? 'ta' : 'en');
    sync();
    syncLang();
    window.addEventListener('cart-updated', sync);
    window.addEventListener('storage', sync);
    window.addEventListener('language-changed', syncLang);
    return () => {
      window.removeEventListener('cart-updated', sync);
      window.removeEventListener('storage', sync);
      window.removeEventListener('language-changed', syncLang);
    };
  }, [p.slug]);

  function celebrate() {
    setBurst(true);
    window.setTimeout(() => setBurst(false), 720);
  }

  function add() {
    let cart: CartItem[] = [];
    try {
      cart = JSON.parse(localStorage.getItem('jaya-cart') || '[]');
    } catch {}
    const found = cart.find((x) => x.slug === p.slug);
    if (found) found.quantity = Math.min(20, found.quantity + 1);
    else cart.push({ slug: p.slug, name: p.name, price: p.price, image: p.image, quantity: 1 });
    localStorage.setItem('jaya-cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cart-updated'));
    celebrate();
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  }

  function removeOne() {
    let cart: CartItem[] = [];
    try {
      cart = JSON.parse(localStorage.getItem('jaya-cart') || '[]');
    } catch {}
    const found = cart.find((x) => x.slug === p.slug);
    if (!found) return;
    const next =
      found.quantity <= 1
        ? cart.filter((x) => x.slug !== p.slug)
        : cart.map((x) => (x.slug === p.slug ? { ...x, quantity: x.quantity - 1 } : x));
    localStorage.setItem('jaya-cart', JSON.stringify(next));
    window.dispatchEvent(new Event('cart-updated'));
  }

  function wishlist() {
    let list: string[] = [];
    try {
      list = JSON.parse(localStorage.getItem('jaya-wishlist') || '[]');
    } catch {}
    const nextSaved = !saved;
    setSaved(nextSaved);
    localStorage.setItem(
      'jaya-wishlist',
      JSON.stringify(nextSaved ? [...new Set([...list, p.slug])] : list.filter((x) => x !== p.slug))
    );
    if (nextSaved) celebrate();
  }

  const image = getProductDisplayImage(p.slug, p.image);
  const tamil = lang === 'ta';

  return (
    <article className="product-card" style={{ animationDelay: `${Math.min(index * 55, 400)}ms` }}>
      <div className="product-image">
        <Link href={`/product/${p.slug}`} aria-label={`View ${p.name}`}>
          <Image
            src={image}
            alt={`${p.name} handcrafted ${p.category.toLowerCase()} photo`}
            fill
            loading="eager"
            sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 24vw"
          />
        </Link>
        <button
          className={`wishlist ${saved ? 'saved' : ''}`}
          onClick={wishlist}
          aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-pressed={saved}
        >
          <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
        </button>
        {burst && (
          <span className="petal-burst" aria-hidden="true">
            <i>✿</i>
            <i>❀</i>
            <i>✾</i>
            <i>✿</i>
            <i>❀</i>
          </span>
        )}
        <span className="product-badge">
          {p.isDemo ? (tamil ? 'மாதிரி வடிவம்' : 'Studio sample') : tamil ? 'கைவினை' : 'Handmade'}
        </span>
        {quantity > 0 && (
          <span className="product-line-total" aria-live="polite">
            ₹{(p.price * quantity).toLocaleString('en-IN')}
          </span>
        )}
        <div className={`product-quantity ${quantity ? 'has-quantity' : ''}`}>
          {quantity > 0 && (
            <button onClick={removeOne} aria-label={`Remove one ${p.name}`}>
              <Minus size={16} />
            </button>
          )}
          {quantity > 0 && <span aria-label={`${quantity} in bag`}>{quantity}</span>}
          <button
            onClick={add}
            aria-label={quantity ? `Add one ${p.name}` : `Add ${p.name} to bag`}
          >
            {added ? <Check size={17} /> : <Plus size={18} />}
          </button>
        </div>
      </div>
      <div className="product-meta">
        <span>
          {p.category} · {p.occasion}
        </span>
        <Link href={`/product/${p.slug}`}>
          <h3>{p.name}</h3>
        </Link>
        <div className="product-swatch-line">
          <span>{p.color}</span>
          <span aria-hidden="true">·</span>
          <span>{p.material}</span>
        </div>
        <div className="product-foot">
          <span>
            <small>{p.isDemo ? (tamil ? 'மாதிரி விலை' : 'Sample price') : tamil ? 'விலை' : 'Price'}</small>
            <strong>₹{p.price.toLocaleString('en-IN')}</strong>
          </span>
          {quantity > 0 && (
            <span className="product-in-bag">
              {quantity} {tamil ? 'பையில்' : 'in bag'}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
