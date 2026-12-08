/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FDFCF9',
          100: '#FAF8F2',
          200: '#F3F0E6',
          300: '#E8E4D6',
        },
        ink: {
          50: '#5C635C',
          200: '#3A413A',
          400: '#252B25',
          600: '#171C17',
          900: '#101410',
        },
        lime: {
          50: '#F7FDE8',
          200: '#E3F7B8',
          400: '#C8F04B',
          500: '#AEDC1E',
          600: '#8FB90F',
        },
        sage: {
          100: '#E9EEE6',
          300: '#C2CDBB',
          500: '#7C8B76',
        },
        signal: {
          amber: '#E8A33D',
          red: '#D2543E',
          green: '#4E9A5B',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'Georgia', 'serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      maxWidth: {
        shell: '76rem',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.9)', opacity: '0.7' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.35' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s ease-out both',
        'pulse-ring': 'pulse-ring 1.4s ease-out infinite',
        blink: 'blink 1.2s ease-in-out infinite',
        marquee: 'marquee 30s linear infinite',
      },
    },
  },
  plugins: [],
};
