import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#14b874',
        'background-light': '#f6f8f7',
        'background-dark': '#11211a',
        'text-light': '#111815',
        'text-dark': '#e8e8e8',
        'text-muted-light': '#638878',
        'text-muted-dark': '#9ca3af',
        'text-secondary-light': '#4a5568',
        'text-secondary-dark': '#cbd5e0',
        'card-light': '#ffffff',
        'card-dark': '#1a2c24',
        'border-light': '#f0f4f3',
        'border-dark': '#2a3f36',
      },
      fontFamily: {
        display: ['Spline Sans', 'Inter', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0.5rem',
        lg: '1rem',
        xl: '1.5rem',
        full: '9999px',
      },
    },
  },
  plugins: [],
}
export default config

