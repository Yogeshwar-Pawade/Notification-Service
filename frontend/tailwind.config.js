/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'abby-bg': '#faf7f5',
        'abby-dark': '#2d2d2d',
        'abby-gold': '#e8c468',
      },
    },
  },
  plugins: [],
};

