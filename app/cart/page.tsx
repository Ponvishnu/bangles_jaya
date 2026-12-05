'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Trash2, ArrowRight } from 'lucide-react';
import type { CartItem } from '@/lib/cart';
import { CheckoutProgress } from '@/components/checkout-progress';
import { getProductDisplayImage } from '@/lib/product-visuals';

export default function Cart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [lang, setLang] = useState<'en' | 'ta'>('en');

  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem('jaya-cart') || '[]'));
    } catch {
      setItems([]);
    }
    const syncLang = () => setLang(document.cookie.includes('jaya-lang=ta') ? 'ta' : 'en');
    syncLang();
    window.addEventListener('language-changed', syncLang);
    return () => window.removeEventListener('language-changed', syncLang);
  }, []);

  function update(next: CartItem[]) {
    setItems(next);
    localStorage.setItem('jaya-cart', JSON.stringify(next));
    window.dispatchEvent(new Event('cart-updated'));
  }

  const total = useMemo(() => items.reduce((s, x) => s + x.price * x.quantity, 0), [items]);
  const tamil = lang === 'ta';

  return (
    <div className="wrap">
      <header className="page-hero">
        <span className="eyebrow">{tamil ? 'உங்கள் தேர்வு' : 'Your selection'}</span>
        <h1>{tamil ? 'உங்கள் பை.' : 'Your bag.'}</h1>
        <p>
          {tamil
            ? 'தயாரிப்பதற்கு முன் மாதிரி விலைகள் மற்றும் விவரங்களை ஸ்டுடியோ உறுதி செய்யும்.'
            : 'Sample prices are confirmed by the studio before your order is made.'}
        </p>
      </header>
      <CheckoutProgress active={1} />
      {items.length ? (
        <>
          <div className="checkout-layout cart-layout" style={{ paddingTop: 0 }}>
            <section className="checkout-card">
              <h2>{tamil ? 'நீங்கள் தேர்ந்தெடுத்தவை' : 'Pieces you picked'}</h2>
              {items.map((x, i) => (
                <article className="cart-row" key={`${x.slug}-${i}`}>
                  <div className="cart-thumb">
                    <Image src={getProductDisplayImage(x.slug, x.image)} alt={x.name} fill sizes="86px" />
                    <span className="cart-thumb-total">
                      ₹{(x.price * x.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div>
                    <h3>{x.name}</h3>
                    <span className="noindex">
                      {x.customization
                        ? Object.entries(x.customization)
                            .filter(([k]) => k !== 'Notes')
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(' · ')
                        : tamil
                          ? 'நிலையான வடிவம்'
                          : 'Standard design'}
                    </span>
                    <strong style={{ display: 'block', color: 'var(--rose-deep)', fontSize: 14, marginTop: 4 }}>
                      ₹{(x.price * x.quantity).toLocaleString('en-IN')}
                    </strong>
                    <div className="cart-controls">
                      <div className="cart-quantity-stepper" role="group" aria-label={`Quantity for ${x.name}`}>
                        <button
                          type="button"
                          onClick={() =>
                            update(
                              x.quantity <= 1
                                ? items.filter((_, j) => j !== i)
                                : items.map((a, j) => (j === i ? { ...a, quantity: a.quantity - 1 } : a))
                            )
                          }
                          aria-label={x.quantity <= 1 ? `Remove ${x.name}` : `Decrease quantity for ${x.name}`}
                        >
                          {x.quantity <= 1 ? <Trash2 size={15} /> : '−'}
                        </button>
                        <output aria-label={`${x.quantity} selected`}>{x.quantity}</output>
                        <button
                          type="button"
                          onClick={() =>
                            update(
                              items.map((a, j) =>
                                j === i ? { ...a, quantity: Math.min(20, a.quantity + 1) } : a
                              )
                            )
                          }
                          aria-label={`Increase quantity for ${x.name}`}
                          disabled={x.quantity >= 20}
                        >
                          +
                        </button>
                      </div>
                      <button
                        className="cart-remove-button"
                        type="button"
                        onClick={() => update(items.filter((_, j) => j !== i))}
                        aria-label={`Remove ${x.name} from bag`}
                      >
                        <Trash2 size={15} />
                        <span>{tamil ? 'நீக்கு' : 'Remove'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </section>
            <aside className="summary-card">
              <h2>{tamil ? 'ஆர்டர் மதிப்பீடு' : 'Order estimate'}</h2>
              <div className="summary-line">
                <span>
                  {items.reduce((s, x) => s + x.quantity, 0)} {tamil ? 'பொருட்கள் கூட்டுத்தொகை' : 'items subtotal'}
                </span>
                <strong>₹{total.toLocaleString('en-IN')}</strong>
              </div>
              <div className="summary-line">
                <span>{tamil ? 'முதல் ஆர்டர் சலுகை' : 'First order offer'}</span>
                <span>{tamil ? 'செக் அவுட்டில் சேர்க்கப்படும்' : 'Applied at checkout'}</span>
              </div>
              <div className="summary-line">
                <span>{tamil ? 'டெலிவரி' : 'Delivery'}</span>
                <span>{tamil ? 'உங்களுடன் உறுதி செய்யப்படும்' : 'Confirmed with you'}</span>
              </div>
              <p className="notice" style={{ marginTop: 12 }}>
                {tamil
                  ? 'உங்கள் முதல் ஆர்டருக்கு 5% தள்ளுபடி கிடைக்கலாம். செக் அவுட்டில் இறுதித் தொகை கணக்கிடப்படும்.'
                  : 'Your first order may receive 5% off. The server checks eligibility and calculates the final total at checkout.'}
              </p>
              <div className="summary-line summary-total">
                <span>{tamil ? 'மதிப்பிடப்பட்ட கூட்டுத்தொகை' : 'Estimated subtotal'}</span>
                <span>₹{total.toLocaleString('en-IN')}</span>
              </div>
              <Link className="button" href="/checkout" style={{ width: '100%', marginTop: 16 }}>
                {tamil ? 'செக் அவுட்டுக்குச் செல்லவும்' : 'Continue to checkout'} <ArrowRight size={16} />
              </Link>
              <Link className="text-link" href="/bangles" style={{ display: 'inline-block', marginTop: 15 }}>
                {tamil ? 'மேலும் ஷாப்பிங் செய்யுங்கள்' : 'Continue shopping'}
              </Link>
            </aside>
          </div>
          <div className="cart-total-dock">
            <div>
              <small>
                {items.reduce((s, x) => s + x.quantity, 0)} {tamil ? 'பொருட்கள்' : 'items'}
              </small>
              <strong>₹{total.toLocaleString('en-IN')}</strong>
            </div>
            <Link className="button" href="/checkout">
              {tamil ? 'ஆர்டர் செய்யவும்' : 'Proceed to order'} <ArrowRight size={16} />
            </Link>
          </div>
        </>
      ) : (
        <div className="empty-cart">
          <div className="brand-mark">ஜ</div>
          <h2>
            {tamil
              ? 'உங்கள் பை அழகான வளையல்களுக்காக காத்திருக்கிறது.'
              : 'Your bag is waiting for a little sparkle.'}
          </h2>
          <p>{tamil ? 'கைவினை வடிவத்தைத் தேர்வு செய்யுங்கள் அல்லது தனிப்பயனாக்குங்கள்.' : 'Choose a handcrafted piece or make something custom.'}</p>
          <Link className="button" href="/bangles" style={{ marginTop: 10 }}>
            {tamil ? 'வளையல்களைப் பாருங்கள்' : 'Explore bangles'}
          </Link>
        </div>
      )}
    </div>
  );
}
