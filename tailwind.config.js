/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './App.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        unilag: {
          maroon: '#7A0000',
          gold: '#D4AF37',
        },
      },
    },
  },
  plugins: [],
};
