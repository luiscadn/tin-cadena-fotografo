module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],

  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: '#FBFBF9',
          muted: '#F5F5F0',
        },
        obsidian: {
          DEFAULT: '#121212',
          soft: '#1E1E1E',
        },
        accent: {
          gold: '#C5A059',
        },
        ember: '#E0633A',
        'ember-ink': '#A3401C',
        ivory: '#F4EFE4',
        ink: '#0F0E0C',
      },
      fontFamily: {
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        display: ['"Cormorant"', '"Cormorant Garamond"', 'Georgia', 'serif'],
        'serif-text': ['"Cormorant Garamond"', 'Georgia', 'serif'],
        grotesk: ['"Hanken Grotesk"', 'system-ui', 'sans-serif'],
        script: ['"Pinyon Script"', 'cursive'],
      },
      keyframes: {
        scrollhint: {
          '0%': { transform: 'scaleY(0)', transformOrigin: 'top' },
          '50%': { transform: 'scaleY(1)', transformOrigin: 'top' },
          '51%': { transform: 'scaleY(1)', transformOrigin: 'bottom' },
          '100%': { transform: 'scaleY(0)', transformOrigin: 'bottom' },
        },
      },
      animation: {
        scrollhint: 'scrollhint 2.2s cubic-bezier(0.65, 0, 0.35, 1) infinite',
      },
      borderRadius: {
        none: '0px',
        sm: '2px',
      },
    },
  },

  plugins: [
    require('daisyui'),
  ],

  daisyui: {
    themes: ['dark'],
  },
}