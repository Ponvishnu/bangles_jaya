import Link from 'next/link';
import Image from 'next/image';
import { getSettings } from '@/lib/data';
import { AdminPolicyEditor } from '@/components/admin-policy-editor';
import { ArrowLeft } from 'lucide-react';

export const metadata = { title: 'Store policies', robots: { index: false, follow: false } };

export default async function AdminPoliciesPage() {
  const settings = await getSettings();
  const brandLogo = settings.brandLogo || '/jaya-logo.webp';
  const businessName = settings.businessName || 'Jaya Bridal Bangles';
  return (
    <div className="admin-shell">
      <div className="admin-top">
        <div className="wrap">
          <span className="admin-top-brand">
            <span className="brand-mark" style={{ width: 34, height: 34, overflow: 'hidden', padding: 2 }}>
              <Image
                src={brandLogo}
                alt={`${businessName} logo`}
                width={34}
                height={34}
                unoptimized
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </span>
            {businessName} · Studio
          </span>
          <div className="admin-top-actions">
            <Link className="admin-top-link" href="/admin">
              <ArrowLeft size={14} /> Studio dashboard
            </Link>
          </div>
        </div>
      </div>
      <div className="wrap admin-content">
        <AdminPolicyEditor settings={settings} />
      </div>
    </div>
  );
}
