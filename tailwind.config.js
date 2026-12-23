// tailwind.config.js
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Prune : texte, fonds et neutres. Texte lisible sur blanc à partir de 500.
        prune: {
          50: '#f6f2f5',
          100: '#ebe3e9',
          200: '#d6c7d2',
          300: '#b59db0',
          400: '#8d7087',
          500: '#6f5069',
          600: '#5a3a55',
          700: '#4d2b4b',
          800: '#3f2340',
          900: '#2a1628',
          950: '#1b0e1a',
        },
        // Trace : réservée au CO₂. En texte sur blanc, prendre 700.
        trace: {
          100: '#ffe3dc',
          300: '#ff8a73',
          500: '#ff4a2b',
          700: '#b92a10',
        },
        // Citron : actions et sélection, toujours avec du texte prune.
        citron: {
          200: '#fcf0ad',
          400: '#f7dc4a',
          500: '#ecc92b',
        },
        peche: {
          100: '#fff5ec',
          200: '#ffe6cf',
          300: '#ffcfae',
          400: '#ffb99b',
        },
        // Pin : trajets sans émission et baisses.
        pin: {
          100: '#dcece4',
          300: '#8fc3a8',
          600: '#2f6d50',
          700: '#245740',
        },
      },
      fontFamily: {
        // Figtree ne sert qu'aux signes absents des deux autres polices : ₂ et →.
        sans: ['"Instrument Sans Variable"', '"Figtree Variable"', 'system-ui', 'sans-serif'],
        display: ['"Anybody Variable"', '"Figtree Variable"', 'system-ui', 'sans-serif'],
      },
      screens: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
      },
    },
  },
  plugins: [require('tailwind-scrollbar')],
};
