'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, MessageCircle } from 'lucide-react';

type OrderSummary = {
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  requestedDelivery: string;
  items: { name: string; quantity: number }[];
};

export function OrderConfirmation({ id }: { id: string }) {
  const [order, setOrder] = useState<OrderSummary | null>(null);
  const [settings, setSettings] = useState<{ ownerWhatsapp?: string; ownerEmail?: string }>({});

  useEffect(() => {
    const email = localStorage.getItem('jaya-last-order-email');
    if (email) {
      fetch(`/api/orders/${id}?email=${encodeURIComponent(email)}`)
        .then((response) => response.ok ? response.json() : null)
        .then((data) => { if (data) setOrder(data); })
        .catch(() => {});
    }
    fetch('/api/settings').then((response) => response.json()).then(setSettings).catch(() => {});
  }, [id]);

  const phone = settings.ownerWhatsapp || '';
  const message = encodeURIComponent(`Vanakkam! I placed order #${id}. Please confirm my customization and delivery details.`);
  const emailLink = settings.ownerEmail ? `mailto:${settings.ownerEmail}?subject=${encodeURIComponent(`Order #${id} follow-up`)}&body=${message}` : '';
  return <section className="confirmation">
    <div className="checkmark"><Check size={34} /></div>
    <span className="eyebrow">A little something is on its way</span>
    <h1>Thank you for your order.</h1>
    <p>Order #{id} is with the studio. We’ll confirm the final design and delivery details with you.</p>
    {order ? <div className="summary-card" style={{ textAlign: 'left', margin: '24px auto', maxWidth: 510 }}>
      <div className="summary-line"><span>Order status</span><strong>{order.paymentStatus === 'Verified' ? 'Payment verified' : order.paymentStatus === 'Demo complete' ? 'Demo checkout complete · not paid' : 'Order received'}</strong></div>
      <div className="summary-line"><span>Payment</span><strong>{order.paymentMethod}{order.paymentStatus === 'Pending' ? ' · pending confirmation' : ''}</strong></div>
      {order.requestedDelivery && <div className="summary-line"><span>Preferred delivery</span><strong>{order.requestedDelivery}</strong></div>}
      {order.items.map((item, index) => <div key={index} className="summary-line"><span>{item.name} × {item.quantity}</span></div>)}
      <div className="summary-line summary-total"><span>Order total</span><span>₹{order.total.toLocaleString('en-IN')}</span></div>
    </div> : <p className="notice">Your details are private. Use the order number and checkout email on the <Link href="/track-order">order tracking page</Link> to view this order.</p>}
    <div className="hero-actions" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
      {phone && <a className="button" href={`https://wa.me/${phone}?text=${message}`} target="_blank" rel="noreferrer"><MessageCircle size={17} /> Confirm on WhatsApp</a>}
      {emailLink && <a className="button secondary" href={emailLink}>Email the studio</a>}
      <Link className="button secondary" href="/bangles">Continue browsing</Link>
    </div>
  </section>;
}
