/* ============================================================================
 *  NEBULA BLOG · 视觉特效层 effects.js
 * ----------------------------------------------------------------------------
 *  职责：
 *    1. 背景粒子点阵（requestAnimationFrame + 视口自适应 + 降频策略）
 *    2. 点击烟花绽放（前景画布）
 *    3. 鼠标跟随光晕与光点
 *    4. 点击波纹（控件级联波纹）
 *    5. 元素滚动渐入显现（IntersectionObserver）
 *    6. 页面转场遮罩
 *    7. 打字机效果、跑马灯初始化
 *    8. WebAudio 合成音效引擎（点击 / 点赞 / 留言 / 收藏）
 *    9. 图片懒加载（IntersectionObserver + 淡入）
 *   依赖：config.js / store.js
 * ==========================================================================*/
window.App = window.App || {};

App.fx = (function () {
  'use strict';

  const U = App.util;
  const $ = U.$, $$ = U.$$;
  /** 全局特效开关的实时快照 */
  let FX = App.store.getFx();

  /** 重新读取特效开关（控制台切换后调用） */
  function refreshFlags() { FX = App.store.getFx(); }

  /* ==========================================================================
   * 一、背景粒子点阵
   *   - 粒子数量随屏幕面积自适应，移动端自动减半
   *   - 页面隐藏（visibilitychange）时暂停，节省电量
   *   - 鼠标靠近时粒子轻微避让（仅桌面端）
   * ========================================================================*/
  function initParticles() {
    const canvas = document.getElementById('bgCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, particles = [], raf = null, running = true;
    const mouse = { x: -9999, y: -9999 };

    /** 依据窗口尺寸重设画布并重新生成粒子 */
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 粒子数量：面积 / 16000，移动端再乘 0.55
      const area = W * H;
      let count = Math.floor(area / 16000);
      count = Math.min(Math.max(count, 26), 130);
      if (window.innerWidth < 640) count = Math.floor(count * 0.55);

      particles = [];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: Math.random() * 1.7 + 0.5,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          hue: Math.random() < 0.55 ? 190 : (Math.random() < 0.5 ? 265 : 165),
          a: Math.random() * 0.45 + 0.2,
        });
      }
    }

    /** 单帧绘制 */
    function draw() {
      if (!running) { raf = requestAnimationFrame(draw); return; }
      ctx.clearRect(0, 0, W, H);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy;

        // 边界回弹
        if (p.x < -12) p.x = W + 12;
        if (p.x > W + 12) p.x = -12;
        if (p.y < -12) p.y = H + 12;
        if (p.y > H + 12) p.y = -12;

        // 鼠标避让（仅桌面端且指针有效）
        if (mouse.x > -1000 && window.innerWidth > 860) {
          const dx = p.x - mouse.x, dy = p.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 12000 && d2 > 1) {
            const f = (12000 - d2) / 12000 * 0.55;
            p.x += dx * 0.004 * f * 10;
            p.y += dy * 0.004 * f * 10;
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'hsla(' + p.hue + ',100%,72%,' + p.a + ')';
        ctx.shadowBlur = 8;
        ctx.shadowColor = 'hsla(' + p.hue + ',100%,65%,.7)';
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // 少量粒子之间连线，形成点阵网络感（性能考虑只连接邻近粒子）
      ctx.lineWidth = 0.6;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = dx * dx + dy * dy;
          if (dist < 13000) {
            ctx.strokeStyle = 'rgba(111,227,255,' + (0.1 * (1 - dist / 13000)).toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      raf = requestAnimationFrame(draw);
    }

    resize();
    draw();

    let resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 180);
    });

    window.addEventListener('mousemove', function (e) {
      mouse.x = e.clientX; mouse.y = e.clientY;
    }, { passive: true });

    // 页面不可见时暂停绘制
    document.addEventListener('visibilitychange', function () {
      running = !document.hidden;
    });

    // 尊重系统「减少动态效果」偏好
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      running = false;
    }
  }

  /* ==========================================================================
   * 二、点击烟花
   *   - 自实现粒子系统，粒子数随爆炸力度变化
   *   - 粒子带重力与阻尼，寿命结束自动移除
   *   - 连续点击会限制同时存活的粒子总数，避免性能骤降
   * ========================================================================*/
  function initFirework() {
    const canvas = document.getElementById('fxCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    const parts = [];
    const COLORS = ['111,227,255', '22,245,212', '168,85,247', '255,122,26', '255,255,255'];

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', U.debounce(resize, 160));

    /** 在指定坐标炸开一朵烟花 */
    function explode(x, y) {
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const count = 26 + Math.floor(Math.random() * 22);
      const speed = 1.6 + Math.random() * 2.4;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.28;
        const v = speed * (0.5 + Math.random() * 0.9);
        parts.push({
          x: x, y: y,
          vx: Math.cos(angle) * v,
          vy: Math.sin(angle) * v,
          r: Math.random() * 1.9 + 0.7,
          life: 1,
          decay: 0.012 + Math.random() * 0.014,
          color: color,
        });
      }
      // 上限保护
      if (parts.length > 900) parts.splice(0, parts.length - 900);
    }

    function loop() {
      ctx.clearRect(0, 0, W, H);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.x += p.vx; p.y += p.vy;
        p.vy += 0.045;          // 重力
        p.vx *= 0.985; p.vy *= 0.985; // 阻尼
        p.life -= p.decay;
        if (p.life <= 0) { parts.splice(i, 1); continue; }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + p.color + ',' + (p.life * 0.9).toFixed(3) + ')';
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(' + p.color + ',.85)';
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      requestAnimationFrame(loop);
    }
    loop();

    // 全局点击事件：非交互元素上绽放烟花
    document.addEventListener('click', function (e) {
      if (!FX.firework) return;
      // 交互控件上不触发，避免与按钮反馈冲突
      if (e.target.closest('button, a, input, textarea, select, .tool-btn, .act-btn, .page-btn, .chip, .big-tag')) return;
      explode(e.clientX, e.clientY);
    });
  }

  /* ==========================================================================
   * 三、鼠标跟随光晕与光点
   * ========================================================================*/
  function initCursor() {
    const glow = document.createElement('div');
    glow.className = 'cursor-glow';
    const dot = document.createElement('div');
    dot.className = 'cursor-dot';
    document.body.appendChild(glow);
    document.body.appendChild(dot);

    let gx = 0, gy = 0, tx = 0, ty = 0, active = false;

    window.addEventListener('mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!active) {
        active = true;
        glow.classList.add('active');
        dot.classList.add('active');
      }
      dot.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
      active = false;
      glow.classList.remove('active');
      dot.classList.remove('active');
    });

    document.addEventListener('mousedown', function () {
      dot.classList.add('click');
      setTimeout(function () { dot.classList.remove('click'); }, 140);
    });

    /** 光晕使用缓动跟随，营造惯性拖尾感 */
    function raf() {
      gx += (tx - gx) * 0.12;
      gy += (ty - gy) * 0.12;
      glow.style.transform = 'translate(' + gx + 'px,' + gy + 'px)';
      requestAnimationFrame(raf);
    }
    raf();
  }

  /* ==========================================================================
   * 四、点击波纹（控件级联波纹）
   * ========================================================================*/
  function initRipple() {
    document.addEventListener('pointerdown', function (e) {
      if (!FX.ripple) return;
      const host = e.target.closest('.btn, .icon-btn, .tool-btn, .act-btn, .chip, .page-btn, .big-tag, .rank-tab');
      if (!host) return;
      if (!host.classList.contains('ripple-host')) host.classList.add('ripple-host');

      const rect = host.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
      ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
      host.appendChild(ripple);
      setTimeout(function () { if (ripple.parentNode) ripple.parentNode.removeChild(ripple); }, 640);
    });
  }

  /* ==========================================================================
   * 五、元素滚动渐入显现
   * ========================================================================*/
  let revealObserver = null;
  function initReveal() {
    if (!('IntersectionObserver' in window)) {
      $$('.reveal').forEach(function (el) { el.classList.add('in'); });
      return;
    }
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });

    /** 对新加入 DOM 的元素重新注册观察 */
    function observeAll() {
      $$('.reveal:not(.in)').forEach(function (el) { revealObserver.observe(el); });
    }
    observeAll();
    return observeAll;
  }

  /** 供动态渲染内容后调用：重新注册渐入观察 */
  function refreshReveal() {
    if (!revealObserver) return;
    $$('.reveal:not(.in)').forEach(function (el) { revealObserver.observe(el); });
  }

  /* ==========================================================================
   * 六、页面转场遮罩
   * ========================================================================*/
  function initTransition() {
    const mask = document.createElement('div');
    mask.className = 'page-transition';
    mask.innerHTML = '<div class="pt-logo">NEBULA · LOADING</div>';
    document.body.appendChild(mask);
    let busy = false;

    /** 站内链接跳转前播放转场 */
    document.addEventListener('click', function (e) {
      if (!FX.transition) return;
      const a = e.target.closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (href.charAt(0) === '#' || a.target === '_blank') return;
      if (/^(https?:)?\/\//.test(href) && href.indexOf(location.host) === -1) return;
      if (busy) { e.preventDefault(); return; }
      busy = true;
      mask.classList.add('on');
      setTimeout(function () {
        location.href = a.href;
      }, 320);
    });

    // 浏览器前进/后退时关闭遮罩
    window.addEventListener('pageshow', function () {
      mask.classList.remove('on');
      busy = false;
    });
  }

  /* ==========================================================================
   * 七、打字机效果
   *   typewrite(el, text, opts) —— 支持速度、循环、完成后回调
   * ========================================================================*/
  function typewrite(el, text, opts) {
    if (!el) return;
    const o = Object.assign({ speed: 55, cursor: true, loop: false, delay: 0 }, opts || {});
    let i = 0;
    el.textContent = '';
    const cursor = document.createElement('span');
    cursor.className = 'type-cursor';
    el.appendChild(cursor);

    function tick() {
      if (i < text.length) {
        el.textContent = text.slice(0, ++i);
        setTimeout(tick, o.speed + Math.random() * 40);
      } else if (o.loop) {
        setTimeout(function () {
          i = 0; el.textContent = ''; tick();
        }, 2600);
      } else {
        if (o.cursor) el.appendChild(cursor);
        if (o.done) o.done();
      }
    }
    setTimeout(tick, o.delay || 0);
  }

  /* ==========================================================================
   * 八、跑马灯（公告栏）
   *   复制内容以保证无缝循环
   * ========================================================================*/
  function initMarquee(root) {
    const track = root.querySelector('.marquee-track');
    if (!track || track.dataset.done === '1') return;
    const html = track.innerHTML;
    track.innerHTML = html + html;
    track.dataset.done = '1';
  }

  /* ==========================================================================
   * 九、WebAudio 合成音效引擎
   *   不依赖任何外部音频文件，全部用振荡器实时合成，离线可用。
   * ========================================================================*/
  const Sound = (function () {
    let ctx = null;
    let volume = App.cfg.sound.volume;

    /** 惰性创建 AudioContext（浏览器要求用户手势后才可播放） */
    function ensure() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }

    /** 播放单个音符 */
    function tone(freq, dur, type, vol, delay) {
      const c = ensure();
      if (!c) return;
      const t0 = c.currentTime + (delay || 0);
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * volume), t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain); gain.connect(c.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    }

    /** 播放一段频率滑音（用于点赞、收藏等上行音效） */
    function sweep(f1, f2, dur, type, vol) {
      const c = ensure();
      if (!c) return;
      const t0 = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(f1, t0);
      osc.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * volume), t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain); gain.connect(c.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    }

    return {
      /** 设置音量 0~1 */
      setVolume: function (v) { volume = Math.max(0, Math.min(1, v)); },
      getVolume: function () { return volume; },
      /** 通用播放入口 */
      play: function (kind) {
        if (!FX.sound) return;
        switch (kind) {
          case 'like':
            sweep(520, 1180, 0.22, 'triangle', 0.28);
            tone(1560, 0.16, 'sine', 0.14, 0.1);
            break;
          case 'collect':
            sweep(420, 880, 0.2, 'sine', 0.22);
            tone(1320, 0.14, 'sine', 0.12, 0.08);
            break;
          case 'comment':
          case 'message':
            tone(660, 0.1, 'square', 0.16);
            tone(880, 0.12, 'square', 0.14, 0.09);
            tone(1320, 0.16, 'square', 0.1, 0.19);
            break;
          case 'error':
            tone(220, 0.18, 'sawtooth', 0.16);
            tone(165, 0.24, 'sawtooth', 0.14, 0.1);
            break;
          case 'success':
            tone(784, 0.1, 'sine', 0.16);
            tone(1046, 0.12, 'sine', 0.14, 0.08);
            break;
          default: // click
            tone(880, 0.06, 'sine', 0.12);
        }
      },
    };
  })();

  /* ==========================================================================
   * 十、图片懒加载
   *   对 <img data-src="..."> 使用 IntersectionObserver，
   *   进入视口后再设置 src，并添加淡入动画。
   * ========================================================================*/
  function initLazyImage() {
    if (!('IntersectionObserver' in window)) {
      $$('img[data-src]').forEach(function (img) {
        img.src = img.getAttribute('data-src');
        img.removeAttribute('data-src');
      });
      return;
    }
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        const img = entry.target;
        const src = img.getAttribute('data-src');
        if (src) {
          img.addEventListener('load', function () { img.classList.add('loaded'); }, { once: true });
          img.src = src;
          img.removeAttribute('data-src');
        }
        io.unobserve(img);
      });
    }, { rootMargin: '160px 0px' });

    /** 注册所有待加载图片（动态内容渲染后调用） */
    function observeAll() {
      $$('img[data-src]').forEach(function (img) { io.observe(img); });
    }
    observeAll();
    return observeAll;
  }

  /* ==========================================================================
   * 十一、页面滚动视差（背景层轻微位移）
   * ========================================================================*/
  function initParallax() {
    const layers = $$('[data-parallax]');
    if (!layers.length) return;
    let ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        const y = window.pageYOffset || document.documentElement.scrollTop;
        layers.forEach(function (el) {
          const speed = parseFloat(el.getAttribute('data-parallax')) || 0.1;
          el.style.transform = 'translate3d(0,' + (y * speed).toFixed(2) + 'px,0)';
        });
        ticking = false;
      });
    }, { passive: true });
  }

  /* ==========================================================================
   * 十二、全局初始化
   * ========================================================================*/
  function init() {
    refreshFlags();
    if (FX.particle) initParticles();
    if (FX.firework) initFirework();
    if (FX.glow) initCursor();
    if (FX.ripple) initRipple();
    if (FX.reveal) initReveal();
    if (FX.transition) initTransition();
    initLazyImage();
    initParallax();
    // 首次交互时解锁 WebAudio
    document.addEventListener('pointerdown', function once() {
      Sound.play('click');
      document.removeEventListener('pointerdown', once);
    }, { once: true });
  }

  return {
    init: init,
    refreshFlags: refreshFlags,
    typewrite: typewrite,
    initMarquee: initMarquee,
    refreshReveal: refreshReveal,
    Sound: Sound,
    getFX: function () { return FX; },
  };
})();
