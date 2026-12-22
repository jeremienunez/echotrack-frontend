// tailwind.config.js
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Vert d'EchoTrack. Texte blanc lisible à partir de 700.
        brand: {
          50: '#f0f8f3',
          100: '#dcefe3',
          200: '#b9dfc8',
          300: '#8ac9a5',
          400: '#54ad7c',
          500: '#249b5b',
          600: '#218a51',
          700: '#1e7a47',
          800: '#1a5c38',
          900: '#14412a',
          950: '#0b271a',
        },
      },
      fontFamily: {
        sans: ['"Figtree Variable"', 'system-ui', 'sans-serif'],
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
