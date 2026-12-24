import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        shadow: { DEFAULT: '#212738', light: '#2a3147', lighter: '#343c56', deep: '#181d2b' },
        alice: '#ebf2fa',
        turf: { DEFAULT: '#1c7c54', light: '#24996a', dark: '#135c3d' },
        iron: { DEFAULT: '#9b2915', light: '#c23b24', dark: '#732011' },
        mustard: { DEFAULT: '#ffd447', soft: '#ffe58a', dark: '#d9ae20' },
        ink: '#212738',
      },
      fontFamily: {
        display: ['var(--font-display)', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '1.75rem',
      },
      boxShadow: {
        lift: '0 10px 28px rgba(33, 39, 56, 0.07)',
        card: '0 1px 2px rgba(33, 39, 56, 0.04), 0 8px 22px rgba(33, 39, 56, 0.04)',
        hard: '0 8px 24px rgba(33, 39, 56, 0.05)',
      },
    },
  },
  plugins: [],
};
export default config;
