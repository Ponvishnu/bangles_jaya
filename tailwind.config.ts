import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './components/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FFF9F5',
        cream: '#FFFDF9',
        rose: '#C76B85',
        'rose-deep': '#A54E68',
        blush: '#F8E8ED',
        gold: '#C6A15B',
        charcoal: '#30252A',
        'rose-grey': '#81747A',
        sage: '#5B7A5E',
      },
      fontFamily: {
        display: ['var(--font-display)', 'var(--font-tamil)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'var(--font-tamil)', 'system-ui', 'sans-serif'],
        tamil: ['var(--font-tamil)', 'var(--font-sans)', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 14px 40px rgba(48, 37, 42, 0.06)',
        card: '0 10px 28px rgba(199, 107, 133, 0.08)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};

export default config;
