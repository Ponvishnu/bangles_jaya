'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LockKeyhole } from 'lucide-react';

export default function AdminLogin() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [brandLogo, setBrandLogo] = useState('/jaya-logo.webp');
  const [businessName, setBusinessName] = useState('Jaya Bridal Bangles');
  const router = useRouter();

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => {
        if (s?.brandLogo) setBrandLogo(s.brandLogo);
        if (s?.businessName) setBusinessName(s.businessName);
      })
      .catch(() => {});
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/auth/admin', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password: form.get('password') }),
      });
      const result = await response.json();
      if (!response.ok) setError(result.error || 'The password was not accepted.');
      else {
        router.push('/admin');
        router.refresh();
      }
    } catch {
      setError('Could not reach the studio portal. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wrap">
      <div className="admin-login form-card">
        <div className="login-brand-row">
          <span className="brand-mark" style={{ width: 42, height: 42, padding: 2, overflow: 'hidden' }}>
            <Image
              src={brandLogo}
              alt={`${businessName} logo`}
              width={42}
              height={42}
              unoptimized
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </span>
          <strong>{businessName}</strong>
        </div>
        <span className="eyebrow">
          <LockKeyhole size={14} /> Private owner workspace
        </span>
        <h1 style={{ marginTop: 12 }}>Welcome to your studio.</h1>
        <p>
          Sign in to manage customer details, orders, payments, products, reviews, store content, and class
          lessons.
        </p>
        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="admin-password">Owner password</label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              minLength={8}
            />
          </div>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <button className="button" style={{ width: '100%', marginTop: 16 }} disabled={busy}>
            {busy ? 'Signing in…' : 'Open studio dashboard'}
          </button>
        </form>
        <details className="owner-guide">
          <summary>First-time owner guide</summary>
          <ol>
            <li>Sign in with your configured owner password.</li>
            <li>
              Use the <strong>Security</strong> tab inside the dashboard to update your password anytime (stored
              with bcrypt hashing).
            </li>
            <li>
              For hosted deployments, configure <code>ADMIN_PASSWORD</code> or <code>ADMIN_PASSWORD_HASH</code>{' '}
              in your hosting environment settings.
            </li>
          </ol>
          <p className="noindex">
            The password is never displayed on this page or stored in client-side code.
          </p>
          <Link href="/studio-guide" className="text-link">
            Setup and edit guide
          </Link>
        </details>
        <p className="noindex" style={{ marginTop: 14 }}>
          Admin pages are private and excluded from search indexing.
        </p>
        <Link className="back-link" href="/">
          <ArrowLeft size={15} /> Back to Jaya Bridal Bangles
        </Link>
      </div>
    </div>
  );
}
