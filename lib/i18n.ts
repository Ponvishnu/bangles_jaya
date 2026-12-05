import { cookies } from 'next/headers';

export type Language = 'en' | 'ta';

export const messages = {
  en: {
    shop: 'Shop',
    hair: 'Hair accessories',
    custom: 'Custom order',
    class: 'Free class',
    story: 'Our story',
    bag: 'Bag',
    customize: 'Customize',
    whatsapp: 'WhatsApp',
    homeEyebrow: 'Handmade in South India',
    homeTitle: 'A little tradition, made just for you.',
    homeDescription:
      'Thoughtfully handcrafted bridal bangles, silk-thread stacks, and hair adornments, made to feel like they were always yours.',
    homeCta: 'Explore the collection',
    customCta: 'Create a custom set',
    shopTitle: 'For every kind of occasion.',
    hairTitle: 'Hair adornments, with a little story.',
    customTitle: 'Bring us your idea.',
    reviewsTitle: 'Little moments, loved.',
    faqTitle: 'Questions, answered.',
    aboutTitle: 'Tradition, made personal.',
    contactTitle: 'Let’s talk about your idea.',
    bagTitle: 'Your bag.',
    checkoutTitle: 'Checkout.',
    classTitle: 'Make something beautiful by hand.',
  },
  ta: {
    shop: 'கடைகள்',
    hair: 'கூந்தல் அலங்காரம்',
    custom: 'தனிப்பயன் ஆர்டர்',
    class: 'இலவச வகுப்பு',
    story: 'எங்களைப் பற்றி',
    bag: 'பை',
    customize: 'தனிப்பயன்',
    whatsapp: 'வாட்ஸ்அப்',
    homeEyebrow: 'தென்னிந்தியாவில் கைவினையாக உருவாக்கப்பட்டது',
    homeTitle: 'உங்களுக்காக, பாரம்பரியத்தின் அழகான தொடுதல்.',
    homeDescription:
      'உங்கள் சிறப்பு தருணங்களுக்காக அக்கறையுடன் கைவினையாக வடிவமைக்கப்பட்ட மணப்பெண் வளையல்கள் மற்றும் கூந்தல் அலங்காரங்கள்.',
    homeCta: 'தொகுப்பைப் பாருங்கள்',
    customCta: 'தனிப்பயன் வடிவமைப்பு',
    shopTitle: 'ஒவ்வொரு சிறப்பு தருணத்திற்கும்.',
    hairTitle: 'கதையுடன் கூந்தல் அலங்காரங்கள்.',
    customTitle: 'உங்கள் யோசனையைப் பகிருங்கள்.',
    reviewsTitle: 'மகிழ்ச்சியான தருணங்கள்.',
    faqTitle: 'உங்கள் கேள்விகளுக்கான பதில்கள்.',
    aboutTitle: 'உங்களுக்கேற்ற பாரம்பரியம்.',
    contactTitle: 'உங்கள் யோசனையைப் பற்றி பேசலாம்.',
    bagTitle: 'உங்கள் பை.',
    checkoutTitle: 'செக் அவுட்.',
    classTitle: 'கையால் ஒரு அழகானதை உருவாக்குங்கள்.',
  },
} as const;

export async function getLanguage(): Promise<Language> {
  return (await cookies()).get('jaya-lang')?.value === 'ta' ? 'ta' : 'en';
}
