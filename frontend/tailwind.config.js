/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
      colors: {
        blinkit: {
          green: '#0c831f',
          'green-dark': '#076116',
          'green-light': '#e9f7ec',
          yellow: '#f8cb46',
          'yellow-hover': '#eab728',
          'yellow-light': '#fff9e6',
          card: '#ffffff',
          border: '#e8e8e8',
        },
      },
    },
  },
  plugins: [],
}
