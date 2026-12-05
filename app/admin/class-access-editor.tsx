'use client';

import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';

type Settings = { classSubscriptionPrice?: string; classSubscriptionDays?: string; razorpayEnabled?: boolean };

export function ClassAccessEditor() {
  const [settings, setSettings] = useState<Settings>({});
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    Promise.all([fetch('/api/admin/content').then(r => r.json()), fetch('/api/settings').then(r => r.json())])
      .then(([content, publicSettings]) => setSettings({ classSubscriptionPrice: content.classSubscriptionPrice || '', classSubscriptionDays: content.classSubscriptionDays || '30', razorpayEnabled: publicSettings.razorpayEnabled }))
      .catch(() => setNotice('Could not load class access settings.'));
  }, []);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice('');
    const form = new FormData(event.currentTarget);
    const body = { classSubscriptionPrice: String(form.get('classSubscriptionPrice') || ''), classSubscriptionDays: String(form.get('classSubscriptionDays') || '30') };
    const response = await fetch('/api/admin/content', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const result = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) { setNotice(result.error || 'Could not save class access settings.'); return; }
    setSettings(current => ({ ...current, ...body })); setNotice('Class access settings saved.');
  }
  return <form className="form-card class-access-editor" onSubmit={save}>
    <span className="eyebrow">Student learning portal</span><h2>Class subscription settings</h2>
    <p>Set a price and access period. Razorpay must be configured before customers can subscribe online.</p>
    <div className="form-grid"><div className="field"><label htmlFor="classSubscriptionPrice">Subscription price (₹)</label><input id="classSubscriptionPrice" name="classSubscriptionPrice" type="number" min="1" max="100000" step="1" defaultValue={settings.classSubscriptionPrice || ''} key={settings.classSubscriptionPrice || 'empty'} placeholder="Leave blank to ask customers to contact you" /></div><div className="field"><label htmlFor="classSubscriptionDays">Access period (days)</label><input id="classSubscriptionDays" name="classSubscriptionDays" type="number" min="1" max="365" step="1" defaultValue={settings.classSubscriptionDays || '30'} key={settings.classSubscriptionDays || '30'} /></div></div>
    <p className="notice">{settings.razorpayEnabled ? 'Secure online payment is configured.' : 'Razorpay credentials are not configured. Customers can contact the studio until online payment is enabled.'}</p>
    {notice && <p className="success-box" role="status">{notice}</p>}
    <button className="button" disabled={busy}><Save size={15} /> {busy ? 'Saving…' : 'Save class access'}</button>
  </form>;
}
