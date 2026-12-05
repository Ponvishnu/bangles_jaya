'use client';

import { Save } from 'lucide-react';
import { useState } from 'react';

const policies = [
  ['deliveryPolicy', 'Delivery policy'],
  ['returnsPolicy', 'Returns & cancellations'],
  ['privacyPolicy', 'Privacy policy'],
  ['termsPolicy', 'Terms of service'],
  ['customPolicy', 'Custom orders'],
] as const;

export function AdminPolicyEditor({
  settings,
  onSaved,
}: {
  settings: Record<string, string>;
  onSaved?: (values: Record<string, string>) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(policies.map(([key]) => [key, String(form.get(key) || '').trim()]));
    try {
      const response = await fetch('/api/admin/content', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(values),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Could not save policy changes.');
      onSaved?.({ ...settings, ...values });
      setMessage('Policies saved. Review them with the business owner before publishing.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save policy changes.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form-card" onSubmit={submit}>
      <h2>Store policies</h2>
      <p className="notice">
        Enter the studio’s actual rules for delivery, returns, privacy, and orders. These are editable store
        pages, not legal advice; the owner should review them before publishing.
      </p>
      {policies.map(([key, label]) => (
        <div className="field" key={key} style={{ marginTop: 18 }}>
          <label htmlFor={`policy-${key}`}>{label}</label>
          <textarea
            id={`policy-${key}`}
            name={key}
            rows={6}
            defaultValue={settings[key] || ''}
            placeholder={`Add the approved ${label.toLowerCase()} details…`}
          />
        </div>
      ))}
      {message && (
        <p className="success-box" role="status">
          {message}
        </p>
      )}
      <button className="button" disabled={busy} style={{ marginTop: 16 }}>
        <Save size={15} /> {busy ? 'Saving…' : 'Save policies'}
      </button>
    </form>
  );
}
