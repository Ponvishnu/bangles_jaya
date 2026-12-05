'use client';
import { useState } from 'react';
import { SearchCheck } from 'lucide-react';

type OrderSummary = { id: number; total: number; discount: number; paymentMethod: string; paymentStatus: string; paymentReference: string; deliveryStatus: string; createdAt: string; items: { name: string; quantity: number }[] };

export function TrackOrderLookup() {
  const [order, setOrder] = useState<OrderSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setOrder(null); setError('');
    const form = new FormData(event.currentTarget);
    const id = String(form.get('orderId') || '').trim();
    const email = String(form.get('email') || '').trim();
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(id)}?email=${encodeURIComponent(email)}`);
      const result = await response.json();
      if (!response.ok) setError(result.error || 'We could not find that order. Check the order number and email.');
      else setOrder(result as OrderSummary);
    } catch { setError('Order status is temporarily unavailable. Please try again.'); }
    finally { setBusy(false); }
  }
  return <div className="track-order-layout"><form className="form-card" onSubmit={submit}><h2>Find your order</h2><p>Use the order number from your confirmation page and the email used at checkout.</p><div className="field"><label htmlFor="orderId">Order number</label><input id="orderId" name="orderId" type="number" min="1" inputMode="numeric" required /></div><div className="field"><label htmlFor="track-email">Checkout email</label><input id="track-email" name="email" type="email" autoComplete="email" required /></div>{error && <p className="field-error" role="alert">{error}</p>}<button className="button" style={{ width: '100%', marginTop: 15 }} disabled={busy}><SearchCheck size={17} />{busy ? 'Checking…' : 'Check order status'}</button></form>
    {order ? <section className="panel order-status-card" aria-live="polite"><span className="eyebrow">Order #{order.id}</span><h2>Your order update</h2><p>Placed {new Date(order.createdAt).toLocaleDateString()}</p><div className="status-pills"><span><strong>Delivery</strong>{order.deliveryStatus}</span><span><strong>Payment</strong>{order.paymentStatus === 'Demo complete' ? 'Demo only · not paid' : order.paymentStatus}</span></div><div className="order-status-items">{order.items.map((item, index) => <div className="summary-line" key={`${item.name}-${index}`}><span>{item.name} × {item.quantity}</span></div>)}</div><div className="summary-line summary-total"><span>Total</span><strong>₹{order.total.toLocaleString('en-IN')}</strong></div>{order.paymentReference && order.paymentStatus === 'Verified' && <p className="noindex">Payment reference: {order.paymentReference}</p>}</section> : <div className="track-order-note"><span className="eyebrow">Private order lookup</span><p>Your email is checked against the order before its status is shown. We never display your address here.</p></div>}
  </div>;
}
