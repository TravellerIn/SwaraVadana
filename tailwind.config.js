/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        ink: '#1C1917',
        cream: '#FAF6F0',
        sand: '#F2EAE0',
        saffron: {
          50: '#FFF8ED',
          100: '#FFEDD0',
          200: '#FDD6A0',
          300: '#FBB966',
          400: '#F6932E',
          500: '#D97706',
          600: '#B45309',
          700: '#92400E',
        },
        bamboo: {
          100: '#EFE3CB',
          300: '#D4B47C',
          500: '#A67C3D',
          700: '#6E4E22',
        },
        jade: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
        },
      },
      boxShadow: {
        soft: '0 4px 20px -6px rgba(28, 25, 23, 0.08)',
        card: '0 10px 30px -12px rgba(28, 25, 23, 0.12)',
      },
    },
  },
  plugins: [],
};
