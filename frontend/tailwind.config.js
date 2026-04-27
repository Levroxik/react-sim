/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}', './public/index.html'],
  theme: {
    extend: {
      colors: {
        // Legacy project tokens (kept so other pages don't break)
        surface: {
          DEFAULT: '#0b0e11',
          950: '#080A0E',
          900: '#0C0E14',
          800: '#141620',
          700: '#1C1F2E',
          600: '#272B3B',
          500: '#353A4D',
          // Stitch / Material 3 container tiers
          bright: '#282d31',
          variant: '#22262b',
          dim: '#0b0e11',
          tint: '#85adff',
          container: '#161a1e',
          'container-lowest': '#000000',
          'container-low': '#101417',
          'container-high': '#1c2024',
          'container-highest': '#22262b',
        },
        accent: {
          DEFAULT: '#3B82F6',
          green: '#22C55E',
          red: '#EF4444',
          amber: '#F59E0B',
          purple: '#A855F7',
          cyan: '#06B6D4',
        },
        // Stitch "Kinetic Observatory" palette
        primary: {
          DEFAULT: '#85adff',
          dim: '#0070eb',
          fixed: '#6c9fff',
          'fixed-dim': '#5191ff',
          container: '#6c9fff',
        },
        'on-primary': {
          DEFAULT: '#002c65',
          container: '#00214f',
          fixed: '#000000',
          'fixed-variant': '#002a61',
        },
        'inverse-primary': '#005bc2',
        secondary: {
          DEFAULT: '#00fc40',
          dim: '#00ec3b',
          fixed: '#00fc40',
          'fixed-dim': '#00ec3b',
          container: '#006e16',
        },
        'on-secondary': {
          DEFAULT: '#005a10',
          container: '#e6ffdc',
          fixed: '#00440a',
          'fixed-variant': '#006513',
        },
        tertiary: {
          DEFAULT: '#fab0ff',
          dim: '#e48fec',
          fixed: '#f39cfb',
          'fixed-dim': '#e48fec',
          container: '#f39cfb',
        },
        'on-tertiary': {
          DEFAULT: '#6b1f77',
          container: '#60136d',
          fixed: '#41004d',
          'fixed-variant': '#6a1f76',
        },
        background: '#0b0e11',
        'on-background': '#f8f9fe',
        'on-surface': {
          DEFAULT: '#f8f9fe',
          variant: '#a9abaf',
        },
        'inverse-surface': '#f8f9fe',
        'inverse-on-surface': '#535559',
        outline: {
          DEFAULT: '#737679',
          variant: '#45484c',
        },
        error: {
          DEFAULT: '#ff716c',
          dim: '#d7383b',
          container: '#9f0519',
        },
        'on-error': {
          DEFAULT: '#490006',
          container: '#ffa8a3',
        },
        // Apex Telemetry — engineering-tool palette
        telemetry: {
          bg: '#0a0a0a',
          surface: '#0c0c0c',
          border: '#1f1f1f',
          borderDim: '#161616',
          cyan: '#00e5ff',
          orange: '#ff8a3d',
          green: '#4ade80',
          red: '#ef4444',
          amber: '#fbbf24',
          purple: '#a855f7',
          text: '#eeeeee',
          textDim: '#888888',
          textTertiary: '#555555',
          textDisabled: '#444444',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
      },
      boxShadow: {
        glow: '0 0 20px rgba(59, 130, 246, 0.15)',
        'glow-green': '0 0 20px rgba(34, 197, 94, 0.2)',
        'glow-red': '0 0 20px rgba(239, 68, 68, 0.2)',
        'glow-amber': '0 0 20px rgba(245, 158, 11, 0.2)',
        card: '0 4px 24px rgba(0, 0, 0, 0.3)',
      },
    },
  },
  plugins: [],
};
