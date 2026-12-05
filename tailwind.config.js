/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      animation: {
        marquee: 'marquee 30s linear infinite',
        'scroll-up': 'scroll-up var(--scroll-duration, 20s) linear infinite',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        'scroll-up': {
          '0%, 10%': { transform: 'translateY(0)' },
          '90%, 100%': { transform: 'translateY(var(--scroll-offset, -50%))' },
        },
      },
    },
  },
  plugins: [
    // The mosque screen's two columns. Many TVs report only 960x540. A variant, not a screen: a
    // screen written as a media query would turn off the min-[...] variants.
    ({ addVariant }) => addVariant('wide', '@media (min-width: 1024px), (min-width: 800px) and (min-height: 480px) and (orientation: landscape)'),
  ],
}
