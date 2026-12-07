/* ============================================================
 * components.js —— 全站公共组件装配中心
 * 职责：注入导航栏/移动端抽屉/悬浮工具栏/页脚/加载层，
 *       Toast 提示、页面加载进度条、页面转场、全局字体调节
 * 每个页面仅需：CBComponents.init({ active: '页面标识' })
 * ============================================================ */
(function () {
  'use strict';
  const U = window.CBUtil;
  const CFG = window.CBConfig;
  const SITE = CFG.site;

  /** 导航菜单定义：active 标识与 href 对应 */
  const MENUS = [
    { key: 'index',    label: '首页',     href: 'index.html',    icon: '🏠' },
    { key: 'articles', label: '全部文章', href: 'index.html#articles', icon: '📚' },
    { key: 'tags',     label: '标签分类', href: 'tags.html',     icon: '🏷️' },
    { key: 'archive',  label: '文章归档', href: 'archive.html',  icon: '📅' },
    { key: 'collect',  label: '个人收藏', href: 'collect.html',  icon: '⭐' },
    { key: 'message',  label: '访客留言', href: 'message.html',  icon: '💬' },
    { key: 'about',    label: '关于本站', href: 'about.html',    icon: '🛸' }
  ];

  const Components = {
    /**
     * 初始化全站公共组件
     * @param {Object} opt { active: 菜单高亮 key }
     */
    init(opt) {
      opt = opt || {};
      this.injectLoader();       // 加载层（最先注入，遮罩加载过程）
      this.injectProgress();     // 顶部进度条
      this.injectToastWrap();    // Toast 容器
      this.injectNav(opt.active);// 导航栏
      this.injectFab();          // 悬浮工具栏
      this.injectFooter();       // 页脚
      this.initPageTransition(); // 页面转场拦截
      this.initNavScroll();      // 滚动改变导航形态
      window.CBAudio.bindGlobal(); // 全局音效委托
      // 窗口加载完成后：收起加载层
      const hideLoader = () => setTimeout(() => {
        const l = document.querySelector('.cb-loader');
        if (l) { l.classList.add('hide'); setTimeout(() => l.remove(), 700); }
        document.body.classList.add('cb-page-enter');
      }, 350);
      if (document.readyState === 'complete') hideLoader();
      else window.addEventListener('load', hideLoader);
      // 兜底：8 秒后强制收起，避免极端情况下卡在加载页
      setTimeout(hideLoader, 8000);
    },

    /* ================= 全屏加载动画 ================= */
    injectLoader() {
      if (document.querySelector('.cb-loader')) return;
      document.body.insertAdjacentHTML('afterbegin', `
        <div class="cb-loader">
          <div class="cb-loader-core">
            <span class="ring"></span><span class="ring"></span><span class="ring"></span>
            <span class="core-text">CORE</span>
          </div>
          <div class="cb-loader-dots"><i></i><i></i><i></i></div>
          <div class="cb-loader-tip">SYSTEM BOOTING · 星核启动中</div>
        </div>`);
    },

    /* ================= 顶部加载进度条 ================= */
    injectProgress() {
      if (document.querySelector('.cb-progress')) return;
      const bar = U.el('div', { class: 'cb-progress' });
      document.body.appendChild(bar);
      // 模拟渐进加载：20% → 60% → 90% → 100%
      let p = 0;
      const tick = setInterval(() => {
        p = Math.min(p + Math.random() * 22, 90);
        bar.style.width = p + '%';
      }, 120);
      window.addEventListener('load', () => {
        clearInterval(tick);
        bar.style.width = '100%';
        bar.classList.add('done');
        setTimeout(() => bar.remove(), 1200);
      });
    },

    /* ================= Toast 提示容器 ================= */
    injectToastWrap() {
      if (document.querySelector('.cb-toast-wrap')) return;
      document.body.appendChild(U.el('div', { class: 'cb-toast-wrap' }));
    },

    /* ================= 导航栏 ================= */
    injectNav(active) {
      const items = MENUS.map(m => `
        <a class="cb-menu-item ${m.key === active ? 'active' : ''}" href="${m.href}"
           data-sound data-icon="${m.icon}">${m.label}</a>`).join('');

      const nav = U.el('header', { class: 'cb-nav', html: `
        <div class="cb-nav-inner">
          <a class="cb-logo" href="index.html" title="${SITE.slogan}">
            ${SITE.name}<span class="cb-logo-sub">${SITE.nameEn}</span>
          </a>
          <nav class="cb-menu">${items}</nav>
          <div class="cb-nav-right">
            <div class="cb-search-box">
              <input class="cb-input" id="cb-search-input" placeholder="搜索文章 / 标签 / 作者…"
                     style="width:210px;height:38px;padding:0 14px" autocomplete="off">
              <div class="cb-suggest" id="cb-suggest"></div>
            </div>
            <button class="cb-icon-btn" id="cb-theme-btn" title="快速切换主题" data-sound="toggle">🌓</button>
            <button class="cb-icon-btn" id="cb-settings-btn" title="控制中心 / 设置" data-sound>⚙️</button>
            <button class="cb-burger" id="cb-burger" aria-label="菜单"><span></span><span></span><span></span></button>
          </div>
        </div>` });
      // 移动端抽屉
      const drawer = U.el('div', { class: 'cb-drawer', html: `<nav class="cb-menu">${items}</nav>` });

      document.body.prepend(nav, drawer);

      /* ---------- 交互绑定 ---------- */
      // 汉堡开关
      const burger = document.getElementById('cb-burger');
      burger.addEventListener('click', () => {
        burger.classList.toggle('open');
        drawer.classList.toggle('open');
        window.CBAudio.toggle();
      });
      // 点击抽屉菜单后自动收起
      drawer.addEventListener('click', e => {
        if (e.target.closest('a')) {
          burger.classList.remove('open');
          drawer.classList.remove('open');
        }
      });
      // 快捷主题循环切换
      document.getElementById('cb-theme-btn').addEventListener('click', () => {
        const next = window.CBTheme.cycle();
        window.CBToast.show(`${next.icon} 已切换到「${next.name}」主题`);
      });
      // 打开控制中心
      document.getElementById('cb-settings-btn').addEventListener('click', () => {
        window.CBTheme.openSettingsPanel();
      });

      // 窄屏下搜索框缩窄
      const si = document.getElementById('cb-search-input');
      const fit = () => { si.style.width = window.innerWidth < 760 ? '120px' : '210px'; };
      fit(); window.addEventListener('resize', U.debounce(fit, 150));
      // 接入搜索系统
      window.CBSearch.bind(si, document.getElementById('cb-suggest'));
    },

    /* ================= 滚动时导航形态变化 ================= */
    initNavScroll() {
      const nav = document.querySelector('.cb-nav');
      const onScroll = U.throttle(() => {
        nav.classList.toggle('scrolled', window.scrollY > 30);
      }, 60);
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    },

    /* ================= 右下角多功能悬浮工具栏（六大功能） ================= */
    injectFab() {
      const fab = U.el('div', { class: 'cb-fab', html: `
        <button class="cb-fab-btn" id="fab-top" data-sound title="回到顶部">🚀<span class="cb-fab-tip">一键置顶</span></button>
        <button class="cb-fab-btn" id="fab-up" data-sound title="平滑回顶">⬆️<span class="cb-fab-tip">回到顶部</span></button>
        <button class="cb-fab-btn" id="fab-theme" data-sound="toggle" title="切换主题">🎨<span class="cb-fab-tip">主题切换</span></button>
        <button class="cb-fab-btn" id="fab-font" data-sound title="字体调节">🔤<span class="cb-fab-tip">字体调节</span></button>
        <button class="cb-fab-btn" id="fab-msg" data-sound title="留言快捷入口">💬<span class="cb-fab-tip">访客留言</span></button>
        <button class="cb-fab-btn" id="fab-refresh" data-sound title="刷新页面">🔄<span class="cb-fab-tip">页面刷新</span></button>` });
      document.body.appendChild(fab);

      // 一键置顶：火箭动画 + 瞬时置顶
      document.getElementById('fab-top').addEventListener('click', function () {
        this.classList.remove('cb-anim-rocket');
        void this.offsetWidth; // 重启动画
        this.classList.add('cb-anim-rocket');
        window.scrollTo({ top: 0 });
        window.CBToast.show('🚀 已抵达页面顶部');
      });
      // 回到顶部：平滑滚动
      document.getElementById('fab-up').addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      // 主题循环
      document.getElementById('fab-theme').addEventListener('click', () => {
        const next = window.CBTheme.cycle();
        window.CBToast.show(`${next.icon} 已切换到「${next.name}」主题`);
      });
      // 字体调节面板
      document.getElementById('fab-font').addEventListener('click', () => this.openFontPanel());
      // 留言快捷入口
      document.getElementById('fab-msg').addEventListener('click', () => this.goto('message.html'));
      // 刷新
      document.getElementById('fab-refresh').addEventListener('click', () => location.reload());
    },

    /* ================= 全局字体调节面板 ================= */
    openFontPanel() {
      const S = window.CBStore.getSettings();
      const scale = S.fontScale || 100; // 全局字号百分比
      const mask = U.el('div', { class: 'cb-modal-mask', html: `
        <div class="cb-modal" style="max-width:420px">
          <div class="cb-modal-head"><span>🔤 字体调节</span><button class="cb-icon-btn" data-close>✕</button></div>
          <div class="cb-modal-body">
            <div class="cb-setting-row">
              <span>全局字号 <b data-scale-val>${scale}%</b></span>
              <input type="range" class="cb-range" data-font-range min="85" max="130" step="5" value="${scale}" style="width:150px">
            </div>
            <p style="font-size:.8rem;color:var(--text-3);margin-top:10px;line-height:1.7">
              调节全站基准字号；文章详情页还有独立的「阅读设置」，可分别控制正文字号、行距、字间距与背景亮度。
            </p>
            <button class="cb-btn cb-btn-ghost cb-btn-sm" data-font-reset style="margin-top:12px;color:var(--text-2)">恢复默认 100%</button>
          </div>
        </div>` });
      document.body.appendChild(mask);
      requestAnimationFrame(() => mask.classList.add('open'));
      const apply = v => {
        document.documentElement.style.fontSize = (16 * v / 100) + 'px';
        mask.querySelector('[data-scale-val]').textContent = v + '%';
        window.CBStore.patchSettings({ fontScale: v });
      };
      const range = mask.querySelector('[data-font-range]');
      range.addEventListener('input', U.debounce(function () { apply(this.value); }, 60));
      mask.addEventListener('click', e => {
        if (e.target === mask || e.target.closest('[data-close]')) {
          mask.classList.remove('open'); setTimeout(() => mask.remove(), 300);
        }
        if (e.target.closest('[data-font-reset]')) {
          range.value = 100; apply(100); window.CBAudio.click();
        }
      });
    },

    /* ================= 页脚 ================= */
    injectFooter() {
      const year = new Date().getFullYear();
      const days = Math.max(1, Math.ceil((Date.now() - new Date(SITE.birthDate + 'T00:00:00').getTime()) / 86400000));
      const footer = U.el('footer', { class: 'cb-footer', html: `
        <div class="cb-footer-links">
          <a href="index.html">首页</a><a href="tags.html">标签</a><a href="archive.html">归档</a>
          <a href="collect.html">收藏</a><a href="message.html">留言</a><a href="about.html">关于</a>
          <a href="404.html" data-sound>彩蛋 404</a>
        </div>
        <p>⭐ ${SITE.name} · ${SITE.slogan}</p>
        <p id="cb-footer-runtime" title="本站已稳定运行">🛰️ 星核已持续运行 <b style="color:var(--accent)">${days}</b> 天 · 建站于 ${SITE.birthDate}</p>
        <p>© ${year} ${SITE.author} · Powered by 纯前端技术栈（HTML5 + CSS3 + Tailwind + Vanilla JS + LocalStorage）</p>` });
      document.body.appendChild(footer);
      // 运行天数每分钟自动校准（跨天自动 +1）
      setInterval(() => {
        const d = Math.max(1, Math.ceil((Date.now() - new Date(SITE.birthDate + 'T00:00:00').getTime()) / 86400000));
        const b = footer.querySelector('#cb-footer-runtime b');
        if (b && b.textContent !== String(d)) b.textContent = d;
      }, 60000);
    },

    /* ================= 页面转场（内部链接拦截） ================= */
    initPageTransition() {
      document.addEventListener('click', e => {
        const a = e.target.closest('a[href]');
        if (!a) return;
        const href = a.getAttribute('href');
        // 仅拦截站内 .html 链接，放过锚点/外链/新窗口/带 download 的
        if (!href || !href.endsWith('.html')) return;
        if (a.target === '_blank' || e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        document.body.classList.add('cb-page-exit');
        window.CBAudio.click();
        setTimeout(() => { location.href = href; }, 300);
      });
      /** 暴露给程序化跳转使用 */
      this.goto = href => {
        document.body.classList.add('cb-page-exit');
        setTimeout(() => { location.href = href; }, 300);
      };
    },

    /** 站内跳转（供其他模块调用） */
    goto(href) {
      document.body.classList.add('cb-page-exit');
      setTimeout(() => { location.href = href; }, 300);
    }
  };

  /* ================= Toast 全局 API ================= */
  window.CBToast = {
    /**
     * 显示一条提示
     * @param {string} msg 文本（支持 emoji）
     * @param {'ok'|'err'|''} type 类型
     * @param {number} duration 展示时长 ms
     */
    show(msg, type = '', duration = 2400) {
      const wrap = document.querySelector('.cb-toast-wrap');
      if (!wrap) return;
      const icon = type === 'ok' ? '✅' : type === 'err' ? '⚠️' : '💡';
      const t = U.el('div', { class: `cb-toast ${type}`, html: `<span>${icon}</span><span>${U.esc(msg)}</span>` });
      wrap.appendChild(t);
      setTimeout(() => {
        t.classList.add('out');
        setTimeout(() => t.remove(), 320);
      }, duration);
    }
  };

  window.CBComponents = Components;
})();
