/**
 * ============================================================
 *  NEBULA BLOG · Tailwind CSS v3 配置
 *  说明：
 *   1. content 扫描 html + js，确保 JS 动态渲染的模板里的原子类
 *      也能被 Tailwind 扫描并生成对应样式。
 *   2. colors 中定义的色板与 css/main.css 里的 CSS 变量保持一致，
 *      便于在模板里直接使用 tailwind 原子类实现赛博配色。
 *   3. 本项目不依赖 CDN，构建产物 css/tailwind.css 为本地静态文件，
 *      保证完全离线可运行。
 * ============================================================
 */
module.exports = {
  content: ['./*.html', './js/**/*.js'],
  theme: {
    extend: {
      colors: {
        /* 深空黑系 —— 页面基底 */
        space: {
          950: '#02030a',
          900: '#04050c',
          800: '#080b18',
          700: '#0d1226',
          600: '#141b36',
        },
        /* 电光冰蓝 */
        ice: {
          DEFAULT: '#6fe3ff',
          soft: '#a8ecff',
          deep: '#2aa8d8',
        },
        /* 荧光青 */
        fluo: {
          DEFAULT: '#16f5d4',
          soft: '#7dffe9',
          deep: '#0bb8a0',
        },
        /* 霓虹紫 */
        neon: {
          DEFAULT: '#a855f7',
          soft: '#d8b4fe',
          deep: '#7c3aed',
        },
        /* 赛博橙 */
        cyber: {
          DEFAULT: '#ff7a1a',
          soft: '#ffb066',
          deep: '#d95d06',
        },
      },
      fontFamily: {
        /* 艺术字 / 标题字体栈（全部为本地系统字体，保证离线） */
        display: ['"Rajdhani"', '"Orbitron"', '"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'],
        body: ['"PingFang SC"', '"Microsoft YaHei"', '"Helvetica Neue"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', '"Consolas"', '"Courier New"', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(111,227,255,.22), 0 0 22px -6px rgba(111,227,255,.55)',
        'glow-cyan': '0 0 0 1px rgba(22,245,212,.28), 0 0 26px -6px rgba(22,245,212,.6)',
        'glow-purple': '0 0 0 1px rgba(168,85,247,.30), 0 0 28px -6px rgba(168,85,247,.62)',
        'glow-orange': '0 0 0 1px rgba(255,122,26,.30), 0 0 28px -6px rgba(255,122,26,.60)',
        panel: '0 18px 50px -22px rgba(0,0,0,.85)',
      },
      backgroundImage: {
        /* 全站主渐变（冰蓝 → 荧光青 → 霓虹紫 → 赛博橙） */
        'grad-main': 'linear-gradient(120deg,#6fe3ff 0%,#16f5d4 28%,#a855f7 66%,#ff7a1a 100%)',
        'grad-text': 'linear-gradient(92deg,#6fe3ff,#16f5d4 35%,#a855f7 70%,#ff7a1a)',
      },
      keyframes: {
        floaty: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        spinSlow: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        pulseRing: {
          '0%': { transform: 'scale(.85)', opacity: '.85' },
          '100%': { transform: 'scale(1.7)', opacity: '0' },
        },
      },
      animation: {
        floaty: 'floaty 6s ease-in-out infinite',
        'spin-slow': 'spinSlow 14s linear infinite',
        shimmer: 'shimmer 6s ease infinite',
        'pulse-ring': 'pulseRing 2.4s ease-out infinite',
      },
      transitionTimingFunction: {
        cyber: 'cubic-bezier(.22,1,.36,1)',
      },
    },
  },
  plugins: [],
};
