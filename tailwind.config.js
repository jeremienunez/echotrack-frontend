// tailwind.config.js
const { PANTONE, PRUNE, TRACE } = require('./src/theme/colors');

module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      // Deux couleurs Pantone, et des neutres : voir src/theme/colors.js.
      colors: { prune: PRUNE, trace: TRACE, argile: PANTONE.argile },
      fontFamily: {
        // Figtree ne sert qu'aux signes absents des deux autres polices : ₂ et →.
        sans: ['"Instrument Sans Variable"', '"Figtree Variable"', 'system-ui', 'sans-serif'],
        display: ['"Sora Variable"', '"Figtree Variable"', 'system-ui', 'sans-serif'],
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
