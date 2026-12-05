'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sparkles } from 'lucide-react';

type EntryCurtainProps = {
  tamil: boolean;
};

export function EntryCurtain({ tamil }: EntryCurtainProps) {
  const path = usePathname();
  const [mounted, setMounted] = useState(false);
  const [opening, setOpening] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (window.sessionStorage.getItem('jaya-entry-seen') === '1') {
      setDismissed(true);
      return;
    }

    const openTimer = window.setTimeout(() => {
      setOpening(true);
      window.sessionStorage.setItem('jaya-entry-seen', '1');
    }, 950);
    const dismissTimer = window.setTimeout(() => setDismissed(true), 2_050);
    return () => {
      window.clearTimeout(openTimer);
      window.clearTimeout(dismissTimer);
    };
  }, []);

  if (!mounted || dismissed || path.startsWith('/admin') || path.startsWith('/class/dashboard')) return null;

  return (
    <section className={`entry-curtain ${opening ? 'is-opening' : ''}`} aria-label={tamil ? 'ஜெயா பிரைடல் பேங்கிள்ஸ் அறிமுகம்' : 'Jaya Bridal Bangles introduction'}>
      <div className="entry-curtain-panel entry-curtain-panel-left" aria-hidden="true">
        <span className="entry-curtain-panel-glow" />
      </div>
      <div className="entry-curtain-panel entry-curtain-panel-right" aria-hidden="true">
        <span className="entry-curtain-panel-glow" />
      </div>
      <div className="entry-curtain-content">
        <span className="entry-curtain-kicker"><Sparkles size={14} /> {tamil ? 'கைவினையின் அழகு' : 'A hand-crafted welcome'}</span>
        <div className="entry-curtain-logo-wrap">
          <Image
            src="/corner-ribbon-logo.webp"
            alt="Jaya Bridal Bangles"
            width={300}
            height={208}
            priority
            unoptimized
            className="entry-curtain-logo"
          />
        </div>
        <p>{tamil ? 'உங்கள் மணப்பெண் தொகுப்பு திறக்கப்படுகிறது' : 'Opening your bridal collection'}</p>
        <small>{tamil ? 'ஜெயா பிரைடல் பேங்கிள்ஸ்' : 'Jaya Bridal Bangles'}</small>
      </div>
    </section>
  );
}
