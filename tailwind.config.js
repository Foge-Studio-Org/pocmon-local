/** @type {import('tailwindcss').Config} */

/*
 * Pocmon — wooden-RPG / parchment design system.
 * Strict 5-colour palette lock (carved-wood & aged-paper):
 *   --ink-primary   #3A2416  (dark walnut: borders, shadows, text, dark panels)
 *   --ink-secondary #6F5235  (medium brown: secondary labels)
 *   --mint-sage     #C0803A  (oak/amber: primary wooden buttons & accents)
 *   --mint-cream    #E9DCC0  (parchment canvas)
 *   --surface-paper #F7EEDB  (aged paper: inner panels)
 *
 * The app's existing semantic token names are remapped onto this palette so the
 * wooden look cascades across every component without touching their markup.
 */
const INK = '#3A2416';
const INK_2 = '#6F5235';
const SAGE = '#C0803A';
const CREAM = '#E9DCC0';
const PAPER = '#F7EEDB';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Canonical walt tokens
        'ink-primary': INK,
        'ink-secondary': INK_2,
        'mint-sage': SAGE,
        'mint-cream': CREAM,
        'surface-paper': PAPER,

        // ── Remapped brand tokens ──────────────────────────────────────────
        'brand-lavender': SAGE, // mint-sage accent
        'on-brand-lavender': INK,
        'brand-coral': INK, // no neon red — inverted ink fill
        'on-brand-coral': CREAM,
        'brand-charcoal': INK,
        'on-brand-charcoal': PAPER,
        'brand-stone': PAPER, // secondary paper surfaces
        'on-brand-stone': INK,
        success: SAGE, // income / positive = mint
        'on-success': INK,
        warning: INK_2, // mid "watch it" state = slate
        'on-warning': PAPER,

        // ── Light scheme (active) ──────────────────────────────────────────
        'light-primary': INK,
        'light-on-primary': PAPER,
        'light-primary-container': SAGE,
        'light-on-primary-container': INK,
        'light-secondary': INK,
        'light-on-secondary': PAPER,
        'light-secondary-container': CREAM,
        'light-on-secondary-container': INK,
        'light-tertiary': INK,
        'light-on-tertiary': CREAM,
        'light-tertiary-container': SAGE,
        'light-on-tertiary-container': INK,
        'light-error': INK, // over-budget handled with inverted ink, no red
        'light-on-error': CREAM,
        'light-error-container': INK,
        'light-on-error-container': CREAM,
        'light-background': CREAM,
        'light-on-background': INK,
        'light-surface': CREAM,
        'light-surface-dim': CREAM,
        'light-surface-bright': PAPER,
        'light-surface-container-lowest': PAPER,
        'light-surface-container-low': PAPER,
        'light-surface-container': CREAM,
        'light-surface-container-high': CREAM,
        'light-surface-container-highest': SAGE,
        'light-on-surface': INK,
        'light-surface-variant': CREAM,
        'light-on-surface-variant': INK_2,
        'light-outline': INK,
        'light-outline-variant': INK,
        'light-inverse-surface': INK,
        'light-inverse-on-surface': CREAM,
        'light-inverse-primary': SAGE,

        // ── Dark scheme (unused; kept for completeness, mapped to palette) ──
        'dark-primary': SAGE,
        'dark-on-primary': INK,
        'dark-primary-container': SAGE,
        'dark-on-primary-container': INK,
        'dark-secondary': CREAM,
        'dark-on-secondary': INK,
        'dark-secondary-container': INK_2,
        'dark-on-secondary-container': CREAM,
        'dark-tertiary': SAGE,
        'dark-on-tertiary': INK,
        'dark-tertiary-container': INK_2,
        'dark-on-tertiary-container': CREAM,
        'dark-error': INK,
        'dark-on-error': CREAM,
        'dark-error-container': INK,
        'dark-on-error-container': CREAM,
        'dark-background': INK,
        'dark-on-background': CREAM,
        'dark-surface': INK,
        'dark-surface-dim': INK,
        'dark-surface-bright': INK_2,
        'dark-surface-container-lowest': INK,
        'dark-surface-container-low': INK,
        'dark-surface-container': INK_2,
        'dark-surface-container-high': INK_2,
        'dark-surface-container-highest': INK_2,
        'dark-on-surface': CREAM,
        'dark-surface-variant': INK_2,
        'dark-on-surface-variant': CREAM,
        'dark-outline': CREAM,
        'dark-outline-variant': INK_2,
        'dark-inverse-surface': CREAM,
        'dark-inverse-on-surface': INK,
        'dark-inverse-primary': INK,
      },
      borderColor: {
        DEFAULT: INK,
      },
      borderWidth: {
        DEFAULT: '2px',
        ink: '2px',
      },
      borderRadius: {
        sm: '8px',
        DEFAULT: '12px',
        md: '12px',
        lg: '14px',
        xl: '14px',
        '2xl': '20px',
        full: '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '12px',
        'gutter-lg': '16px',
        'gutter-xl': '24px',
        'gutter-2xl': '32px',
        section: '40px',
        'page-margin-mobile': '16px',
        'page-margin-web': '32px',
      },
      fontFamily: {
        display: ['Biski', '"Space Grotesk"', 'sans-serif'],
        headline: ['Biski', '"Space Grotesk"', 'sans-serif'],
        title: ['Biski', '"Space Grotesk"', 'sans-serif'],
        body: ['Ahamono', '"Space Mono"', '"JetBrains Mono"', 'monospace'],
        label: ['Ahamono', '"Space Mono"', '"JetBrains Mono"', 'monospace'],
        mono: ['Ahamono', '"Space Mono"', '"JetBrains Mono"', 'monospace'],
      },
      fontSize: {
        'display-lg': ['40px', { lineHeight: '44px', letterSpacing: '-0.5px', fontWeight: '700' }],
        'display-lg-mobile': ['32px', { lineHeight: '36px', letterSpacing: '-0.5px', fontWeight: '700' }],
        'headline-lg': ['32px', { lineHeight: '36px', letterSpacing: '-0.5px', fontWeight: '700' }],
        'headline-lg-mobile': ['26px', { lineHeight: '30px', letterSpacing: '-0.4px', fontWeight: '700' }],
        'headline-md': ['24px', { lineHeight: '28px', letterSpacing: '-0.25px', fontWeight: '700' }],
        'headline-sm': ['20px', { lineHeight: '24px', letterSpacing: '-0.2px', fontWeight: '700' }],
        'title-md': ['16px', { lineHeight: '22px', letterSpacing: '0px', fontWeight: '700' }],
        'body-lg': ['16px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '400' }],
        'body-md': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '400' }],
        'body-sm': ['13px', { lineHeight: '18px', letterSpacing: '0px', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '700' }],
        'label-md': ['13px', { lineHeight: '16px', letterSpacing: '0.1px', fontWeight: '400' }],
        'label-sm': ['11px', { lineHeight: '14px', letterSpacing: '0.6px', fontWeight: '400' }],
        'mono-sm': ['12px', { lineHeight: '16px', letterSpacing: '0px', fontWeight: '400' }],
      },
      transitionDuration: {
        'state-change': '140ms',
        'surface-enter': '220ms',
        'surface-exit': '140ms',
      },
      transitionTimingFunction: {
        'state-change': 'cubic-bezier(0.2, 0.8, 0.2, 1)',
        'surface-enter': 'cubic-bezier(0.2, 0.8, 0.2, 1)',
        'surface-exit': 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      },
      boxShadow: {
        // All shadows are solid, zero-blur ink offsets.
        ambient: `4px 4px 0px ${INK}`,
        comic: `4px 4px 0px ${INK}`,
        'comic-sm': `3px 3px 0px ${INK}`,
        'comic-lg': `6px 6px 0px ${INK}`,
        'comic-hover': `5px 5px 0px ${INK}`,
        'comic-press': `0px 0px 0px ${INK}`,
      },
    },
  },
  plugins: [],
};
