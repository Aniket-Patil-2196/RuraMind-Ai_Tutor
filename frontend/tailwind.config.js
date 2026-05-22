/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#2563EB',
        background: '#F8FAFF',
        surface: '#FFFFFF',
        text: '#0F172A',
        muted: '#64748B',
        accent: '#1E40AF'
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      borderRadius: {
        card: '12px',
        btn: '8px',
      }
    },
  },
  plugins: [],
}
