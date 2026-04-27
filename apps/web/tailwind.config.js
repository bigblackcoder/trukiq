// Tailwind v4: CSS-based config via @theme{} in CSS files.
// Content paths are auto-detected by @tailwindcss/vite.
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
};
