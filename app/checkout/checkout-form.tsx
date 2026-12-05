'use client';

import Link from 'next/link';
import Script from 'next/script';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { CartItem } from '@/lib/cart';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { checkoutSchema } from '@/lib/validation';

declare global {
  interface Window { Razorpay?: new(options: any) => { open: () => void; on: (event: string, handler: (event: any) => void) => void } }
}

type CheckoutData = ReturnType<typeof checkoutSchema.parse>;
type DeliveryDetails = {
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  deliveryDate: string;
  deliveryTime: string;
  giftWrap: boolean;
};

export function CheckoutForm() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [livePayment, setLivePayment] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [review, setReview] = useState<CheckoutData | null>(null);
  const [paymentChoice, setPaymentChoice] = useState<'online' | 'offline'>('offline');
  const checkoutRef = useRef<HTMLFormElement>(null);
  const detailsRef = useRef<DeliveryDetails>({ name: '', phone: '', email: '', address: '', notes: '', deliveryDate: '', deliveryTime: '', giftWrap: false });
  const router = useRouter();

  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem('jaya-cart') || '[]')); } catch { setItems([]); }
    setReady(true);
    fetch('/api/settings').then(response => response.json()).then(settings => setLivePayment(Boolean(settings.razorpayEnabled))).catch(() => {});
  }, []);

  const estimated = useMemo(() => items.reduce((sum, item) => sum + item.price * item.quantity, 0), [items]);

  function updateCart(next: CartItem[]) {
    setItems(next); localStorage.setItem('jaya-cart', JSON.stringify(next)); window.dispatchEvent(new Event('cart-updated'));
    setReview(current => current ? { ...current, items: next.map(({ slug, quantity, customization }) => ({ slug, quantity, customization })) } : current);
  }
  function adjustItem(index: number, action: 'add' | 'remove-one' | 'delete') {
    const next = action === 'delete' || (action === 'remove-one' && items[index]?.quantity <= 1)
      ? items.filter((_, i) => i !== index)
      : items.map((item, i) => i !== index ? item : { ...item, quantity: action === 'add' ? Math.min(20, item.quantity + 1) : item.quantity - 1 });
    updateCart(next);
  }

  async function cancelPendingOrder(orderId: number, email: string) {
    await fetch(`/api/orders/${orderId}/cancel`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email }) }).catch(() => {});
  }

  function reviewDetails() {
    if (!items.length) { setError('Your bag is empty.'); return; }
    const checkoutForm = checkoutRef.current;
    if (!checkoutForm) { setError('Please refresh checkout and try again.'); return; }
    const fd = new FormData(checkoutForm);
    const raw = {
      name: String(fd.get('name') || customerName || detailsRef.current.name || '').trim(),
      phone: String(fd.get('phone') || detailsRef.current.phone || '').trim(),
      email: String(fd.get('email') || detailsRef.current.email || '').trim(),
      address: String(fd.get('address') || detailsRef.current.address || '').trim(),
      notes: String(fd.get('notes') || detailsRef.current.notes || ''),
      deliveryDate: String(fd.get('deliveryDate') || detailsRef.current.deliveryDate || ''),
      deliveryTime: String(fd.get('deliveryTime') || detailsRef.current.deliveryTime || ''),
      giftWrap: fd.get('giftWrap') === 'on' || detailsRef.current.giftWrap,
      items: items.map(item => ({ slug: item.slug, quantity: item.quantity, customization: item.customization })),
    };
    const parsed = checkoutSchema.safeParse(raw);
    if (!parsed.success) { setError(parsed.error.issues[0]?.message || 'Please check your order details.'); return; }
    setReview(parsed.data); setError(''); setStep(2);
  }

  async function placeOrder() {
    if (!review || busy) return;
    setBusy(true); setError('');
    const body = { ...review, paymentChoice };
    let orderId: number | undefined;
    let paymentWindowOpened = false;
    try {
      const response = await fetch('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const order = await response.json();
      if (!response.ok) throw new Error(order.error);
      orderId = order.id;
      localStorage.setItem('jaya-last-order-email', body.email);

      if (order.paymentMode === 'razorpay') {
        if (!window.Razorpay) throw new Error('Secure payment is still loading. Please try again.');
        const paymentResponse = await fetch('/api/payments/create', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ orderId }) });
        const payment = await paymentResponse.json();
        if (!paymentResponse.ok) throw new Error(payment.error);
        let paymentVerified = false;
        const checkout = new window.Razorpay({ key: payment.keyId, amount: payment.amount, currency: payment.currency, name: 'Jaya Bridal Bangles', description: `Order #${orderId}`, order_id: payment.razorpayOrderId, prefill: { name: body.name, email: body.email, contact: body.phone }, theme: { color: '#C76B85' },
          handler: async (result: any) => {
            try {
              const verifyResponse = await fetch('/api/payments/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(result) });
              const verified = await verifyResponse.json(); if (!verifyResponse.ok) throw new Error(verified.error);
              paymentVerified = true; localStorage.removeItem('jaya-cart'); window.dispatchEvent(new Event('cart-updated')); router.push(`/order-confirmation/${orderId}`);
            } catch (verifyError) { setError(verifyError instanceof Error ? verifyError.message : 'Payment confirmation is delayed. Check your order status before retrying.'); }
          },
          modal: { ondismiss: () => { if (!paymentVerified) { if (orderId) void cancelPendingOrder(orderId, body.email); setError('Payment was cancelled. Your inventory reservation has been released.'); } } },
        });
        checkout.on('payment.failed', () => { if (!paymentVerified) { if (orderId) void cancelPendingOrder(orderId, body.email); setError('Payment was not completed. Your inventory reservation has been released; you can start checkout again.'); } });
        paymentWindowOpened = true; checkout.open();
      } else if (order.paymentMode === 'demo') {
        const demo = await fetch(`/api/orders/${orderId}/demo-payment`, { method: 'POST' });
        if (!demo.ok) throw new Error('Could not record the demo checkout. Please try again.');
        localStorage.removeItem('jaya-cart'); window.dispatchEvent(new Event('cart-updated')); router.push(`/order-confirmation/${orderId}`);
      } else {
        localStorage.removeItem('jaya-cart'); window.dispatchEvent(new Event('cart-updated')); router.push(`/order-confirmation/${orderId}`);
      }
    } catch (submitError) {
      if (orderId && !paymentWindowOpened) await cancelPendingOrder(orderId, body.email);
      setError(submitError instanceof Error ? submitError.message : 'We could not place the order. Please try again.');
    } finally { setBusy(false); }
  }

  if (!ready) return <div className="checkout-loading" role="status">Preparing your checkout…</div>;
  if (!items.length) return <div className="empty-cart"><h2>Your bag is empty.</h2><Link className="button" href="/bangles">Explore the collection</Link></div>;
  return <>
    {livePayment && <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />}
    <div className="checkout-step-heading"><span className={step === 1 ? 'active' : 'done'}>1 · Delivery details</span><span className={step === 2 ? 'active' : ''}>2 · Review & payment</span></div>
    <form ref={checkoutRef} className="checkout-layout" data-has-customer-name={Boolean(customerName.trim())} onSubmit={event => { event.preventDefault(); reviewDetails(); }} noValidate>
      <section className="checkout-card" hidden={step !== 1}>
        <h2>Where should we send your pieces?</h2>
        <div className="form-grid">
          <div className="field"><label htmlFor="name">Full name *</label><input id="name" name="name" onInput={event => { detailsRef.current.name = event.currentTarget.value; setCustomerName(event.currentTarget.value); }} autoComplete="name" required minLength={2} maxLength={100} /></div>
          <div className="field"><label htmlFor="phone">Phone number *</label><input id="phone" name="phone" type="tel" onInput={event => { detailsRef.current.phone = event.currentTarget.value; }} inputMode="tel" autoComplete="tel" required minLength={8} maxLength={20} /></div>
          <div className="field full"><label htmlFor="email">Email *</label><input id="email" name="email" type="email" onInput={event => { detailsRef.current.email = event.currentTarget.value; }} autoComplete="email" required /></div>
          <div className="field full"><label htmlFor="address">Delivery address & PIN code *</label><textarea id="address" name="address" onInput={event => { detailsRef.current.address = event.currentTarget.value; }} required minLength={10} maxLength={500} autoComplete="street-address" placeholder="House / street, area, city, state and PIN code" /></div>
          <div className="field"><label htmlFor="deliveryDate">Preferred delivery date</label><input id="deliveryDate" name="deliveryDate" type="date" onChange={event => { detailsRef.current.deliveryDate = event.currentTarget.value; }} min={new Date().toISOString().slice(0, 10)} /></div>
          <div className="field"><label htmlFor="deliveryTime">Preferred time</label><select id="deliveryTime" name="deliveryTime" onChange={event => { detailsRef.current.deliveryTime = event.currentTarget.value; }}><option value="">No preference</option><option>Morning</option><option>Afternoon</option><option>Evening</option></select></div>
          <div className="field full"><label htmlFor="notes">Design or delivery notes</label><textarea id="notes" name="notes" onInput={event => { detailsRef.current.notes = event.currentTarget.value; }} maxLength={1000} placeholder="Event date, customization notes, delivery preference" /></div>
          <div className="field full"><label className="checkout-checkbox"><input name="giftWrap" type="checkbox" onChange={event => { detailsRef.current.giftWrap = event.currentTarget.checked; }} /> Add gift wrap · sample ₹150</label></div>
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        <button type="button" className="button mobile-sticky-action-button" onClick={reviewDetails}>Review your order <span aria-hidden="true">→</span></button>
      </section>

      {step === 2 && review && <section className="checkout-card order-review-card">
        <div className="order-review-title"><div><span className="eyebrow">Please check everything</span><h2>Your order summary</h2></div><button className="button secondary small" type="button" onClick={() => { setError(''); setStep(1); }}>Edit details</button></div>
        <div className="review-contact"><strong>{review.name}</strong><span>{review.phone} · {review.email}</span><p>{review.address}</p>{review.deliveryDate && <small>Preferred delivery: {review.deliveryDate}{review.deliveryTime ? ` · ${review.deliveryTime}` : ''}</small>}{review.notes && <small>Note: {review.notes}</small>}</div>
        <div className="review-items">{items.map((item, index) => <div className="review-item" key={`${item.slug}-${index}`}><span>{item.name} × {item.quantity}</span><strong>₹{(item.price * item.quantity).toLocaleString('en-IN')}</strong></div>)}</div>
        <div className="summary-line"><span>Estimated subtotal</span><strong>₹{estimated.toLocaleString('en-IN')}</strong></div>
        <p className="notice">First-order eligibility and any gift wrap are checked by the studio. The confirmed total is saved with your order.</p>
        <fieldset className="payment-options"><legend>How would you like to pay?</legend>
          {livePayment && <label className={paymentChoice === 'online' ? 'selected' : ''}><input type="radio" name="paymentChoice" value="online" checked={paymentChoice === 'online'} onChange={() => setPaymentChoice('online')} /><span><strong>Online payment</strong><small>Pay securely by UPI, card, or net banking</small></span></label>}
          <label className={paymentChoice === 'offline' ? 'selected' : ''}><input type="radio" name="paymentChoice" value="offline" checked={paymentChoice === 'offline'} onChange={() => setPaymentChoice('offline')} /><span><strong>Offline payment</strong><small>Place the order and confirm payment with the studio</small></span></label>
        </fieldset>
        {!livePayment && <p className="notice">Online payments are not configured yet. Your order can still be sent to the studio for offline payment confirmation.</p>}
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="checkout-review-actions"><button type="button" className="button secondary" onClick={() => setStep(1)}>Back</button><button type="button" className="button" disabled={busy} onClick={() => void placeOrder()}>{busy ? 'Saving your order…' : paymentChoice === 'online' ? 'Continue to secure payment' : 'Confirm order'}</button></div>
      </section>}
      <aside className="summary-card">
        <h2>Your bag</h2>
        {items.map((item, index) => <div className="checkout-bag-line" key={`${item.slug}-${index}`}><span>{item.name}<small>₹{(item.price * item.quantity).toLocaleString('en-IN')}</small></span><div className="cart-controls"><button type="button" onClick={() => adjustItem(index, 'remove-one')} aria-label="Decrease quantity">{item.quantity <= 1 ? <Trash2 size={14} /> : <Minus size={14} />}</button><strong>{item.quantity}</strong><button type="button" onClick={() => adjustItem(index, 'add')} aria-label="Increase quantity" disabled={item.quantity >= 20}><Plus size={14} /></button><button type="button" onClick={() => adjustItem(index, 'delete')} aria-label="Remove item"><Trash2 size={14} /></button></div></div>)}
        <div className="summary-line"><span>First order offer</span><span>5% if eligible</span></div>
        <div className="summary-line"><span>Delivery</span><span>Confirmed later</span></div>
        <div className="summary-line summary-total"><span>Estimated total</span><span>₹{estimated.toLocaleString('en-IN')}</span></div>
        <Link className="text-link" href="/cart">Edit items in your bag</Link>
        <p className="noindex">The studio will confirm delivery timing and any custom details with you.</p>
      </aside>
    </form>
  </>;
}
