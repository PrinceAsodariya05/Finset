/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#050B0D',
        secondary: '#091513',
        card: '#0D1C1A',
        primary: '#3DF5B5',
        secondaryAccent: '#45D8FF',
        pink: '#FF6FA5',
        orange: '#FFB54C',
        purple: '#B89CFF',
        textPrimary: '#F4FFF9',
        textSecondary: '#829B91',
      },
      fontFamily: {
        sans: ['Manrope', 'sans-serif'],
        display: ['Sora', 'sans-serif'],
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
}
