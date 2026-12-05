/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        crema: {
          DEFAULT: '#FFF0CC',
          50: '#FFFEF7',
          100: '#FFF0CC',
          200: '#FFE199',
          300: '#FFD266',
          400: '#FFC333',
          500: '#FFB400',
        },
        rosa: {
          DEFAULT: '#F4A2B9',
          50: '#FDF0F4',
          100: '#FAD0DE',
          200: '#F5A2BD',
          300: '#EF749C',
          400: '#E9467B',
          500: '#F4A2B9',
          600: '#D49625',
          700: '#A8405A',
        },
        fucsia: {
          DEFAULT: '#D41491',
          50: '#FCE7F5',
          100: '#F9CFEB',
          200: '#F39FD7',
          300: '#ED6FC3',
          400: '#E73FAF',
          500: '#D41491',
          600: '#B01074',
          700: '#8C0D5D',
        },
        amarillo: {
          DEFAULT: '#F5B82E',
          50: '#FEF8E7',
          100: '#FDF1CF',
          200: '#FAE39F',
          300: '#F8D56F',
          400: '#F6C73F',
          500: '#F5B82E',
          600: '#D49625',
          700: '#B0781E',
        },
        naranja: {
          DEFAULT: '#F07816',
          50: '#FEF0E7',
          100: '#FDE1CF',
          200: '#FBC39F',
          300: '#F9A56F',
          400: '#F7873F',
          500: '#F07816',
          600: '#CC6012',
          700: '#A04A0E',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      boxShadow: {
        'soft': '0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04)',
        'card': '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.03)',
        'card-hover': '0 10px 15px -3px rgba(0, 0, 0, 0.07), 0 4px 6px -4px rgba(0, 0, 0, 0.05)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-down': 'slideDown 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [],
}