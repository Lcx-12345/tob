/* ============================================================
 * effects.js —— 全站动态特效系统
 * 职责：星云粒子背景画布、鼠标跟随光晕、点击烟花与波纹、
 *       壁纸应用、复制/图片权限控制、滚动视差、打字机等
 * 性能：单画布复用、粒子数自适应屏幕、标签页隐藏自动暂停
 * ============================================================ */
(function () {
  'use strict';
  const U = window.CBUtil;

  const Effects = {
    fireworkEnabled: true,   // 点击烟花开关（与设置面板联动）
    _raf: null,
    _particles: [],
    _mouse: { x: -9999, y: -9999 },
    _hidden: false,

    /* ================= 初始化入口 ================= */
    init() {
      const S = window.CBStore.getSettings();
      this.fireworkEnabled = S.firework !== false;

      this.initCanvas();        // 星云粒子背景
      this.initCursorGlow();    // 鼠标跟随光晕 + 准星
      this.initClickEffects();  // 点击波纹 + 烟花
      this.applyWallpaper(S.wallpaper || 'nebula');
      this.applyCopyPermission();
      this.bindVisibility();    // 标签页隐藏时暂停动画
      this.startLoop();
    },

    /* ================= 星云粒子背景画布 ================= */
    initCanvas() {
      let canvas = document.getElementById('cb-bg-canvas');
      if (!canvas) {
        canvas = U.el('canvas', { id: 'cb-bg-canvas' });
        document.body.prepend(canvas);
      }
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.resize();
      window.addEventListener('resize', U.debounce(() => this.resize(), 200));

      // 按屏幕面积自适应粒子数量（性能保护：小屏少粒子）
      const area = window.innerWidth * window.innerHeight;
      const count = Math.min(110, Math.max(40, Math.round(area / 16000)));
      this._particles = [];
      for (let i = 0; i < count; i++) {
        this._particles.push(this.makeParticle(true));
      }
      // 鼠标位置记录（粒子受鼠标微引力，产生「呼吸感」）
      window.addEventListener('pointermove', e => {
        this._mouse.x = e.clientX; this._mouse.y = e.clientY;
      }, { passive: true });
    },
    /** 创建单个背景粒子 */
    makeParticle(randomY) {
      return {
        x: Math.random() * this.canvas.w,
        y: randomY ? Math.random() * this.canvas.h : this.canvas.h + 10,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -(0.08 + Math.random() * 0.3),   // 缓慢上浮
        r: 0.6 + Math.random() * 1.8,
        hue: 170 + Math.random() * 120,       // 冰蓝→紫色域
        phase: Math.random() * Math.PI * 2,
        alpha: 0.25 + Math.random() * 0.55
      };
    },
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2); // DPR 封顶保性能
      const w = window.innerWidth, h = window.innerHeight;
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
      this.canvas.w = w; this.canvas.h = h;
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    /** 主渲染循环：粒子运动 + 连线星链 + 鼠标引力 */
    startLoop() {
      const ctx = this.ctx;
      let t = 0;
      const loop = () => {
        if (!this._hidden) {
          t += 0.016;
          ctx.clearRect(0, 0, this.canvas.w, this.canvas.h);
          const particles = this._particles;
          const m = this._mouse;

          for (const p of particles) {
            // 鼠标微引力：距离 140px 内轻微吸引，制造互动感
            const dx = m.x - p.x, dy = m.y - p.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 19600 && d2 > 100) {
              const f = 0.012 / Math.sqrt(d2);
              p.vx += dx * f; p.vy += dy * f;
            }
            // 阻尼 + 速度限幅，防止能量爆炸
            p.vx *= 0.985; p.vy *= 0.985;
            const sp = Math.hypot(p.vx, p.vy);
            if (sp > 0.9) { p.vx *= 0.9 / sp; p.vy *= 0.9 / sp; }
            p.x += p.vx; p.y += p.vy;
            // 边界循环
            if (p.y < -10) Object.assign(p, this.makeParticle(false));
            if (p.x < -10) p.x = this.canvas.w + 10;
            if (p.x > this.canvas.w + 10) p.x = -10;
            // 绘制发光点
            const alpha = p.alpha * (0.7 + 0.3 * Math.sin(t * 2 + p.phase));
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `hsla(${p.hue}, 100%, 70%, ${alpha})`;
            ctx.fill();
          }
          // 近距粒子连线（星链效果），距离阈值随屏幕自适应
          const maxD = Math.min(110, this.canvas.w / 10);
          for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
              const a = particles[i], b = particles[j];
              const dx = a.x - b.x, dy = a.y - b.y;
              const d = Math.hypot(dx, dy);
              if (d < maxD) {
                ctx.strokeStyle = `hsla(200, 100%, 70%, ${0.12 * (1 - d / maxD)})`;
                ctx.lineWidth = 0.6;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
              }
            }
          }
        }
        this._raf = requestAnimationFrame(loop);
      };
      loop();
    },
    /** 标签页隐藏时暂停 rAF，节省资源 */
    bindVisibility() {
      document.addEventListener('visibilitychange', () => {
        this._hidden = document.hidden;
      });
    },

    /* ================= 鼠标跟随光晕 + 十字准星 ================= */
    initCursorGlow() {
      // 触屏设备不启用光晕跟随
      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
      const glow = U.el('div', { class: 'cb-cursor-glow' });
      const dot = U.el('div', { class: 'cb-cursor-dot' });
      document.body.append(glow, dot);
      let gx = -999, gy = -999, tx = gx, ty = gy; // 光晕用缓动追赶，更顺滑
      window.addEventListener('pointermove', e => {
        tx = e.clientX; ty = e.clientY;
        dot.style.left = tx + 'px';
        dot.style.top = ty + 'px';
      }, { passive: true });
      const follow = () => {
        gx += (tx - gx) * 0.08;
        gy += (ty - gy) * 0.08;
        glow.style.left = gx + 'px';
        glow.style.top = gy + 'px';
        requestAnimationFrame(follow);
      };
      follow();
      // 按压态：准星放大
      window.addEventListener('pointerdown', () => document.body.classList.add('cb-cursor-press'));
      window.addEventListener('pointerup', () => document.body.classList.remove('cb-cursor-press'));
    },

    /* ================= 点击波纹 + 烟花绽放 ================= */
    initClickEffects() {
      document.addEventListener('pointerdown', e => {
        // 1) 可交互元素上的波纹
        const host = e.target.closest('.cb-btn, .cb-icon-btn, .cb-fab-btn, .cb-page-btn, .cb-tag, .cb-menu-item, .cb-card-hover, .cb-switch');
        if (host) {
          const rect = host.getBoundingClientRect();
          const size = Math.max(rect.width, rect.height) * 1.2;
          const ripple = U.el('span', {
            class: 'cb-ripple',
            style: `width:${size}px;height:${size}px;left:${e.clientX - rect.left - size / 2}px;top:${e.clientY - rect.top - size / 2}px`
          });
          if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
          host.style.overflow = host.style.overflow || 'hidden';
          host.appendChild(ripple);
          setTimeout(() => ripple.remove(), 700);
        }
        // 2) 全屏任意点击的烟花粒子（可开关）
        if (this.fireworkEnabled) this.spawnFirework(e.clientX, e.clientY);
      });
    },
    /** 在指定坐标绽放一圈烟花粒子 */
    spawnFirework(x, y) {
      const colors = ['var(--accent)', 'var(--accent-3)', 'var(--accent-4)', 'var(--accent-ok)'];
      const n = 10;
      for (let i = 0; i < n; i++) {
        const p = U.el('div', {
          class: 'cb-firework',
          style: `left:${x}px;top:${y}px;background:${colors[i % colors.length]}`
        });
        document.body.appendChild(p);
        const ang = (Math.PI * 2 * i) / n + Math.random() * 0.4;
        const dist = 34 + Math.random() * 46;
        // 用 Web Animations API 做抛射+淡出（自动清理，不占 rAF）
        p.animate([
          { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
          { transform: `translate(${Math.cos(ang) * dist - 2.5}px, ${Math.sin(ang) * dist - 2.5}px) scale(0.2)`, opacity: 0 }
        ], { duration: 480 + Math.random() * 260, easing: 'cubic-bezier(0.16,1,0.3,1)' })
          .onfinish = () => p.remove();
      }
    },

    /* ================= 壁纸系统 ================= */
    /** 应用指定 id 的内置壁纸到 body 背景 */
    setWallpaper(id) {
      window.CBStore.patchSettings({ wallpaper: id });
      this.applyWallpaper(id);
    },
    applyWallpaper(id) {
      const wp = window.CBConfig.wallpapers.find(w => w.id === id) || window.CBConfig.wallpapers[0];
      document.body.style.backgroundImage = wp.css === 'none' ? 'none' : wp.css;
    },

    /* ================= 复制 / 图片保存权限 ================= */
    /**
     * 根据设置启用/禁用：文本选择复制、右键菜单（图片另存）
     * 注意：放行输入框内的正常编辑操作
     */
    applyCopyPermission() {
      const S = window.CBStore.getSettings();
      // 清除旧监听（用命名空间标志判断）
      if (this._copyHandler) {
        document.removeEventListener('copy', this._copyHandler, true);
        document.removeEventListener('contextmenu', this._ctxHandler, true);
        document.body.style.userSelect = '';
      }
      this._copyHandler = e => {
        if (!S.allowCopy) {
          const tag = e.target.tagName;
          if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
            e.preventDefault();
            window.CBToast && window.CBToast.show('本站已关闭复制权限，可在控制中心开启', 'err');
          }
        }
      };
      this._ctxHandler = e => {
        if (e.target.tagName === 'IMG' && !S.allowSaveImg) {
          e.preventDefault();
          window.CBToast && window.CBToast.show('图片另存功能已被站长关闭', 'err');
        }
      };
      document.addEventListener('copy', this._copyHandler, true);
      document.addEventListener('contextmenu', this._ctxHandler, true);
      if (!S.allowCopy) document.body.style.userSelect = 'none';
    },

    /* ================= 打字机 ================= */
    /**
     * 逐字打印文本
     * @param {HTMLElement} node 目标元素
     * @param {string} text 完整文本
     * @param {number} speed 每字间隔 ms
     */
    typewriter(node, text, speed = 70) {
      node.textContent = '';
      const cursor = U.el('span', { class: 'cb-type-cursor' });
      node.appendChild(cursor);
      let i = 0;
      const timer = setInterval(() => {
        if (i >= text.length) { clearInterval(timer); return; }
        cursor.insertAdjacentText('beforebegin', text[i]);
        i++;
      }, speed);
      return () => clearInterval(timer);
    },

    /* ================= 滚动视差 ================= */
    /** 为 [data-parallax] 元素绑定视差：随滚动按系数位移 */
    bindParallax() {
      const nodes = U.$$('[data-parallax]');
      if (!nodes.length) return;
      const onScroll = U.throttle(() => {
        const sy = window.scrollY;
        nodes.forEach(n => {
          const factor = parseFloat(n.dataset.parallax) || 0.2;
          n.style.transform = `translateY(${sy * factor}px)`;
        });
      }, 30);
      window.addEventListener('scroll', onScroll, { passive: true });
    }
  };

  window.CBEffects = Effects;
})();
