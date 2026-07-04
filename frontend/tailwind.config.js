/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F8FAFC',
        surface: '#FFFFFF',
        'ink-primary': '#1E2A24',
        'ink-secondary': '#5C6B63',
        'brand-primary': '#2D6A56',
        'brand-hover': '#245846',
        'brand-vibrant': '#A1F069',
        'accent-correction': '#C97B4A',
        'accent-positive': '#4F8A6D',
        'border-subtle': '#E2E8F0',
      },
      fontFamily: {
        display: ['Sora', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      borderRadius: {
        card: '24px',
        'card-sm': '16px',
      },
      maxWidth: {
        content: '720px',
      },
      transitionDuration: {
        DEFAULT: '200ms',
      },
      transitionTimingFunction: {
        DEFAULT: 'ease-out',
      },
      keyframes: {
        'fade-slide-in': {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-ring': {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.12)', opacity: '0.6' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
        'underline-fade': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
      animation: {
        'fade-slide-in': 'fade-slide-in 200ms ease-out both',
        'pulse-ring': 'pulse-ring 1.4s ease-in-out infinite',
        shimmer: 'shimmer 1.6s linear infinite',
        'underline-fade': 'underline-fade 400ms ease-out both',
      },
    },
  },
  plugins: [],
};
