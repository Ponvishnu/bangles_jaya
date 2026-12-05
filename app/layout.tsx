import type { Metadata } from 'next';
import './globals.css';
import { Header, Footer } from '@/components/store-shell';
import { ChatWidget } from '@/components/chat-widget';
import { SpecialOffersPill } from '@/components/special-offers-pill';
import { WhatsAppFloatButton } from '@/components/whatsapp-button';
import { PageMotionEffects, PageTransition } from '@/components/motion-effects';
import { EntryCurtain } from '@/components/entry-curtain';
import { cookies } from 'next/headers';

export const metadata: Metadata = {
  applicationName: 'Jaya Bridal Bangles',
  manifest: '/manifest.webmanifest',
  title: {
    default: 'Jaya Bridal Bangles | Handcrafted Accessories & Online Classes',
    template: '%s | Jaya Bridal Bangles',
  },
  description:
    'Discover handcrafted bridal bangles, customized silk-thread sets, hairpins, and guided online classes from South India.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  icons: {
    icon: [
      { url: '/jaya-logo.png', type: 'image/png' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/jaya-logo.png',
  },
  openGraph: {
    title: 'Jaya Bridal Bangles',
    description: 'Handcrafted bridal bangles, custom designs, hair adornments, and online classes.',
    type: 'website',
    images: ['/products/jaya-bangle-gold.webp'],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = (await cookies()).get('jaya-lang')?.value === 'ta' ? 'ta' : 'en';

  return (
    <html lang={lang}>
      <body data-lang={lang}>
        <EntryCurtain tamil={lang === 'ta'} />
        <a href="#main-content" className="skip-link">
          {lang === 'ta' ? 'முதன்மைப் பகுதிக்குச் செல்லவும்' : 'Skip to content'}
        </a>
        <Header />
        <main id="main-content">
          <PageTransition>{children}</PageTransition>
        </main>
        <Footer />
        <WhatsAppFloatButton />
        <SpecialOffersPill />
        <ChatWidget />
        <PageMotionEffects />
      </body>
    </html>
  );
}
