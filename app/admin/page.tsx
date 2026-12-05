import { getOrders, getProducts, getSettings } from '@/lib/data';
import { AdminPortal } from './portal';
import Link from 'next/link';
import Image from 'next/image';
import { ExternalLink, FileText } from 'lucide-react';

export const metadata = { title: 'Studio Portal', robots: { index: false, follow: false } };

export default async function Admin() {
  const [products, orders, settings] = await Promise.all([getProducts(), getOrders(), getSettings()]);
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
            <Link className="admin-top-link" href="/admin/policies">
              <FileText size={14} /> Edit store policies
            </Link>
            <Link className="admin-top-link" href="/" target="_blank">
              <ExternalLink size={14} /> View storefront
            </Link>
          </div>
        </div>
      </div>
      <div className="wrap admin-content">
        <AdminPortal
          initialProducts={products}
          initialOrders={orders}
          blobEnabled={Boolean(process.env.BLOB_READ_WRITE_TOKEN)}
        />
      </div>
    </div>
  );
}
