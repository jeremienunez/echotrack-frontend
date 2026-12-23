// tailwind.config.js
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      // Deux couleurs, et des neutres teintés de prune.
      colors: {
        // Prune : texte, boutons, nuit. Texte lisible sur blanc à partir de 500.
        prune: {
          50: '#f5f2f1',
          100: '#e9e4e3',
          200: '#dbd4d4',
          300: '#bfb5ba',
          400: '#8f828a',
          500: '#6b5c67',
          700: '#43293f',
          900: '#2a1628',
          950: '#1f101d',
        },
        // Trace : le CO₂ et le logo, rien d'autre. En petit texte sur fond clair, prendre 700.
        trace: {
          500: '#ff4a2b',
          700: '#b92a10',
        },
        argile: '#e4e0df',
      },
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
