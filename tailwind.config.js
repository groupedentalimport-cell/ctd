/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f3f9',
          100: '#d9e0ef',
          200: '#b3c1df',
          300: '#8da2cf',
          400: '#6783bf',
          500: '#4164af',
          600: '#34508c',
          700: '#273c69',
          800: '#1a2846',
          900: '#0d1423',
          950: '#060a12',
        },
        teal: {
          50: '#effcf9',
          100: '#d0f7ef',
          200: '#a1efe0',
          300: '#6be2cc',
          400: '#38ceb4',
          500: '#1ab59c',
          600: '#10917e',
          700: '#117466',
          800: '#125c53',
          900: '#134d45',
          950: '#042f2b',
        },
        warm: {
          50: '#fefdfb',
          100: '#fdf9f3',
          200: '#faf3e6',
        },
      },
      fontFamily: {
        display: ['"DM Serif Display"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"DM Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
