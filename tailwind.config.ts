import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Luxury dark emerald & champagne-gold design system
        obsidian: {
          DEFAULT: '#071A14',
          soft: '#0B231B',
        },
        emerald: {
          deep: '#102E23',
          surface: '#14382B',
        },
        forest: {
          DEFAULT: '#102E23',
          50: '#EEF3F0',
          100: '#D4DFD8',
          200: '#A6B5AB',
          300: '#7C9486',
          400: '#4F6E5D',
          500: '#2E4F3E',
          600: '#1D3E30',
          700: '#102E23',
          800: '#0B2219',
          900: '#071A14',
          950: '#04100C',
        },
        sage: {
          DEFAULT: '#A6B5AB',
          light: '#CDD7D0',
          muted: '#7B8F82',
        },
        coir: {
          DEFAULT: '#805536',
          light: '#A1714D',
          dark: '#5C3B24',
        },
        // Backwards-compatible aliases used by existing components
        leaf: {
          DEFAULT: '#789461',
          50: '#F2F5EF',
          100: '#E1E9D8',
          200: '#C3D3B4',
          300: '#A6B5AB',
          400: '#789461',
          500: '#5D764A',
          600: '#465A38',
        },
        coconut: {
          DEFAULT: '#805536',
          50: '#F6F0EA',
          100: '#E8D9CC',
          200: '#D1B398',
          300: '#B68964',
          400: '#9A6C48',
          500: '#805536',
          600: '#654229',
          700: '#4B301E',
        },
        ivory: {
          DEFAULT: '#F8F5ED',
          50: '#FCFBF7',
          100: '#F8F5ED',
          200: '#EFEADF',
          300: '#E2DAC9',
          400: '#CEC3AC',
        },
        gold: {
          DEFAULT: '#D4B478',
          50: '#FBF7EE',
          100: '#F3EAD5',
          200: '#E7D5AE',
          300: '#DEC592',
          400: '#D4B478',
          500: '#B89558',
          600: '#967640',
        },
      },
      fontFamily: {
        serif: ['var(--font-cormorant)', 'Georgia', 'serif'],
        sans: ['var(--font-manrope)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        editorial: '0 24px 64px -22px rgba(7, 26, 20, 0.16)',
        'editorial-lg': '0 44px 110px -30px rgba(4, 16, 12, 0.36)',
        'luxury-dark': '0 32px 90px -24px rgba(0, 0, 0, 0.55)',
        glass: '0 10px 36px rgba(4, 16, 12, 0.24)',
      },
      keyframes: {
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'scroll-pulse': {
          '0%': { transform: 'translateY(0)', opacity: '1' },
          '75%': { transform: 'translateY(14px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '0' },
        },
        'ken-burns': {
          '0%, 100%': { transform: 'scale(1.03)' },
          '50%': { transform: 'scale(1.09)' },
        },
      },
      animation: {
        'float-slow': 'float-slow 7s ease-in-out infinite',
        'scroll-pulse': 'scroll-pulse 2.2s ease-in-out infinite',
        'ken-burns': 'ken-burns 20s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
