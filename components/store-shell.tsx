'use client';

import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import {
  ShoppingBag,
  Menu,
  X,
  Languages,
  MessageCircle,
  Sparkles,
  House,
  LockKeyhole,
  GraduationCap,
} from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { CornerRibbon } from './corner-ribbon';

const labels = {
  en: {
    home: 'Home',
    shop: 'Shop',
    hair: 'Hair accessories',
    custom: 'Customize',
    bottomCustom: 'Customize',
    class: 'Free Class',
    bottomClass: 'Free Class',
    story: 'Our story',
    bag: 'Bag',
    chat: 'Chat',
    studio: 'Studio portal',
    tagline: 'Handmade with care. Worn with joy.',
    explore: 'Explore',
    help: 'Help & learn',
    bangles: 'Bangles',
    customOrder: 'Custom order',
    faqs: 'FAQs',
    contact: 'Contact',
    track: 'Track an order',
    onlineClass: 'Online class',
    reviews: 'Reviews',
    delivery: 'Delivery',
    returns: 'Returns',
    privacy: 'Privacy',
    terms: 'Terms',
    guide: 'Owner guide',
    meaning: 'Made with meaning',
    meaningCopy: 'Small-batch adornments, made thoughtfully in South India.',
    sampleNote: 'Product prices shown are samples.',
    ownerLogin: 'Owner studio login',
  },
  ta: {
    home: 'முகப்பு',
    shop: 'கடை',
    hair: 'கூந்தல் அலங்காரம்',
    custom: 'தனிப்பயன்',
    bottomCustom: 'வடிவம்',
    class: 'இலவச வகுப்பு',
    bottomClass: 'வகுப்பு',
    story: 'எங்களைப் பற்றி',
    bag: 'பை',
    chat: 'உதவி',
    studio: 'ஸ்டுடியோ',
    tagline: 'அன்புடன் கையால் உருவாக்கப்பட்டது. மகிழ்ச்சியுடன் அணியப்படுகிறது.',
    explore: 'பார்க்க',
    help: 'உதவி & கற்றல்',
    bangles: 'வளையல்கள்',
    customOrder: 'தனிப்பயன் ஆர்டர்',
    faqs: 'கேள்விகள்',
    contact: 'தொடர்பு',
    track: 'ஆர்டர் நிலை',
    onlineClass: 'ஆன்லைன் வகுப்பு',
    reviews: 'கருத்துகள்',
    delivery: 'டெலிவரி',
    returns: 'திரும்பப் பெறுதல்',
    privacy: 'தனியுரிமை',
    terms: 'விதிமுறைகள்',
    guide: 'உரிமையாளர் வழிகாட்டி',
    meaning: 'அர்த்தத்துடன் உருவாக்கப்பட்டது',
    meaningCopy: 'தென்னிந்தியாவில் அக்கறையுடன் உருவாக்கப்படும் கைவினை அலங்காரங்கள்.',
    sampleNote: 'காட்டப்படும் விலைகள் மாதிரி விலைகள்.',
    ownerLogin: 'உரிமையாளர் உள்நுழைவு',
  },
} as const;

const nav = [
  ['shop', '/bangles'],
  ['hair', '/hair-accessories'],
  ['custom', '/custom-order'],
  ['class', '/class'],
  ['story', '/about'],
] as const;

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [lang, setLang] = useState<'en' | 'ta'>('en');
  const [count, setCount] = useState(0);
  const [businessName, setBusinessName] = useState('Jaya Bridal Bangles');
  const [brandLogo, setBrandLogo] = useState('/jaya-logo.webp');
  const [ribbonEnabled, setRibbonEnabled] = useState(true);
  const path = usePathname();
  const router = useRouter();
  const t = labels[lang];

  useEffect(() => {
    const initialLang = document.cookie.includes('jaya-lang=ta') ? 'ta' : 'en';
    setLang(initialLang);
    document.documentElement.lang = initialLang;
    document.body.dataset.lang = initialLang;

    const loadBrand = () => {
      fetch('/api/settings')
        .then((response) => response.json())
        .then((settings) => {
          if (settings.businessName) setBusinessName(settings.businessName);
          if (settings.brandLogo) setBrandLogo(settings.brandLogo);
          setRibbonEnabled(settings.cornerRibbonEnabled !== false);
        })
        .catch(() => {});
    };
    loadBrand();

    const updateCount = () => {
      try {
        setCount(
          (JSON.parse(localStorage.getItem('jaya-cart') || '[]') as { quantity: number }[]).reduce(
            (sum, item) => sum + item.quantity,
            0
          )
        );
      } catch {
        setCount(0);
      }
    };
    const updateScroll = () => setScrolled(window.scrollY > 18);
    updateCount();
    updateScroll();
    window.addEventListener('storage', updateCount);
    window.addEventListener('cart-updated', updateCount);
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('storage', updateCount);
      window.removeEventListener('cart-updated', updateCount);
      window.removeEventListener('scroll', updateScroll);
    };
  }, []);

  const toggleLanguage = () => {
    const next = lang === 'en' ? 'ta' : 'en';
    setLang(next);
    document.cookie = `jaya-lang=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
    document.body.dataset.lang = next;
    window.dispatchEvent(new Event('language-changed'));
    router.refresh();
  };

  if (path.startsWith('/admin') || path.startsWith('/class/dashboard')) return null;

  const isShopRoute =
    path.startsWith('/bangles') ||
    path.startsWith('/hair-accessories') ||
    path.startsWith('/product/') ||
    path.startsWith('/gifts') ||
    path.startsWith('/offers');

  return (
    <>
      <CornerRibbon businessName={businessName} enabled={ribbonEnabled} />
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''} ${ribbonEnabled ? 'has-corner-ribbon' : ''}`}>
        <div className="header-inner wrap">
          <nav className="desktop-nav" aria-label="Main navigation">
            {nav.map(([key, url]) => (
              <Link className={path === url ? 'active' : ''} href={url} key={url}>
                {t[key]}
              </Link>
            ))}
          </nav>
          <div className="header-actions">
            <Link className="cart-button" href="/cart" aria-label={`Shopping bag, ${count} items`}>
              <ShoppingBag size={18} />
              <span className="cart-label">{t.bag}</span>
              {count > 0 && <b>{count}</b>}
            </Link>
            <Link className="studio-link" href="/admin/login" aria-label="Open owner studio portal">
              <LockKeyhole size={15} />
              <span>{t.studio}</span>
            </Link>
            <button onClick={toggleLanguage} className="lang-button" aria-label="Change language">
              <Languages size={16} />
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={lang}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                >
                  {lang === 'en' ? 'EN' : 'தமிழ்'}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
          <button
            className="icon-button mobile-menu"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
        {open && (
          <div className="mobile-menu-panel">
            <div className="mobile-drawer-brand">
              <span className="brand-mark" style={{ overflow: 'hidden', padding: 2, width: 32, height: 32 }}>
                <Image
                  src={brandLogo}
                  alt={`${businessName} logo`}
                  width={32}
                  height={32}
                  unoptimized
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              </span>
              <strong>{businessName}</strong>
            </div>
            {nav.map(([key, url]) => (
              <Link href={url} key={url} onClick={() => setOpen(false)}>
                {t[key]}
              </Link>
            ))}
            <Link href="/gifts" onClick={() => setOpen(false)}>
              {lang === 'ta' ? 'பரிசுகள்' : 'Gifts'}
            </Link>
            <Link href="/offers" onClick={() => setOpen(false)}>
              {lang === 'ta' ? 'சலுகைகள்' : 'Offers'}
            </Link>
            <Link href="/track-order" onClick={() => setOpen(false)}>
              {t.track}
            </Link>
            <Link href="/admin/login" onClick={() => setOpen(false)}>
              <LockKeyhole size={16} /> {t.studio}
            </Link>
          </div>
        )}
      </header>
      <nav className="bottom-nav" aria-label="Mobile quick links">
        <Link className={`bottom-nav-item ${path === '/' ? 'active' : ''}`} href="/">
          <House size={18} strokeWidth={1.9} />
          <span>{t.home}</span>
        </Link>
        <Link
          className={`bottom-nav-item ${path.startsWith('/custom-order') ? 'active' : ''}`}
          href="/custom-order"
        >
          <Sparkles size={18} strokeWidth={1.9} />
          <span>{t.bottomCustom}</span>
        </Link>
        <Link className={`bottom-nav-item bottom-nav-center ${isShopRoute ? 'active' : ''}`} href="/bangles">
          <span className="bottom-nav-center-orb" aria-hidden="true">
            <ShoppingBag size={20} strokeWidth={2} />
          </span>
          <span>{t.shop}</span>
        </Link>
        <Link className={`bottom-nav-item ${path.startsWith('/class') ? 'active' : ''}`} href="/class">
          <GraduationCap size={18} strokeWidth={1.9} />
          <span>{t.bottomClass}</span>
        </Link>
        <button
          type="button"
          className="bottom-nav-item"
          onClick={() => window.dispatchEvent(new Event('open-chat'))}
        >
          <MessageCircle size={18} strokeWidth={1.9} />
          <span>{t.chat}</span>
        </button>
      </nav>
    </>
  );
}

export function Footer() {
  const path = usePathname();
  const [businessName, setBusinessName] = useState('Jaya Bridal Bangles');
  const [brandLogo, setBrandLogo] = useState('/jaya-logo.webp');
  const [lang, setLang] = useState<'en' | 'ta'>('en');

  useEffect(() => {
    const syncLang = () => setLang(document.cookie.includes('jaya-lang=ta') ? 'ta' : 'en');
    syncLang();
    window.addEventListener('language-changed', syncLang);
    fetch('/api/settings')
      .then((response) => response.json())
      .then((settings) => {
        if (settings.businessName) setBusinessName(settings.businessName);
        if (settings.brandLogo) setBrandLogo(settings.brandLogo);
      })
      .catch(() => {});
    return () => window.removeEventListener('language-changed', syncLang);
  }, []);

  if (path.startsWith('/admin') || path.startsWith('/class/dashboard')) return null;

  const t = labels[lang];
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <Link className="brand footer-brand" href="/">
            <span className="brand-mark" style={{ overflow: 'hidden', padding: 2 }}>
              <Image
                src={brandLogo}
                alt={`${businessName} logo`}
                width={36}
                height={36}
                unoptimized
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </span>
            <span>{businessName}</span>
          </Link>
          <p>{t.tagline}</p>
        </div>
        <div>
          <strong>{t.explore}</strong>
          <Link href="/bangles">{t.bangles}</Link>
          <Link href="/hair-accessories">{t.hair}</Link>
          <Link href="/custom-order">{t.customOrder}</Link>
          <Link href="/gifts">{lang === 'ta' ? 'பரிசுகள்' : 'Gifts'}</Link>
          <Link href="/offers">{lang === 'ta' ? 'சலுகைகள்' : 'Offers'}</Link>
        </div>
        <div>
          <strong>{t.help}</strong>
          <Link href="/faq">{t.faqs}</Link>
          <Link href="/contact">{t.contact}</Link>
          <Link href="/track-order">{t.track}</Link>
          <Link href="/class">{t.onlineClass}</Link>
          <Link href="/reviews">{t.reviews}</Link>
          <Link href="/policies/delivery">{t.delivery}</Link>
          <Link href="/policies/returns">{t.returns}</Link>
          <Link href="/policies/privacy">{t.privacy}</Link>
          <Link href="/policies/terms">{t.terms}</Link>
          <Link href="/studio-guide">{t.guide}</Link>
        </div>
        <div>
          <strong>{t.meaning}</strong>
          <p>{t.meaningCopy}</p>
          <span className="demo-note">{t.sampleNote}</span>
        </div>
      </div>
      <div className="wrap footer-bottom">
        <span>
          © {new Date().getFullYear()} {businessName}
        </span>
        <Link href="/admin/login">{t.ownerLogin}</Link>
      </div>
    </footer>
  );
}
