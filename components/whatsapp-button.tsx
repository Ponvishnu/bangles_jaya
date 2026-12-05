'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';

export function WhatsAppFloatButton() {
  const path = usePathname();
  const [phone, setPhone] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [lang, setLang] = useState<'en' | 'ta'>('en');
  const [setupHintOpen, setSetupHintOpen] = useState(false);

  useEffect(() => {
    const readLang = () => setLang(document.cookie.includes('jaya-lang=ta') ? 'ta' : 'en');
    readLang();

    const loadPhone = () => {
      fetch('/api/settings', { cache: 'no-store' })
        .then((res) => res.json())
        .then((data) => {
          const raw = String(data?.whatsappOwnerNumber || data?.ownerWhatsapp || '').replace(/\D/g, '');
          setPhone(raw);
          setLoaded(true);
        })
        .catch(() => {
          setLoaded(true);
        });
    };

    loadPhone();
    window.addEventListener('offers-updated', loadPhone);
    window.addEventListener('language-changed', readLang);
    return () => {
      window.removeEventListener('offers-updated', loadPhone);
      window.removeEventListener('language-changed', readLang);
    };
  }, []);

  if (path.startsWith('/admin') || path.startsWith('/class/dashboard')) return null;

  const isProductPage = path.startsWith('/product/');
  const prefill = encodeURIComponent(
    lang === 'ta'
      ? 'வணக்கம், ஜெயா பிரைடல் வளையல்கள் பற்றி பேச விரும்புகிறேன்.'
      : 'Vanakkam! I would like assistance with Jaya Bridal Bangles.'
  );
  const waHref = phone ? `https://wa.me/${phone}?text=${prefill}` : '';
  const ariaLabel = lang === 'ta' ? 'வாட்ஸ்அப்பில் தொடர்பு கொள்ளவும்' : 'Chat on WhatsApp';

  const whatsappSvg = (
    <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M16.01 3.2c-7.07 0-12.8 5.73-12.8 12.8 0 2.26.6 4.46 1.72 6.4L3.1 28.9l6.66-1.75a12.74 12.74 0 0 0 6.25 1.63h.01c7.06 0 12.8-5.73 12.8-12.8 0-3.42-1.33-6.64-3.75-9.05A12.72 12.72 0 0 0 16.01 3.2Zm7.44 18.18c-.32.9-1.85 1.72-2.56 1.82-.66.1-1.5.14-2.42-.16-.56-.18-1.28-.42-2.2-.82-3.87-1.67-6.4-5.58-6.6-5.84-.19-.26-1.58-2.1-1.58-4.01 0-1.91 1-2.85 1.35-3.24.36-.39.78-.49 1.04-.49.26 0 .52 0 .74.01.24.01.56-.09.88.67.32.78 1.1 2.7 1.2 2.9.1.2.16.43.03.69-.13.26-.2.43-.39.66-.19.23-.41.52-.58.7-.2.19-.4.4-.17.78.23.39 1.02 1.68 2.19 2.72 1.5 1.34 2.77 1.76 3.16 1.95.39.2.62.16.85-.1.23-.26.97-1.13 1.23-1.52.26-.39.52-.32.88-.2.36.13 2.27 1.07 2.66 1.27.39.19.65.29.74.45.1.16.1.94-.22 1.84Z"
      />
    </svg>
  );

  return (
    <div
      className={`floating-whatsapp-wrap ${isProductPage ? 'floating-whatsapp-product' : ''}`}
      data-testid="floating-whatsapp"
    >
      {setupHintOpen && !waHref && (
        <div className="floating-whatsapp-hint" role="status">
          <span>
            {lang === 'ta'
              ? 'ஸ்டுடியோ அமைப்பில் வாட்ஸ்அப் எண் இன்னும் சேர்க்கப்படவில்லை.'
              : 'WhatsApp number not configured yet. Add it in Admin Studio or WHATSAPP_OWNER_NUMBER.'}
          </span>
          <button
            type="button"
            onClick={() => setSetupHintOpen(false)}
            aria-label={lang === 'ta' ? 'மூடு' : 'Close notice'}
          >
            <X size={13} />
          </button>
        </div>
      )}

      {waHref ? (
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="floating-whatsapp-btn is-configured"
          aria-label={ariaLabel}
          title={ariaLabel}
        >
          {whatsappSvg}
          <span className="floating-whatsapp-label">WhatsApp</span>
        </a>
      ) : (
        <button
          type="button"
          className="floating-whatsapp-btn is-unconfigured"
          aria-disabled="true"
          aria-label={ariaLabel}
          title={
            loaded
              ? 'Configure WHATSAPP_OWNER_NUMBER or Admin Studio WhatsApp number'
              : ariaLabel
          }
          onClick={() => setSetupHintOpen((v) => !v)}
        >
          {whatsappSvg}
          <span className="floating-whatsapp-label">WhatsApp</span>
        </button>
      )}
    </div>
  );
}

