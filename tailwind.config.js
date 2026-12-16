/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'cine-bg': '#08090D',
        'cine-bg-secondary': '#0E1017',
        'cine-surface': '#141720',
        'cine-primary': '#E6C896',
        'cine-accent': '#E05252',
        'cine-gold': '#F0B93A',
        'cine-foreground': '#F4F1EA',
        'cine-muted': 'rgba(244, 241, 234, 0.56)',
        'cine-border': 'rgba(255, 255, 255, 0.08)',
      },
      fontFamily: {
        display: ['var(--font-display)', 'sans-serif'],
        body: ['var(--font-body)', 'sans-serif'],
        editorial: ['var(--font-editorial)', 'Georgia', 'serif'],
      },
      backgroundImage: {
        'hero-gradient':
          'linear-gradient(to bottom, rgba(8,9,13,0.45) 0%, rgba(8,9,13,0.15) 40%, rgba(8,9,13,0.95) 100%)',
        'card-gradient':
          'linear-gradient(to top, rgba(8,9,13,0.96) 0%, rgba(8,9,13,0.48) 42%, transparent 74%)',
        'cine-gradient': 'linear-gradient(135deg, #F4F1EA 0%, #E6C896 100%)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.25rem',
        '4xl': '1.75rem',
      },
      backdropBlur: {
        xs: '4px',
      },
      animation: {
        shimmer: 'shimmer 1.8s infinite',
        'modal-in': 'modalSlideIn 0.28s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'fade-in': 'fadeIn 0.3s ease forwards',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        marquee: 'marquee 42s linear infinite',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      boxShadow: {
        card: '0 8px 30px rgba(0, 0, 0, 0.45)',
        'card-hover': '0 22px 44px rgba(0, 0, 0, 0.65)',
        'glow-accent': '0 8px 28px rgba(224, 82, 82, 0.22)',
        'glow-primary': '0 8px 28px rgba(230, 200, 150, 0.16)',
      },
      transitionTimingFunction: {
        cinema: 'cubic-bezier(0.22, 1, 0.36, 1)',
        smooth: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
      },
    },
  },
  plugins: [],
};
