'use client';

import Script from 'next/script';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

declare global { interface Window { Razorpay?: new(options: any) => { open: () => void; on: (event: string, handler: (event: any) => void) => void } } }

export function ClassSubscribeButton({ price, days, enabled }: { price: number; days: number; enabled: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const router = useRouter();
  async function subscribe() {
    if (!enabled || !window.Razorpay || busy) { setMessage('Secure subscription payment is not ready. Please contact the studio.'); return; }
    setBusy(true); setMessage('');
    let orderId: number | undefined;
    try {
      const created = await fetch('/api/class/subscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      const order = await created.json(); if (!created.ok) throw new Error(order.error || 'Could not start your subscription.');
      orderId = order.orderId;
      const response = await fetch('/api/payments/create', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ orderId }) });
      const payment = await response.json(); if (!response.ok) throw new Error(payment.error || 'Could not start secure payment.');
      const checkout = new window.Razorpay({ key: payment.keyId, amount: payment.amount, currency: payment.currency, name: 'Jaya Bridal Bangles', description: 'Class access · ' + days + ' days', order_id: payment.razorpayOrderId, theme: { color: '#C76B85' },
        handler: async (result: any) => {
          const verified = await fetch('/api/payments/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(result) });
          const data = await verified.json();
          if (!verified.ok) { setMessage(data.error || 'Payment verification is pending. Please check your class access shortly.'); return; }
          router.push('/class/dashboard');
        },
        modal: { ondismiss: () => setMessage('Payment was closed. You can try subscribing again.') },
      });
      checkout.open();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not start subscription.'); }
    finally { setBusy(false); }
  }
  return <div className="class-subscribe-action">
    {enabled && <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />}
    {price > 0 && enabled ? <button type="button" className="button" onClick={() => void subscribe()} disabled={busy}>{busy ? 'Opening secure checkout…' : 'Subscribe · ₹' + price.toLocaleString('en-IN') + ' / ' + days + ' days'}</button> : <a className="button" href="/contact">Ask the studio about class access</a>}
    {message && <small role="status">{message}</small>}
  </div>;
}
