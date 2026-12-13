/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        charcoal: 'var(--charcoal)',
        offwhite: 'var(--offwhite)',
        accent: 'var(--accent)',
      },
      borderRadius: {
        control: 'var(--radius-control)',
        card: 'var(--radius-card)',
      },
    },
  },
  plugins: [],
};
