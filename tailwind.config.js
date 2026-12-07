/** @type {import('tailwindcss').Config} */

// Names for the design tokens in src/index.css (see docs/design-system.html). A token colour cannot
// take Tailwind's opacity suffix: a faded colour gets its own token.
const token = (name) => `var(--nt-${name})`

export default {
  // A tap on a touch screen leaves no hover behind: hover styles only where a pointer really hovers.
  future: { hoverOnlyWhenSupported: true },
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ground: token('ground'),
        surface: { DEFAULT: token('surface'), sunk: token('surface-sunk'), hover: token('surface-hover') },
        rail: token('rail'),
        next: { DEFAULT: token('next'), line: token('next-border'), ink: token('next-text'), muted: token('next-label'), iqamah: token('next-iqamah') },
        ink: token('text'),
        muted: token('muted'),
        heritage: token('heritage'),
        iqamah: token('iqamah'),
        accent: { DEFAULT: token('accent'), ink: token('accent-text') },
        line: { DEFAULT: token('line'), strong: token('line-strong') },
        tint: token('tint'),
        field: { DEFAULT: token('field'), line: token('field-border') },
        focus: token('focus'),
        primary: { DEFAULT: token('primary'), hover: token('primary-hover'), ink: token('on-primary') },
        brand: { DEFAULT: token('teal'), deep: token('teal-deep'), night: token('night'), ivory: token('ivory'), ink: token('ink') },
        warn: { DEFAULT: token('warn'), ink: token('warn-text') },
        danger: { DEFAULT: token('danger'), ink: token('danger-text') },
        success: token('success-text'),
        badge: { DEFAULT: token('badge-bg'), ink: token('badge-text'), line: token('badge-border') },
        off: token('toggle-off'),
      },
      fontSize: Object.fromEntries([
        'screen-clock', 'screen-countdown', 'screen-time', 'screen-prayer-time', 'screen-prayer-time-tight', 'screen-title', 'screen-date',
        'screen-body', 'screen-name', 'screen-heading', 'screen-small', 'screen-label', 'screen-micro',
        'alert-text', 'alert-time', 'alert-title', 'alert-name', 'alert-countdown',
      ].map((name) => [name, token(name)])),
      borderRadius: { prayer: token('radius-prayer') },
    },
  },
  plugins: [
    // The mosque screen's two columns. Many TVs report only 960x540. A variant, not a screen: a
    // screen written as a media query would turn off the min-[...] variants.
    ({ addVariant }) => addVariant('wide', '@media (min-width: 1024px), (min-width: 800px) and (min-height: 480px) and (orientation: landscape)'),
  ],
}
