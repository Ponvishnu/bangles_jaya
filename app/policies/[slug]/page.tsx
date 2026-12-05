import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getSettings } from '@/lib/data';

const policyPages = {
  delivery: { title: 'Delivery policy', key: 'deliveryPolicy' },
  returns: { title: 'Returns & cancellations', key: 'returnsPolicy' },
  privacy: { title: 'Privacy policy', key: 'privacyPolicy' },
  terms: { title: 'Terms of service', key: 'termsPolicy' },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = policyPages[slug as keyof typeof policyPages];
  return { title: page?.title || 'Store policy' };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = policyPages[slug as keyof typeof policyPages];
  if (!page) notFound();
  const settings = await getSettings();
  const content = String(settings[page.key] || '').trim();

  return <div className="wrap">
    <header className="page-hero"><span className="eyebrow">Helpful store information</span><h1>{page.title}</h1></header>
    <article className="policy-content panel">
      {content ? content.split(/\n{2,}/).map((paragraph, index) => <p key={index}>{paragraph.split('\n').map((line, lineIndex) => <span key={lineIndex}>{lineIndex > 0 && <br />}{line}</span>)}</p>) : <>
        <p>This policy has not been published yet. Please contact the studio before placing an order.</p>
        <p>The store owner can add the approved details in the private <Link href="/admin/policies">admin policy editor</Link>.</p>
      </>}
      <Link className="text-link" href="/contact">Contact the studio →</Link>
    </article>
  </div>;
}
