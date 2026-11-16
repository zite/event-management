import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

/**
 * One design system for all three apps. Colours are CSS variables holding raw
 * RGB channels (set in each app's src/index.css from styles/tokens.css), so
 * `bg-accent/10` composites and the dark theme re-steps its own values.
 */
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const preset: Partial<Config> = {
  darkMode: ['class'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Hanken Grotesk"', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
        display: ['"Bricolage Grotesque"', '"Hanken Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'ui-serif', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', '"SF Mono"', 'Menlo', 'monospace'],
      },
      fontSize: {
        micro: ['11px', { lineHeight: '14px', letterSpacing: '0.06em', fontWeight: '600' }],
        meta: ['13px', '18px'],
        ui: ['14px', '20px'],
        body: ['15px', '23px'],
        title: ['17px', { lineHeight: '24px', fontWeight: '600' }],
        'display-sm': ['24px', { lineHeight: '30px', letterSpacing: '-0.015em' }],
        display: ['32px', { lineHeight: '38px', letterSpacing: '-0.02em' }],
        'display-lg': ['44px', { lineHeight: '48px', letterSpacing: '-0.025em' }],
        'display-xl': ['64px', { lineHeight: '64px', letterSpacing: '-0.035em' }],
        hero: ['clamp(52px, 8.4vw, 120px)', { lineHeight: '0.92', letterSpacing: '-0.045em' }],
      },
      colors: {
        paper: token('paper'),
        card: token('card'),
        sunken: token('sunken'),
        hover: token('hover'),
        pressed: token('pressed'),
        line: token('line'),
        'line-strong': token('line-strong'),
        control: token('control'),
        ink: {
          DEFAULT: token('ink'),
          2: token('ink-2'),
          3: token('ink-3'),
        },
        accent: token('accent'),
        'accent-strong': token('accent-strong'),
        'on-accent': token('on-accent'),
        success: token('success'),
        warning: token('warning'),
        danger: token('danger'),
        info: token('info'),
        'track-1': token('track-1'),
        'track-2': token('track-2'),
        'track-3': token('track-3'),
        'track-4': token('track-4'),
        'track-5': token('track-5'),
      },
      borderRadius: {
        xs: '4px',
        sm: '6px',
        DEFAULT: '8px',
        md: '8px',
        lg: '12px',
        xl: '16px',
        '2xl': '20px',
        '3xl': '28px',
      },
      boxShadow: {
        hairline: '0 1px 0 rgb(var(--shadow) / 0.05)',
        raised: '0 1px 2px rgb(var(--shadow) / 0.06), 0 8px 20px -10px rgb(var(--shadow) / 0.14)',
        pop: '0 22px 48px -16px rgb(var(--shadow) / 0.32), 0 4px 10px -4px rgb(var(--shadow) / 0.10)',
        sheet: '-24px 0 56px -20px rgb(var(--shadow) / 0.30)',
        ticket: '0 1px 1px rgb(var(--shadow) / 0.04), 0 18px 40px -18px rgb(var(--shadow) / 0.35)',
        focus: '0 0 0 3px rgb(var(--accent) / 0.22)',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'in-out-quart': 'cubic-bezier(0.76, 0, 0.24, 1)',
      },
      keyframes: {
        'rise-in': { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'none' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'pop-in': { from: { opacity: '0', transform: 'translateY(-4px) scale(0.98)' }, to: { opacity: '1', transform: 'none' } },
        shimmer: { from: { backgroundPosition: '200% 0' }, to: { backgroundPosition: '-200% 0' } },
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        'pulse-ring': {
          '0%': { boxShadow: '0 0 0 0 rgb(var(--accent) / 0.45)' },
          '70%': { boxShadow: '0 0 0 10px rgb(var(--accent) / 0)' },
          '100%': { boxShadow: '0 0 0 0 rgb(var(--accent) / 0)' },
        },
        'scan-line': { '0%, 100%': { transform: 'translateY(-110%)' }, '50%': { transform: 'translateY(110%)' } },
      },
      animation: {
        'rise-in': 'rise-in 420ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in': 'fade-in 300ms ease-out both',
        'pop-in': 'pop-in 180ms cubic-bezier(0.16, 1, 0.3, 1) both',
        shimmer: 'shimmer 1.6s linear infinite',
        marquee: 'marquee 48s linear infinite',
        'pulse-ring': 'pulse-ring 2s cubic-bezier(0.16, 1, 0.3, 1) infinite',
        'scan-line': 'scan-line 2.4s ease-in-out infinite',
      },
      maxWidth: {
        page: '1240px',
      },
    },
  },
  plugins: [animate],
};

export default preset;
