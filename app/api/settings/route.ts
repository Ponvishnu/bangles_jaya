import { getSettings } from '@/lib/data';

const defaultSuggestions = [
  { en: 'Bridal sets', ta: 'மணப்பெண் வளையல்', prompt: 'Show me your bridal bangle sets.' },
  { en: 'Hairpins & combs', ta: 'கூந்தல் அலங்காரம்', prompt: 'Show me your hairpins and hair accessories.' },
  { en: 'Match colours', ta: 'நிறம் பொருத்த', prompt: 'Help me match bangle colours to my saree.' },
  { en: 'Custom bangle', ta: 'தனிப்பயன் வளையல்', prompt: 'I want to customize a bridal bangle.' },
  { en: 'Online class', ta: 'ஆன்லைன் வகுப்பு', prompt: 'Tell me about the silk-thread bangle class.' },
];

export async function GET() {
  const s = await getSettings();
  let suggestions = defaultSuggestions;
  if (s.aiSuggestions) {
    try {
      const parsed = JSON.parse(s.aiSuggestions);
      if (Array.isArray(parsed) && parsed.length > 0) {
        suggestions = parsed.slice(0, 6);
      }
    } catch {}
  }

  let adminOffers: Array<{
    id: string;
    title: string;
    titleTa: string;
    detail: string;
    detailTa: string;
    code: string;
    href: string;
  }> = [];
  if (s.adminOffers) {
    try {
      const parsed = JSON.parse(s.adminOffers);
      if (Array.isArray(parsed)) {
        adminOffers = parsed
          .filter(
            (item) =>
              item &&
              item.active === true &&
              typeof item.title === 'string' &&
              item.title.trim().length > 0
          )
          .slice(0, 6)
          .map((item, idx) => ({
            id: typeof item.id === 'string' && item.id ? item.id : `offer-${idx + 1}`,
            title: String(item.title).trim(),
            titleTa: typeof item.titleTa === 'string' ? item.titleTa.trim() : '',
            detail: typeof item.detail === 'string' ? item.detail.trim() : '',
            detailTa: typeof item.detailTa === 'string' ? item.detailTa.trim() : '',
            code: typeof item.code === 'string' ? item.code.trim() : '',
            href:
              typeof item.href === 'string' && item.href.trim().startsWith('/')
                ? item.href.trim()
                : '/bangles',
          }));
      }
    } catch {}
  }

  const rawWhatsapp =
    process.env.WHATSAPP_OWNER_NUMBER ||
    s.ownerWhatsapp ||
    process.env.OWNER_WHATSAPP ||
    process.env.NEXT_PUBLIC_WHATSAPP_OWNER_NUMBER ||
    process.env.NEXT_PUBLIC_OWNER_WHATSAPP ||
    '';
  const whatsappOwnerNumber = rawWhatsapp.replace(/\D/g, '');

  return Response.json({
    businessName: s.businessName,
    brandLogo: s.brandLogo || '/jaya-logo.webp',
    cornerRibbonEnabled: s.cornerRibbonEnabled !== 'false',
    adminOffers,
    whatsappOwnerNumber,
    heroImage: s.heroImage || '/products/jaya-bangle-gold.webp',
    heroVideo: s.heroVideo || '/videos/hero-bangle-showcase.mp4',
    heroVideoMobile: s.heroVideoMobile || s.heroVideo || '/videos/hero-bangle-showcase.mp4',
    bangleVideo: s.bangleVideo || '/videos/bridal-bangle-macro.mp4',
    hairpinVideo: s.hairpinVideo || '/videos/hairpin-showcase.mp4',
    ownerWhatsapp: s.ownerWhatsapp,
    ownerEmail: s.ownerEmail,
    heroTitle: s.heroTitle,
    heroSubtitle: s.heroSubtitle,
    classSubscriptionPrice: s.classSubscriptionPrice || '',
    classSubscriptionDays: s.classSubscriptionDays || '30',
    razorpayEnabled: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    aiEnabled: s.aiEnabled !== 'false',
    aiName: s.aiName || 'AI Jackpot · Style Concierge',
    aiNameTa: s.aiNameTa || 'AI ஜாக்பாட் · வடிவமைப்பு தோழி',
    aiWelcome:
      s.aiWelcome ||
      'Vanakkam ✨ I am AI Jackpot, your live studio concierge. Ask about bangles, hairpins, custom sizing, or online classes.',
    aiWelcomeTa:
      s.aiWelcomeTa ||
      'வணக்கம் ✨ நான் உங்கள் AI ஜாக்பாட் தோழி. வளையல்கள், கூந்தல் அலங்காரம், தனிப்பயன் அளவு அல்லது ஆன்லைன் வகுப்புகள் பற்றி கேளுங்கள்.',
    aiSuggestions: suggestions,
  });
}
