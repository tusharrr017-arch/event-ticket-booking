/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FBFAF8',
        ground: '#F4F1FB',
        ink: '#1C1B2E',
        muted: '#6B6A7B',
        line: '#E6E3EC',
        action: { DEFAULT: '#4F2EE8', hover: '#3F1FD6' },
        concert: '#E8436F',
        conference: '#2F6FE0',
        sports: '#159A5E',
        theatre: '#E39A1C',
      },
      keyframes: {
        shimmer: { from: { backgroundPosition: '200% 0' }, to: { backgroundPosition: '-200% 0' } },
        slidein: { from: { transform: 'translateX(24px)', opacity: '0' }, to: { transform: 'translateX(0)', opacity: '1' } },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
