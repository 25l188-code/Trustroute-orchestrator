/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif'],
      },
      colors: {
        brand: {
          dark: '#0B0F17',
          card: '#151C2C',
          border: '#1F2A44',
          accent: '#3B82F6',
          green: '#10B981',
          red: '#EF4444',
          amber: '#F59E0B',
        }
      }
    },
  },
  plugins: [],
}
