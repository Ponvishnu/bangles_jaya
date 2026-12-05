'use client';

import { useState } from 'react';

export function CustomOrderForm({ lang = 'en' }: { lang?: 'en' | 'ta' }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const tamil = lang === 'ta';

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    const form = e.currentTarget;
    const data = new FormData(form);
    try {
      let imageUrl = '';
      const file = data.get('reference') as File;
      if (file?.size) {
        const fd = new FormData();
        fd.set('file', file);
        fd.set('purpose', 'custom-order');
        const up = await fetch('/api/upload', { method: 'POST', body: fd });
        const uj = await up.json();
        if (!up.ok) throw new Error(uj.error);
        imageUrl = uj.url;
      }
      const r = await fetch('/api/custom-order', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: data.get('name'),
          phone: data.get('phone'),
          email: data.get('email'),
          budget: data.get('budget'),
          eventDate: data.get('eventDate'),
          notes: data.get('notes'),
          imageUrl,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setMessage(
        tamil
          ? `நன்றி! உங்கள் தனிப்பயன் கோரிக்கை #${j.id} சேமிக்கப்பட்டது. வடிவமைப்பு மற்றும் நேரத்தை விரைவில் உறுதி செய்வோம்.`
          : `Thank you. Your custom request #${j.id} has been saved. We’ll confirm the design and timing with you.`
      );
      form.reset();
    } catch (err: any) {
      setMessage(err.message || 'Could not submit your request. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form-card" onSubmit={submit}>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="name">{tamil ? 'உங்கள் பெயர் *' : 'Your name *'}</label>
          <input id="name" name="name" required minLength={2} maxLength={100} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="phone">{tamil ? 'தொலைபேசி / வாட்ஸ்அப் *' : 'Phone / WhatsApp *'}</label>
          <input id="phone" name="phone" required type="tel" inputMode="tel" autoComplete="tel" />
        </div>
        <div className="field full">
          <label htmlFor="email">{tamil ? 'மின்னஞ்சல் *' : 'Email *'}</label>
          <input id="email" name="email" required type="email" autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="budget">{tamil ? 'தோராயமான பட்ஜெட்' : 'Approximate budget'}</label>
          <select name="budget" id="budget">
            <option value="">{tamil ? 'வரம்பைத் தேர்வு செய்யுங்கள்' : 'Choose a range'}</option>
            <option>Under ₹1,500</option>
            <option>₹1,500–₹3,000</option>
            <option>₹3,000–₹5,000</option>
            <option>₹5,000+</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="eventDate">{tamil ? 'நிகழ்வு தேதி' : 'Event date'}</label>
          <input name="eventDate" id="eventDate" type="date" />
        </div>
        <div className="field full">
          <label htmlFor="reference">
            {tamil
              ? 'மாதிரிப் புகைப்படம் (JPG, PNG அல்லது WebP · அதிகபட்சம் 5 MB)'
              : 'Reference image (JPG, PNG or WebP · max 5 MB)'}
          </label>
          <input id="reference" name="reference" type="file" accept="image/jpeg,image/png,image/webp" />
        </div>
        <div className="field full">
          <label htmlFor="notes">{tamil ? 'உங்கள் விருப்பங்களைச் சொல்லுங்கள் *' : 'Tell us what you have in mind *'}</label>
          <textarea
            name="notes"
            id="notes"
            required
            minLength={8}
            maxLength={1000}
            placeholder={
              tamil
                ? 'உடை நிறங்கள், வளையல் அளவு, வடிவ விவரங்கள், டெலிவரி PIN…'
                : 'Outfit colors, bangle size, design details, delivery PIN…'
            }
          />
        </div>
      </div>
      {message && (
        <p className="success-box" role="status">
          {message}
        </p>
      )}
      <button className="button" disabled={busy} style={{ width: '100%', marginTop: 18 }}>
        {busy
          ? tamil
            ? 'அனுப்பப்படுகிறது…'
            : 'Sending…'
          : tamil
            ? 'என் தனிப்பயன் கோரிக்கையை அனுப்புக'
            : 'Send my custom request'}
      </button>
    </form>
  );
}
