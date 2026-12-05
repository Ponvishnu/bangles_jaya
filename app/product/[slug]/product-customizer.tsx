'use client';

import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { CartItem } from '@/lib/cart';

type Product = { slug: string; name: string; price: number; image: string };
type Group = 'Color' | 'Size' | 'Design' | 'Embellishments';

const defaultGroups: Record<Group, string[]> = {
  Color: ['Ruby', 'Rose', 'Green', 'Gold', 'Ivory'],
  Size: ['2.2', '2.4', '2.6', '2.8'],
  Design: ['Classic', 'Temple', 'Floral'],
  Embellishments: ['None', 'Kemp', 'Pearl'],
};

const colors: Record<string, { hex: string; filter: string }> = {
  Ruby: { hex: '#D8496C', filter: 'saturate(1.2)' },
  Rose: { hex: '#C76B85', filter: 'hue-rotate(315deg) saturate(.78)' },
  Green: { hex: '#557458', filter: 'hue-rotate(74deg) saturate(.7)' },
  Gold: { hex: '#C6A15B', filter: 'sepia(.35) saturate(1.4)' },
  Ivory: { hex: '#F3ECE4', filter: 'grayscale(.22) brightness(1.12)' },
};

const stepTitles = {
  en: ['Choose a colour', 'Find your size', 'Pick a design', 'Add a little detail'],
  ta: ['நிறத்தைத் தேர்வு செய்யுங்கள்', 'அளவைத் தேர்வு செய்யுங்கள்', 'வடிவத்தைத் தேர்வு செய்யுங்கள்', 'அலங்காரத்தைத் தேர்வு செய்யுங்கள்'],
};

const valueLabels: Record<string, string> = {
  Ruby: 'ரூபி',
  Rose: 'ரோஸ்',
  Green: 'பச்சை',
  Gold: 'தங்கம்',
  Ivory: 'ஐவரி',
  Classic: 'கிளாசிக்',
  Temple: 'டெம்பிள்',
  Floral: 'மலர்',
  None: 'வேண்டாம்',
  Kemp: 'கெம்ப்',
  Pearl: 'முத்து',
};

export function ProductCustomizer({
  product: p,
  lang = 'en',
  customOptions,
}: {
  product: Product;
  lang?: 'en' | 'ta';
  customOptions?: Partial<Record<Group, string[]>>;
}) {
  const router = useRouter();
  const groups: Record<Group, string[]> = Object.fromEntries(
    (Object.keys(defaultGroups) as Group[]).map((key) => [
      key,
      Array.isArray(customOptions?.[key])
        ? customOptions[key]!.map(String).filter((value) => value.length <= 32).slice(0, 8)
        : defaultGroups[key],
    ])
  ) as Record<Group, string[]>;

  const [options, setOptions] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      (Object.keys(defaultGroups) as Group[]).map((key) => [
        key,
        groups[key].includes(defaultGroups[key][0])
          ? key === 'Size'
            ? groups[key].includes('2.6')
              ? '2.6'
              : groups[key][0]
            : defaultGroups[key][0]
          : groups[key][0],
      ])
    )
  );

  const selectedColor = colors[options.Color] || colors.Ruby;
  const [quantity, setQuantity] = useState(1);
  const [step, setStep] = useState(0);
  const [added, setAdded] = useState(false);
  const reduced = useReducedMotion();
  const order: Group[] = ['Color', 'Size', 'Design', 'Embellishments'];
  const active = order[step];
  const extra = options.Embellishments !== 'None' ? 350 * quantity : 0;
  const total = p.price * quantity + extra;

  function add() {
    let cart: CartItem[] = [];
    try {
      cart = JSON.parse(localStorage.getItem('jaya-cart') || '[]');
    } catch {}
    cart.push({ slug: p.slug, name: p.name, price: p.price, image: p.image, quantity, customization: options });
    localStorage.setItem('jaya-cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cart-updated'));
    setAdded(true);
    window.setTimeout(() => router.push('/cart'), 480);
  }

  const tamil = lang === 'ta';

  return (
    <>
      <div className="customizer-card">
        <div className="customizer-heading">
          <div>
            <span className="eyebrow">{tamil ? 'உங்களுக்கானது' : 'Made just for you'}</span>
            <h2>{tamil ? 'உங்கள் வளையலை வடிவமைக்கவும்' : 'Customize your bangle'}</h2>
          </div>
          <span className="customizer-count">{String(step + 1).padStart(2, '0')} / 04</span>
        </div>

        <div className="customizer-progress" aria-label={`Step ${step + 1} of 4`}>
          <span style={{ width: `${((step + 1) / order.length) * 100}%` }} />
        </div>

        <div className="customizer-preview" aria-live="polite">
          <motion.div
            className="customizer-preview-art"
            animate={reduced ? undefined : { y: [0, -3, 0], rotate: [0, 1.2, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <Image
              src={p.image}
              alt={`${options.Color} ${options.Design} bangle preview`}
              fill
              sizes="92px"
              style={{ objectFit: 'contain', filter: selectedColor.filter }}
            />
          </motion.div>
          <div>
            <strong>
              {tamil ? `${valueLabels[options.Color] || options.Color} · ${valueLabels[options.Design] || options.Design}` : `${options.Color} · ${options.Design}`}
            </strong>
            <span>
              {tamil
                ? `அளவு ${options.Size} · அலங்காரம்: ${valueLabels[options.Embellishments] || options.Embellishments}`
                : `Size ${options.Size} · Detail: ${options.Embellishments}`}
            </span>
          </div>
          <i style={{ background: selectedColor.hex }} />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            className="custom-step"
            initial={reduced ? false : { opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? undefined : { opacity: 0, x: -12 }}
            transition={{ duration: reduced ? 0 : 0.2 }}
          >
            <h3>{stepTitles[lang][step]}</h3>
            <div className={`option-options ${active === 'Color' ? 'color-options' : ''}`}>
              {groups[active].map((value) => (
                <button
                  type="button"
                  key={value}
                  className={`option-pill ${options[active] === value ? 'on' : ''}`}
                  onClick={() => setOptions((current) => ({ ...current, [active]: value }))}
                  aria-pressed={options[active] === value}
                >
                  {active === 'Color' && (
                    <i className="color-swatch" style={{ background: colors[value]?.hex || '#C76B85' }} />
                  )}
                  {tamil ? valueLabels[value] || value : value}
                  {active === 'Embellishments' && value !== 'None' && (
                    <small style={{ opacity: 0.78 }}> (+₹350)</small>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="customizer-controls">
          <button
            type="button"
            className="button secondary"
            onClick={() => setStep((value) => Math.max(0, value - 1))}
            disabled={step === 0}
          >
            {tamil ? 'பின்' : 'Back'}
          </button>
          {step < order.length - 1 ? (
            <button
              type="button"
              className="button"
              onClick={() => setStep((value) => Math.min(order.length - 1, value + 1))}
            >
              {tamil ? 'அடுத்து' : 'Next'} <span aria-hidden="true">→</span>
            </button>
          ) : (
            <button type="button" className="button" onClick={add}>
              {added
                ? tamil
                  ? 'சேர்க்கப்பட்டது'
                  : 'Added with love'
                : tamil
                  ? 'பையில் சேர்க்கவும்'
                  : 'Add to bag'}
            </button>
          )}
        </div>

        <div className="quantity-row">
          <span>{tamil ? 'எண்ணிக்கை' : 'Quantity'}</span>
          <div className="detail-qty">
            <button
              type="button"
              onClick={() => setQuantity((value) => Math.max(1, value - 1))}
              aria-label="Decrease quantity"
            >
              −
            </button>
            <strong>{quantity}</strong>
            <button
              type="button"
              onClick={() => setQuantity((value) => value + 1)}
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>
        </div>

        <div className="summary-line" style={{ marginTop: 12, paddingTop: 12, borderBottom: 0 }}>
          <span>{tamil ? 'மதிப்பிடப்பட்ட மொத்தம்' : 'Estimated total'}</span>
          <strong style={{ color: 'var(--rose-deep)', fontSize: 17 }}>
            ₹{total.toLocaleString('en-IN')}
          </strong>
        </div>

        <p className="estimate">
          {tamil
            ? 'மதிப்பீடு மட்டும் · கல் அலங்காரத்திற்கு ஒரு வளையலுக்கு ₹350 சேரும். இறுதி விலையை ஸ்டுடியோ உறுதி செய்யும்.'
            : 'Sample estimate only · stone embellishments add ₹350 per piece. The studio confirms your final total.'}
        </p>

        <div className="field custom-notes">
          <label htmlFor="order-notes">
            {tamil ? 'கைவினைஞருக்கான குறிப்பு' : 'Notes for the maker (optional)'}
          </label>
          <textarea
            id="order-notes"
            maxLength={500}
            placeholder={
              tamil
                ? 'உடை நிறம், நிகழ்வு தேதி அல்லது உங்கள் யோசனை'
                : 'Outfit colors, event date, or anything else we should know'
            }
            onChange={(event) => setOptions((value) => ({ ...value, Notes: event.target.value }))}
          />
        </div>
      </div>

      <div className="custom-bar">
        <span>
          {tamil ? 'மதிப்பீடு' : 'Estimate'}
          <br />
          <strong>₹{total.toLocaleString('en-IN')}</strong>
        </span>
        <button className="button" onClick={add}>
          {tamil ? 'பையில் சேர்க்கவும்' : 'Add to bag'}
        </button>
      </div>
    </>
  );
}
