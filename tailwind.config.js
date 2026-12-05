/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [
    // The mosque screen's two columns. Many TVs report only 960x540. A variant, not a screen: a
    // screen written as a media query would turn off the min-[...] variants.
    ({ addVariant }) => addVariant('wide', '@media (min-width: 1024px), (min-width: 800px) and (min-height: 480px) and (orientation: landscape)'),
  ],
}
