/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        pitch: {
          950: '#081522',
          900: '#0d1f33',
          800: '#132b45',
          700: '#1a3a5c',
          600: '#234b75',
        },
        navy: {
          950: '#060f1a',
          900: '#0b1a2b',
          800: '#12283f',
        },
        lime: {
          400: '#ff7b7f',
          500: '#ff5a5f',
          600: '#e34b50',
        },
        coral: {
          400: '#ff7b7f',
          500: '#ff5a5f',
          600: '#e34b50',
        },
        cream: '#f8fafc',
        ink: '#162033',
      },
      fontFamily: {
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
        display: ['Teko', 'DM Sans', 'sans-serif'],
      },
      boxShadow: {
        panel: '0 8px 30px rgba(8, 21, 34, 0.10)',
        glow: '0 0 0 1px rgba(255,90,95,0.25), 0 10px 30px rgba(0,0,0,0.25)',
      },
      backgroundImage: {
        'stadium': "linear-gradient(to bottom, rgba(8,21,34,0.55), rgba(8,21,34,0.84)), url('https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?q=80&w=1905&auto=format&fit=crop')",
        'stadium-soft': "linear-gradient(to bottom, rgba(8,21,34,0.72), rgba(8,21,34,0.94)), url('https://images.unsplash.com/photo-1531415074968-036ba1b575da?q=80&w=2067&auto=format&fit=crop')",
      }
    },
  },
  plugins: [],
}
