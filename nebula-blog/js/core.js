/* ============================================================================
 *  NEBULA BLOG · 全站外壳核心 core.js
 * ----------------------------------------------------------------------------
 *  职责：
 *    1. 渲染顶部导航栏、页脚、右下角悬浮工具栏
 *    2. 主题 / 壁纸 / 特效开关的全局控制与持久化
 *    3. 搜索系统（精准 / 模糊 / 简拼 + 联想下拉 + 结果弹窗）
 *    4. 全局 Toast、Modal、表单校验
 *    5. 代码高亮与一键复制、图片灯箱预览
 *    6. 全站数据统计面板渲染
 *    7. 滚动行为（导航栏状态、回到顶部、阅读进度）
 *   依赖：config.js / data.js / store.js / effects.js
 * ==========================================================================*/
window.App = window.App || {};

App.core = (function () {
  'use strict';

  const U = App.util;
  const $ = U.$, $$ = U.$$;
  const CFG = App.cfg;
  const ICON = App.icon;

  /** 当前页面标识（用于导航高亮），由各页面脚本调用 setPage() 设置 */
  let currentPage = '';

  /* ==========================================================================
   * 一、Toast 轻提示
   * ========================================================================*/
  let toastWrap = null;
  function toast(msg, type, duration) {
    if (!toastWrap) {
      toastWrap = document.createElement('div');
      toastWrap.className = 'toast-wrap';
      document.body.appendChild(toastWrap);
    }
    const iconName = type === 'error' ? 'close' : type === 'warn' ? 'bell' : type === 'success' ? 'check' : 'info';
    const node = U.el('div', { class: 'toast ' + (type || 'info') }, [
      U.el('span', { class: 'toast-icon', html: ICON.get(iconName, 16) }),
      U.el('span', { text: msg }),
    ]);
    toastWrap.appendChild(node);
    App.fx.Sound.play(type === 'error' ? 'error' : type === 'success' ? 'success' : 'click');
    setTimeout(function () {
      node.classList.add('out');
      setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 340);
    }, duration || 2200);
  }

  /* ==========================================================================
   * 二、Modal 弹窗
   *   openModal({title, body, onOpen}) → 返回关闭函数
   * ========================================================================*/
  function openModal(opt) {
    const o = Object.assign({ title: '', body: '', width: null, onClose: null }, opt || {});
    const mask = U.el('div', { class: 'modal-mask' });
    const modal = U.el('div', { class: 'modal' });
    if (o.width) modal.style.width = o.width;

    const head = U.el('div', { class: 'modal-head' }, [
      U.el('h3', { text: o.title }),
      U.el('button', {
        class: 'icon-btn', type: 'button', 'aria-label': '关闭',
        html: ICON.get('close', 16),
        onclick: function () { close(); },
      }),
    ]);
    const body = U.el('div', { class: 'modal-body' });
    if (typeof o.body === 'string') body.innerHTML = o.body;
    else if (o.body) body.appendChild(o.body);

    modal.appendChild(head);
    modal.appendChild(body);
    mask.appendChild(modal);
    document.body.appendChild(mask);
    requestAnimationFrame(function () { mask.classList.add('open'); });

    function close() {
      mask.classList.remove('open');
      setTimeout(function () {
        if (mask.parentNode) mask.parentNode.removeChild(mask);
        if (o.onClose) o.onClose();
      }, 240);
    }
    mask.addEventListener('click', function (e) { if (e.target === mask) close(); });
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape' && mask.parentNode) close();
    });
    if (o.onOpen) o.onOpen(body, close);
    return close;
  }

  /* ==========================================================================
   * 三、表单校验
   *   validate.text / validate.nick / validate.search
   *   返回 { ok: boolean, msg: string }
   * ========================================================================*/
  const validate = {
    /** 昵称：2~16 位，支持中英文数字与部分符号 */
    nick: function (v) {
      const s = String(v || '').trim();
      if (!s) return { ok: false, msg: '昵称不能为空' };
      if (s.length < 2) return { ok: false, msg: '昵称至少需要 2 个字符' };
      if (s.length > CFG.biz.nicknameMax) return { ok: false, msg: '昵称不能超过 ' + CFG.biz.nicknameMax + ' 个字符' };
      if (/[<>]/.test(s)) return { ok: false, msg: '昵称包含非法字符，请移除尖括号' };
      return { ok: true, msg: '' };
    },
    /** 评论内容：长度区间 + 基础敏感词拦截 */
    comment: function (v) {
      const s = String(v || '').trim();
      if (!s) return { ok: false, msg: '评论内容不能为空' };
      if (s.length < CFG.biz.commentMin) return { ok: false, msg: '评论至少需要 ' + CFG.biz.commentMin + ' 个字符' };
      if (s.length > CFG.biz.commentMax) return { ok: false, msg: '评论不能超过 ' + CFG.biz.commentMax + ' 个字符' };
      if (/[<>]/.test(s)) return { ok: false, msg: '评论包含非法字符' };
      return { ok: true, msg: '' };
    },
    /** 留言内容 */
    message: function (v) {
      const s = String(v || '').trim();
      if (!s) return { ok: false, msg: '留言内容不能为空' };
      if (s.length < CFG.biz.msgMin) return { ok: false, msg: '留言至少需要 ' + CFG.biz.msgMin + ' 个字符' };
      if (s.length > CFG.biz.msgMax) return { ok: false, msg: '留言不能超过 ' + CFG.biz.msgMax + ' 个字符' };
      if (/[<>]/.test(s)) return { ok: false, msg: '留言包含非法字符' };
      return { ok: true, msg: '' };
    },
    /** 搜索关键词 */
    search: function (v) {
      const s = String(v || '').trim();
      if (!s) return { ok: false, msg: '请输入要搜索的关键词' };
      if (s.length > 40) return { ok: false, msg: '关键词过长，请精简后再试' };
      if (/[<>{}\\`^]/.test(s)) return { ok: false, msg: '关键词包含非法字符' };
      return { ok: true, msg: '' };
    },
  };

  /* ==========================================================================
   * 四、主题 / 壁纸 / 特效控制
   * ========================================================================*/
  /** 应用主题（含顺滑过渡） */
  function applyTheme(key, animate) {
    const html = document.documentElement;
    if (animate !== false) {
      html.classList.add('theme-transition');
      setTimeout(function () { html.classList.remove('theme-transition'); }, 700);
    }
    html.setAttribute('data-theme', key);
    App.store.setTheme(key);
    // 同步所有主题切换按钮的选中态
    $$('[data-theme-btn]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-theme-btn') === key);
    });
    const meta = CFG.themes.filter(function (t) { return t.key === key; })[0];
    if (meta) {
      const t = $('#themeName');
      if (t) t.textContent = meta.name;
    }
  }

  /** 应用壁纸 */
  function applyWallpaper(key) {
    const body = document.body;
    CFG.wallpapers.forEach(function (w) { body.classList.remove('wp-' + w.key); });
    body.classList.add('wp-' + key);
    App.store.setWallpaper(key);
    $$('[data-wp-btn]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-wp-btn') === key);
    });
  }

  /** 切换特效开关（写 body 类名 + 持久化） */
  function applyFx(fx) {
    const body = document.body;
    Object.keys(fx).forEach(function (k) {
      if (['copyText', 'saveImage'].indexOf(k) > -1) return;
      body.classList.toggle('fx-off-' + k, !fx[k]);
    });
    // 文本复制权限
    body.classList.toggle('no-select', !fx.copyText);
    // 图片保存权限：拦截右键
    if (!fx.saveImage) {
      document.addEventListener('contextmenu', function (e) {
        if (e.target.tagName === 'IMG') e.preventDefault();
      });
    }
    App.fx.refreshFlags();
  }

  /** 主题循环切换（工具栏用） */
  function cycleTheme() {
    const list = CFG.themes.map(function (t) { return t.key; });
    const idx = list.indexOf(App.store.getTheme());
    const next = list[(idx + 1) % list.length];
    applyTheme(next, true);
    toast('已切换主题：' + CFG.themes.filter(function (t) { return t.key === next; })[0].name, 'success');
    App.fx.Sound.play('click');
  }

  /* ==========================================================================
   * 五、搜索系统
   *   search.match(keyword, mode) → 结果数组
   *   mode: exact 精准 / fuzzy 模糊 / abbr 简拼
   * ========================================================================*/
  const search = (function () {
    /** 构建文章的可检索文本 */
    function haystack(a) {
      const body = App.data.buildBody(a).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
      return {
        title: a.title.toLowerCase(),
        summary: a.summary.toLowerCase(),
        body: body.toLowerCase(),
        tags: a.tags.join(' ').toLowerCase(),
        author: (App.data.authorOf(a.author).name + ' ' + App.data.authorOf(a.author).role).toLowerCase(),
        cat: App.data.catName(a.cat).toLowerCase(),
        abbr: (a.abbr || '').toLowerCase(),
      };
    }

    /** 执行检索 */
    function match(keyword, mode) {
      const q = String(keyword || '').trim().toLowerCase();
      if (!q) return [];
      const list = App.data.articles;

      if (mode === 'exact') {
        return list.filter(function (a) {
          const h = haystack(a);
          return h.title.indexOf(q) > -1 || h.summary.indexOf(q) > -1 ||
            h.body.indexOf(q) > -1 || h.tags.indexOf(q) > -1 ||
            h.author.indexOf(q) > -1 || h.cat.indexOf(q) > -1;
        });
      }
      if (mode === 'fuzzy') {
        const words = q.split(/\s+/).filter(Boolean);
        return list.filter(function (a) {
          const h = haystack(a);
          const all = h.title + ' ' + h.summary + ' ' + h.body + ' ' + h.tags + ' ' + h.author + ' ' + h.cat;
          return words.every(function (w) { return all.indexOf(w) > -1; });
        });
      }
      // 简拼：命中标题首字母串，或标签的拼音首字母
      const abbrMap = {};
      App.data.tagDict.forEach(function (t) { abbrMap[t.name] = t.abbr; });
      return list.filter(function (a) {
        if (a.abbr && a.abbr.indexOf(q) > -1) return true;
        return a.tags.some(function (t) { return abbrMap[t] && abbrMap[t].indexOf(q) > -1; });
      });
    }

    /** 高亮关键词（返回带 <mark class="kw"> 的 HTML） */
    function highlight(text, keyword) {
      const q = String(keyword || '').trim();
      if (!q) return U.escapeHtml(text);
      const safe = U.escapeHtml(text);
      const esc = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return safe.replace(new RegExp(esc, 'gi'), function (m) { return '<mark class="kw">' + m + '</mark>'; });
    }

    /** 联想建议（标题片段，最多 6 条） */
    function suggest(keyword, mode) {
      const q = String(keyword || '').trim();
      if (!q) return [];
      const res = match(q, mode || 'exact');
      return res.slice(0, 6);
    }

    return { match: match, highlight: highlight, suggest: suggest, haystack: haystack };
  })();

  /** 当前打开的搜索结果弹窗关闭函数 */
  let searchModalClose = null;

  /** 打开搜索结果弹窗 */
  function openSearchResult(keyword, mode) {
    const v = validate.search(keyword);
    if (!v.ok) { toast(v.msg, 'warn'); return; }
    const results = search.match(keyword, mode);
    const modeName = (CFG.searchModes.filter(function (m) { return m.key === mode; })[0] || {}).name || '精准';

    const box = U.el('div');
    box.innerHTML =
      '<div class="flex items-center gap-2 mb-4 text-3" style="font-size:13px">' +
      '<span>检索模式：<b style="color:var(--accent)">' + modeName + '</b></span>' +
      '<span class="chip">共 ' + results.length + ' 条结果</span></div>' +
      (results.length ? '<div class="article-list" id="srList"></div>' :
        '<div class="empty">' +
        '<div class="empty-icon">' + ICON.get('search', 30) + '</div>' +
        '<h3>没有找到相关内容</h3>' +
        '<p>换个关键词试试？支持标题、正文、标签、作者与分类检索，' +
        '简拼模式下可试试「' + U.escapeHtml(keyword) + '」的首字母组合。</p>' +
        '<button class="btn btn-primary" onclick="App.core.closeSearchModal()">关闭</button>' +
        '</div>');

    const close = openModal({
      title: '搜索：' + keyword,
      body: box,
      width: 'min(860px, 100%)',
      onOpen: function (bodyEl) {
        const listEl = bodyEl.querySelector('#srList');
        if (listEl) {
          results.forEach(function (a) {
            const card = U.el('a', { class: 'article-card card', href: 'detail.html?id=' + a.id }, [
              U.el('div', { class: 'ac-body', html:
                '<h3 class="ac-title">' + search.highlight(a.title, keyword) + '</h3>' +
                '<p class="ac-summary">' + search.highlight(a.summary, keyword) + '</p>' +
                '<div class="ac-tags">' + a.tags.map(function (t) {
                  return '<span class="chip">' + search.highlight(t, keyword) + '</span>';
                }).join('') + '</div>' +
                '<div class="ac-footer"><span class="ac-stat">' + ICON.get('clock', 14) + U.formatDate(a.date) + '</span>' +
                '<span class="ac-stat">' + ICON.get('eye', 14) + U.formatNum(a.views) + '</span>' +
                '<span class="ac-stat">' + ICON.get('heart', 14) + U.formatNum(a.likes) + '</span></div>' }),
            ]);
            listEl.appendChild(card);
          });
        }
      },
      onClose: function () { searchModalClose = null; },
    });
    searchModalClose = close;
  }

  /* ==========================================================================
   * 六、导航栏渲染
   * ========================================================================*/
  function renderNav() {
    const host = $('#navMount');
    if (!host) return;
    const theme = App.store.getTheme();

    const nav = U.el('nav', { class: 'nav' });
    // 左侧 LOGO
    const logo = U.el('a', { class: 'nav-logo', href: 'index.html' }, [
      U.el('span', { class: 'logo-mark', text: 'N' }),
      U.el('span', { class: 'logo-text', html:
        '<span class="logo-title">' + CFG.site.name + '</span><br>' +
        '<span class="logo-slogan">' + CFG.site.cnName + ' · ' + CFG.site.signature.split(' / ')[0] + '</span>' }),
    ]);

    // 中间菜单
    const menu = U.el('ul', { class: 'nav-menu', id: 'navMenu' });
    CFG.nav.forEach(function (item) {
      const li = U.el('li');
      li.appendChild(U.el('a', {
        class: 'nav-item' + (item.key === currentPage ? ' active' : ''),
        href: item.href,
        html: item.text,
      }));
      menu.appendChild(li);
    });

    // 右侧搜索 + 主题按钮 + 汉堡
    const right = U.el('div', { class: 'nav-right' });
    const box = U.el('div', { class: 'search-box' });
    box.innerHTML =
      '<span class="search-icon">' + ICON.get('search', 16) + '</span>' +
      '<input class="search-input" id="navSearch" type="search" placeholder="搜索文章 / 标签 / 作者…" autocomplete="off">' +
      '<button class="search-mode" id="searchModeBtn" type="button" title="切换检索模式">精准</button>' +
      '<div class="search-suggest" id="searchSuggest"></div>';
    right.appendChild(box);

    right.appendChild(U.el('button', {
      class: 'icon-btn', type: 'button', title: '快速切换主题（当前：' + theme + '）',
      html: ICON.get('palette', 17),
      onclick: cycleTheme,
    }));

    right.appendChild(U.el('button', {
      class: 'icon-btn nav-toggle', type: 'button', title: '展开菜单',
      html: ICON.get('grid', 18),
      onclick: function () { menu.classList.toggle('open'); },
    }));

    nav.appendChild(logo);
    nav.appendChild(menu);
    nav.appendChild(right);
    host.appendChild(nav);

    // 搜索交互
    const input = box.querySelector('#navSearch');
    const modeBtn = box.querySelector('#searchModeBtn');
    const suggestBox = box.querySelector('#searchSuggest');
    let mode = 'exact';

    /** 更新检索模式按钮文本 */
    function syncMode() {
      const m = CFG.searchModes.filter(function (x) { return x.key === mode; })[0];
      modeBtn.textContent = m.name;
      modeBtn.title = m.tip;
    }
    syncMode();

    /** 渲染联想下拉 */
    function renderSuggest() {
      const kw = input.value.trim();
      if (!kw) { suggestBox.classList.remove('open'); suggestBox.innerHTML = ''; return; }
      const items = search.suggest(kw, mode);
      if (!items.length) {
        suggestBox.innerHTML = '<div class="suggest-item"><span class="s-meta">没有匹配的联想结果</span></div>';
        suggestBox.classList.add('open');
        return;
      }
      suggestBox.innerHTML = items.map(function (a) {
        return '<div class="suggest-item" data-id="' + a.id + '">' +
          '<span style="color:var(--accent);display:flex">' + ICON.get('layers', 15) + '</span>' +
          '<span class="s-title">' + search.highlight(a.title, kw) + '</span>' +
          '<span class="s-meta">' + App.data.catName(a.cat) + '</span></div>';
      }).join('');
      suggestBox.classList.add('open');
    }

    input.addEventListener('input', U.debounce(renderSuggest, 160));
    input.addEventListener('focus', renderSuggest);

    modeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      const idx = CFG.searchModes.findIndex(function (x) { return x.key === mode; });
      mode = CFG.searchModes[(idx + 1) % CFG.searchModes.length].key;
      syncMode();
      renderSuggest();
      toast('检索模式：' + modeBtn.textContent, 'info', 1400);
    });

    suggestBox.addEventListener('click', function (e) {
      const item = e.target.closest('.suggest-item');
      if (!item || !item.getAttribute('data-id')) return;
      location.href = 'detail.html?id=' + item.getAttribute('data-id');
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        suggestBox.classList.remove('open');
        openSearchResult(input.value, mode);
      } else if (e.key === 'Escape') {
        suggestBox.classList.remove('open');
      }
    });

    document.addEventListener('click', function (e) {
      if (!box.contains(e.target)) suggestBox.classList.remove('open');
    });
  }

  /* ==========================================================================
   * 七、页脚渲染
   * ========================================================================*/
  function renderFooter() {
    const host = $('#footerMount');
    if (!host) return;
    const s = App.store.stats();
    const year = new Date().getFullYear();
    const days = U.daysBetween(CFG.site.since) + 1;

    const footer = U.el('footer', { class: 'site-footer' });
    footer.innerHTML =
      '<div class="container">' +
      '<div class="footer-grid">' +
      '<div class="footer-col">' +
      '<h4>' + CFG.site.name + ' · ' + CFG.site.cnName + '</h4>' +
      '<p>' + CFG.site.slogan + '</p>' +
      '<p>' + CFG.site.desc + '</p>' +
      '<p style="margin-top:10px"><span class="chip">' + ICON.get('calendar', 13) + ' 建站于 ' + CFG.site.since.slice(0, 10) + '</span></p>' +
      '</div>' +
      '<div class="footer-col"><h4>站内导航</h4>' +
      CFG.nav.map(function (n) { return '<a href="' + n.href + '">' + n.text + '</a>'; }).join('') +
      '</div>' +
      '<div class="footer-col"><h4>更多链接</h4>' +
      CFG.footer.links.map(function (l) { return '<a href="' + l.href + '">' + l.text + '</a>'; }).join('') +
      '</div>' +
      '<div class="footer-col"><h4>运行状态</h4>' +
      '<p>已稳定运行 <b style="color:var(--accent)">' + days + '</b> 天</p>' +
      '<p>累计访问 <b style="color:var(--accent)">' + U.formatNum(s.visits) + '</b> 次</p>' +
      '<p>收录文章 <b style="color:var(--accent)">' + s.articles + '</b> 篇</p>' +
      '<p>联系方式：' + CFG.site.email + '</p>' +
      '</div>' +
      '</div>' +
      '<div class="footer-bottom">' +
      '<div>© ' + year + ' ' + CFG.site.title.split(' · ')[0] + ' · ' + CFG.footer.icp + '</div>' +
      '<div class="footer-stats">' +
      '<span>运行 <b>' + days + '</b> 天</span>' +
      '<span>访问 <b>' + U.formatNum(s.visits) + '</b></span>' +
      '<span>文章 <b>' + s.articles + '</b></span>' +
      '<span>评论 <b>' + U.formatNum(s.comments) + '</b></span>' +
      '<span>点赞 <b>' + U.formatNum(s.likes) + '</b></span>' +
      '</div>' +
      '</div></div>';

    host.appendChild(footer);
  }

  /* ==========================================================================
   * 八、右下角悬浮工具栏
   *   六大功能：回到顶部 / 主题切换 / 字体调节 / 页面刷新 / 一键置顶 / 留言入口
   * ========================================================================*/
  function renderToolbar() {
    const host = $('#toolbarMount');
    if (!host) return;
    const bar = U.el('div', { class: 'toolbar' });

    const buttons = [
      { key: 'top', icon: 'up', tip: '回到顶部', action: function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        toast('已回到页面顶部', 'info', 1200);
      } },
      { key: 'theme', icon: 'palette', tip: '切换主题', action: cycleTheme },
      { key: 'font', icon: 'font', tip: '字体调节', action: openFontPanel },
      { key: 'refresh', icon: 'refresh', tip: '刷新页面', action: function () {
        toast('正在重新加载数据…', 'info', 1100);
        setTimeout(function () { location.reload(); }, 480);
      } },
      { key: 'pin', icon: 'pin', tip: '一键置顶文章', action: function () {
        const pinned = App.data.articles.filter(function (a) { return a.pinned; });
        if (!pinned.length) { toast('暂无置顶文章', 'warn'); return; }
        openModal({
          title: '置顶精选',
          body: '<div class="article-list">' + pinned.map(function (a) {
            return '<a class="article-card card" href="detail.html?id=' + a.id + '">' +
              '<div class="ac-body"><h3 class="ac-title">' + a.title + '</h3>' +
              '<div class="ac-footer"><span class="ac-stat">' + ICON.get('clock', 14) + U.formatDate(a.date) + '</span>' +
              '<span class="ac-stat">' + ICON.get('heart', 14) + U.formatNum(a.likes) + '</span></div></div></a>';
          }).join('') + '</div>',
        });
      } },
      { key: 'msg', icon: 'chat', tip: '留言快捷入口', action: function () {
        location.href = 'message.html';
      } },
    ];

    buttons.forEach(function (b) {
      const btn = U.el('button', {
        class: 'tool-btn' + (b.key === 'top' ? ' top' : ''),
        type: 'button',
        'data-tip': b.tip,
        html: ICON.get(b.icon, 18),
        onclick: b.action,
      });
      bar.appendChild(btn);
    });

    host.appendChild(bar);

    // 滚动时显示「回到顶部」
    const topBtn = bar.querySelector('.tool-btn.top');
    window.addEventListener('scroll', U.throttle(function () {
      if (window.pageYOffset > 320) topBtn.classList.add('show');
      else topBtn.classList.remove('show');
    }, 120), { passive: true });
  }

  /* ==========================================================================
   * 九、字体调节面板（全局缩放 + 阅读设置）
   * ========================================================================*/
  function openFontPanel() {
    const cur = App.store.getReadSetting();
    const box = U.el('div', { class: 'fx-panel' });
    box.innerHTML =
      '<div class="rs-row"><span class="rs-label">正文字号</span><span class="rs-val" id="fSize">' + cur.fontSize + 'px</span></div>' +
      '<input class="range" type="range" id="rSize" min="13" max="24" step="1" value="' + cur.fontSize + '">' +
      '<div class="rs-row" style="margin-top:14px"><span class="rs-label">行间距</span><span class="rs-val" id="fLine">' + cur.lineHeight.toFixed(1) + '</span></div>' +
      '<input class="range" type="range" id="rLine" min="1.4" max="2.6" step="0.1" value="' + cur.lineHeight + '">' +
      '<div class="rs-row" style="margin-top:14px"><span class="rs-label">字间距</span><span class="rs-val" id="fLetter">' + cur.letterSpace.toFixed(2) + 'em</span></div>' +
      '<input class="range" type="range" id="rLetter" min="0" max="0.16" step="0.01" value="' + cur.letterSpace + '">' +
      '<div class="rs-row" style="margin-top:14px"><span class="rs-label">页面亮度</span><span class="rs-val" id="fBright">' + Math.round(cur.brightness * 100) + '%</span></div>' +
      '<input class="range" type="range" id="rBright" min="0.6" max="1.3" step="0.05" value="' + cur.brightness + '">' +
      '<div class="rs-row" style="margin-top:18px"><span class="rs-label">音效音量</span><span class="rs-val" id="fVol">' + Math.round(App.fx.Sound.getVolume() * 100) + '%</span></div>' +
      '<input class="range" type="range" id="rVol" min="0" max="1" step="0.05" value="' + App.fx.Sound.getVolume() + '">' +
      '<div class="flex gap-2 mt-4"><button class="btn btn-sm" id="fReset" type="button">恢复默认</button>' +
      '<button class="btn btn-sm btn-primary" id="fOk" type="button">完成</button></div>';

    openModal({
      title: '字体与阅读调节',
      body: box,
      width: 'min(460px, 100%)',
      onOpen: function (bodyEl) {
        const rs = bodyEl.querySelector('#rSize'), rl = bodyEl.querySelector('#rLine');
        const re = bodyEl.querySelector('#rLetter'), rb = bodyEl.querySelector('#rBright');
        const rv = bodyEl.querySelector('#rVol');

        /** 把设置写入 CSS 变量并持久化 */
        function sync() {
          const root = document.documentElement;
          const s = {
            fontSize: +rs.value,
            lineHeight: +rl.value,
            letterSpace: +re.value,
            brightness: +rb.value,
          };
          root.style.setProperty('--reader-font-size', s.fontSize + 'px');
          root.style.setProperty('--reader-line-height', s.lineHeight);
          root.style.setProperty('--reader-letter-spacing', s.letterSpace + 'em');
          root.style.setProperty('--reader-brightness', s.brightness);
          App.store.setReadSetting(s);
          bodyEl.querySelector('#fSize').textContent = s.fontSize + 'px';
          bodyEl.querySelector('#fLine').textContent = s.lineHeight.toFixed(1);
          bodyEl.querySelector('#fLetter').textContent = s.letterSpace.toFixed(2) + 'em';
          bodyEl.querySelector('#fBright').textContent = Math.round(s.brightness * 100) + '%';
        }
        rs.addEventListener('input', sync);
        rl.addEventListener('input', sync);
        re.addEventListener('input', sync);
        rb.addEventListener('input', sync);
        rv.addEventListener('input', function () {
          const v = +rv.value;
          App.fx.Sound.setVolume(v);
          bodyEl.querySelector('#fVol').textContent = Math.round(v * 100) + '%';
        });
        bodyEl.querySelector('#fReset').addEventListener('click', function () {
          rs.value = 16; rl.value = 1.9; re.value = 0.02; rb.value = 1;
          sync();
          toast('已恢复默认阅读参数', 'success');
        });
      },
    });
  }

  /* ==========================================================================
   * 十、特效控制台（壁纸 / 特效开关 / 数据清理）
   * ========================================================================*/
  function openFxPanel() {
    const fx = App.store.getFx();
    const box = U.el('div', { class: 'fx-panel' });
    const switchItems = [
      { key: 'particle', name: '背景粒子点阵', desc: '悬浮的动态粒子网络' },
      { key: 'nebula', name: '动态旋转星云', desc: '缓慢旋转的星云光团' },
      { key: 'band', name: '全屏流动光带', desc: '贯穿屏幕的光带与流光线条' },
      { key: 'glow', name: '鼠标跟随光晕', desc: '跟随指针的光晕与光点' },
      { key: 'firework', name: '点击绽放烟花', desc: '点击空白处绽开烟花' },
      { key: 'reveal', name: '滚动渐入显现', desc: '区块随滚动依次浮现' },
      { key: 'ripple', name: '点击波纹反馈', desc: '按钮点击扩散光圈' },
      { key: 'sound', name: '交互音效', desc: '点击 / 点赞 / 留言音效' },
      { key: 'transition', name: '页面转场动画', desc: '跳转时的转场遮罩' },
      { key: 'copyText', name: '允许复制文本', desc: '关闭后禁止选中页面文字' },
      { key: 'saveImage', name: '允许保存图片', desc: '关闭后拦截图片右键另存为' },
    ];

    box.innerHTML =
      '<div class="panel-title"><span class="pt-line"></span>背景壁纸<span class="pt-extra">点击切换</span></div>' +
      '<div class="wallpaper-grid">' + CFG.wallpapers.map(function (w) {
        return '<div class="wp-item" data-wp-btn="' + w.key + '" style="background:' + w.css + '">' +
          '<span>' + w.name + '</span></div>';
      }).join('') + '</div>' +
      '<div class="panel-title" style="margin-top:22px"><span class="pt-line"></span>特效开关</div>' +
      switchItems.map(function (s) {
        return '<div class="fx-item"><div><span class="fx-name">' + s.name +
          '</span><span class="fx-desc">' + s.desc + '</span></div>' +
          '<label class="switch"><input type="checkbox" data-fx="' + s.key + '"' + (fx[s.key] ? ' checked' : '') +
          '><span class="switch-track"></span></label></div>';
      }).join('') +
      '<div class="flex gap-2 mt-4"><button class="btn btn-sm" id="fxClear" type="button">清空本地数据</button>' +
      '<button class="btn btn-sm btn-primary" id="fxDone" type="button">完成</button></div>';

    openModal({
      title: '特效控制台',
      body: box,
      width: 'min(520px, 100%)',
      onOpen: function (bodyEl) {
        // 壁纸切换
        bodyEl.querySelectorAll('[data-wp-btn]').forEach(function (item) {
          item.addEventListener('click', function () {
            const key = item.getAttribute('data-wp-btn');
            applyWallpaper(key);
            bodyEl.querySelectorAll('[data-wp-btn]').forEach(function (x) { x.classList.remove('active'); });
            item.classList.add('active');
            toast('已切换壁纸', 'success');
          });
        });
        bodyEl.querySelector('[data-wp-btn="' + App.store.getWallpaper() + '"]').classList.add('active');

        // 特效开关
        bodyEl.querySelectorAll('[data-fx]').forEach(function (input) {
          input.addEventListener('change', function () {
            const cur = App.store.getFx();
            cur[input.getAttribute('data-fx')] = input.checked;
            App.store.setFx(cur);
            applyFx(cur);
            if (input.getAttribute('data-fx') === 'sound' && input.checked) App.fx.Sound.play('success');
          });
        });

        // 清空数据
        bodyEl.querySelector('#fxClear').addEventListener('click', function () {
          if (!confirm('确定要清空全部本地数据吗？\n（点赞、收藏、评论、留言、主题偏好等都会被重置）')) return;
          App.store.clearAll();
          toast('本地数据已清空，即将刷新…', 'success');
          setTimeout(function () { location.reload(); }, 900);
        });
      },
    });
  }

  /* ==========================================================================
   * 十一、代码高亮 + 一键复制
   * ========================================================================*/
  const highlight = (function () {
    /** 按顺序匹配 注释 / 字符串 / 数字 / 关键字 / 函数名 / 标签 / 属性 */
    const KEYWORDS = /\b(function|const|let|var|return|if|else|for|while|switch|case|break|continue|new|class|extends|super|this|async|await|import|export|from|default|try|catch|finally|throw|typeof|instanceof|interface|type|enum|implements|public|private|protected|static|readonly|def|elif|lambda|pass|None|True|False|self|in|not|and|or|is|echo|set|npx|then|do|fi|esac|done|null|undefined|true|false)\b/g;

    /** HTML 转义 */
    function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

    /** 对一段纯文本代码做高亮，返回安全 HTML */
    function code(code) {
      let out = '';
      const re = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|#[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)(\s*\()?|<([A-Za-z/][\w:-]*)|([A-Za-z-]+)(=)/g;
      let last = 0, m;
      while ((m = re.exec(code)) !== null) {
        out += esc(code.slice(last, m.index));
        if (m[1]) out += '<span class="tk-com">' + esc(m[1]) + '</span>';
        else if (m[2]) out += '<span class="tk-str">' + esc(m[2]) + '</span>';
        else if (m[3]) out += '<span class="tk-num">' + esc(m[3]) + '</span>';
        else if (m[5] !== undefined) {
          out += '<span class="tk-fn">' + esc(m[4]) + '</span>' + (m[5] ? esc(m[5]) : '');
        } else if (m[6]) out += '<span class="tk-tag">' + esc(m[6]) + '</span>';
        else if (m[7]) out += '<span class="tk-attr">' + esc(m[7]) + '</span>' + esc(m[8]);
        else {
          const word = m[4] || '';
          out += KEYWORDS.test(word)
            ? '<span class="tk-key">' + esc(word) + '</span>'
            : esc(word);
          KEYWORDS.lastIndex = 0;
        }
        last = re.lastIndex;
      }
      out += esc(code.slice(last));
      return out;
    }
    return { code: code };
  })();

  /** 为页面内的代码块应用高亮并绑定复制按钮 */
  function enhanceCodeBlocks(root) {
    $$('.code-block', root || document).forEach(function (block) {
      const codeEl = block.querySelector('code');
      if (codeEl && !codeEl.dataset.hl) {
        codeEl.innerHTML = highlight.code(codeEl.textContent);
        codeEl.dataset.hl = '1';
      }
      const btn = block.querySelector('.code-copy');
      if (btn && !btn.dataset.bound) {
        btn.dataset.bound = '1';
        btn.addEventListener('click', function () {
          const text = block.querySelector('code').textContent;
          U.copyText(text).then(function (ok) {
            if (ok) {
              toast('代码已复制到剪贴板', 'success');
              btn.textContent = '已复制';
              setTimeout(function () { btn.textContent = '复制'; }, 1600);
            } else {
              toast('复制失败，请手动选择代码', 'error');
            }
          });
        });
      }
    });
  }

  /* ==========================================================================
   * 十二、图片灯箱预览（支持拖拽缩放）
   * ========================================================================*/
  const lightbox = (function () {
    let box = null, img = null, scale = 1, tx = 0, ty = 0, dragging = false, sx = 0, sy = 0;

    function ensure() {
      if (box) return;
      box = U.el('div', { class: 'lightbox' });
      img = U.el('img', { class: 'lb-img', alt: '图片预览' });
      box.appendChild(img);
      box.appendChild(U.el('button', { class: 'lb-close', type: 'button', html: ICON.get('close', 18), onclick: close }));
      box.appendChild(U.el('button', { class: 'lb-zoom', type: 'button', html: ICON.get('search', 18), onclick: function () { zoomBy(0.2); } }));
      box.appendChild(U.el('div', { class: 'lb-hint', text: '拖拽移动 · 滚轮缩放 · 按 ESC 或点击空白关闭' }));
      document.body.appendChild(box);

      box.addEventListener('click', function (e) { if (e.target === box) close(); });
      box.addEventListener('wheel', function (e) {
        e.preventDefault();
        zoomBy(e.deltaY > 0 ? -0.14 : 0.14);
      }, { passive: false });

      // 拖拽
      box.addEventListener('pointerdown', function (e) {
        if (e.target !== img) return;
        dragging = true; sx = e.clientX - tx; sy = e.clientY - ty;
        img.setPointerCapture && img.setPointerCapture(e.pointerId);
      });
      box.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        tx = e.clientX - sx; ty = e.clientY - sy;
        apply();
      });
      box.addEventListener('pointerup', function () { dragging = false; });
      box.addEventListener('pointercancel', function () { dragging = false; });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && box.classList.contains('open')) close();
      });
    }

    function apply() {
      img.style.setProperty('--lb-scale', scale);
      img.style.setProperty('--lb-x', tx + 'px');
      img.style.setProperty('--lb-y', ty + 'px');
    }
    function zoomBy(d) {
      scale = U.clamp(scale + d, 0.4, 4);
      apply();
    }
    function open(src, alt) {
      ensure();
      img.src = src;
      img.alt = alt || '预览图片';
      scale = 1; tx = 0; ty = 0; apply();
      box.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    function close() {
      if (!box) return;
      box.classList.remove('open');
      document.body.style.overflow = '';
    }
    return { open: open, close: close };
  })();

  /** 为正文图片绑定灯箱点击 */
  function bindLightbox(root) {
    $$('.media img, .prose img', root || document).forEach(function (im) {
      if (im.dataset.lbBound) return;
      im.dataset.lbBound = '1';
      im.style.cursor = 'zoom-in';
      im.addEventListener('click', function () {
        lightbox.open(im.getAttribute('src') || im.getAttribute('data-src'), im.alt);
      });
    });
  }

  /* ==========================================================================
   * 十三、统计面板渲染
   * ========================================================================*/
  function renderStats(container) {
    const host = typeof container === 'string' ? $(container) : container;
    if (!host) return;
    const s = App.store.stats();
    const items = [
      { icon: 'calendar', num: s.days, label: '运行天数', sub: '自 ' + CFG.site.since.slice(0, 10) },
      { icon: 'users', num: s.visits, label: '累计访问', sub: '人次' },
      { icon: 'fire', num: s.todayVisitors, label: '今日访客', sub: '实时统计' },
      { icon: 'layers', num: s.articles, label: '文章总数', sub: '持续更新中' },
      { icon: 'chat', num: s.comments, label: '累计评论', sub: '条' },
      { icon: 'heart', num: s.likes, label: '总点赞数', sub: '次' },
      { icon: 'bookmark', num: s.collects, label: '收藏总数', sub: '篇' },
    ];
    host.className = 'stat-grid';
    host.innerHTML = items.map(function (it) {
      return '<div class="stat-card"><div class="sc-icon">' + ICON.get(it.icon, 17) + '</div>' +
        '<div class="stat-num">' + U.formatNum(it.num) + '</div>' +
        '<div class="stat-label">' + it.label + '</div>' +
        '<div class="stat-sub">' + it.sub + '</div></div>';
    }).join('');
  }

  /* ==========================================================================
   * 十四、共享文章卡片渲染器
   *   articleCard(article, opts) → HTML 字符串
   *   opts: { highlight: 关键词高亮, showCover: 是否显示封面 }
   * ========================================================================*/
  function articleCard(a, opts) {
    const o = Object.assign({ highlight: '', showCover: true }, opts || {});
    const author = App.data.authorOf(a.author);
    const liked = App.store.getLiked().indexOf(a.id) > -1;
    const collected = App.store.getCollected().indexOf(a.id) > -1;
    const h = (t) => o.highlight ? search.highlight(t, o.highlight) : U.escapeHtml(t);
    const catName = App.data.catName(a.cat);

    // 封面：使用作者首字母 + 分类色，生成渐变背景
    const hue = author.hue;
    const cover = o.showCover ?
      '<div class="ac-cover" style="background:linear-gradient(135deg, hsl(' + hue + ' 70% 22% / .9), hsl(' +
      ((hue + 60) % 360) + ' 65% 14% / .95))">' +
      '<span class="ac-initial" style="color:hsl(' + hue + ' 90% 72%)">' + U.escapeHtml(author.initial) + '</span>' +
      '<span class="ac-code">#' + a.id.toUpperCase() + ' · ' + catName + '</span>' +
      '</div>' : '';

    return '<a class="article-card card' + (a.pinned ? ' holo-card' : '') + '" href="detail.html?id=' + a.id + '" ' +
      'data-id="' + a.id + '">' +
      cover +
      '<div class="ac-body">' +
      '<div class="ac-head">' +
      (a.pinned ? '<span class="pin-badge" title="置顶精选">' + ICON.get('pin', 13) + '置顶</span>' : '') +
      '<h3 class="ac-title">' + h(a.title) + '</h3>' +
      '</div>' +
      '<p class="ac-summary">' + h(a.summary) + '</p>' +
      '<div class="ac-tags">' +
      '<span class="chip">' + ICON.get('layers', 12) + catName + '</span>' +
      a.tags.map(function (t) { return '<span class="chip">' + h(t) + '</span>'; }).join('') +
      '</div>' +
      '<div class="ac-footer">' +
      '<span class="ac-author"><span class="ac-avatar" style="background:linear-gradient(135deg,hsl(' + hue + ' 80% 55%),hsl(' +
      ((hue + 50) % 360) + ' 75% 45%))">' + U.escapeHtml(author.initial) + '</span>' + U.escapeHtml(author.name) + '</span>' +
      '<span class="ac-stat">' + ICON.get('clock', 14) + U.formatDate(a.date) + '</span>' +
      '<span class="ac-stat" title="最后编辑">' + ICON.get('refresh', 14) + U.formatDate(a.updated) + '</span>' +
      '<span class="ac-stat">' + ICON.get('eye', 14) + U.formatNum(a.views) + '</span>' +
      '<span class="ac-stat like-stat' + (liked ? ' liked' : '') + '">' + ICON.get('heart', 14) + U.formatNum(a.likes + (liked ? 1 : 0)) + '</span>' +
      '<span class="ac-stat">' + ICON.get('comment', 14) + U.formatNum(a.comments) + '</span>' +
      '<span class="ac-stat' + (collected ? ' liked' : '') + '">' + ICON.get('bookmark', 14) + U.formatNum(a.collects + (collected ? 1 : 0)) + '</span>' +
      '</div></div></a>';
  }

  /** 渲染文章列表到容器 */
  function renderArticleList(container, list, opts) {
    const host = typeof container === 'string' ? $(container) : container;
    if (!host) return;
    if (!list.length) {
      host.innerHTML = '<div class="empty">' +
        '<div class="empty-icon">' + ICON.get('search', 30) + '</div>' +
        '<h3>暂无符合条件的文章</h3>' +
        '<p>当前筛选条件下没有匹配内容，试试清空标签或切换排序规则。</p>' +
        '<button class="btn btn-primary" data-action="reset-filter">清空筛选条件</button>' +
        '</div>';
      return;
    }
    host.innerHTML = list.map(function (a) { return articleCard(a, opts); }).join('');
  }

  /* ==========================================================================
   * 十五、滚动行为：导航栏状态 + 阅读进度
   * ========================================================================*/
  function initScroll() {
    const nav = $('.nav');
    window.addEventListener('scroll', U.throttle(function () {
      if (nav) nav.classList.toggle('scrolled', window.pageYOffset > 40);
    }, 100), { passive: true });
  }

  /* ==========================================================================
   * 十五、页面级初始化（所有页面共用）
   * ========================================================================*/
  function initPage(pageKey) {
    currentPage = pageKey || '';

    // 1. 恢复用户偏好
    applyTheme(App.store.getTheme(), false);
    applyWallpaper(App.store.getWallpaper());
    applyFx(App.store.getFx());

    // 2. 恢复阅读设置
    const rs = App.store.getReadSetting();
    const root = document.documentElement;
    root.style.setProperty('--reader-font-size', rs.fontSize + 'px');
    root.style.setProperty('--reader-line-height', rs.lineHeight);
    root.style.setProperty('--reader-letter-spacing', rs.letterSpace + 'em');
    root.style.setProperty('--reader-brightness', rs.brightness);

    // 3. 渲染外壳
    renderNav();
    renderFooter();
    renderToolbar();

    // 4. 记录访问 & 隐藏加载动画
    App.store.trackVisit();
    hideLoader();

    // 5. 启动特效
    App.fx.init();

    // 6. 滚动行为
    initScroll();

    // 7. 增强代码块与灯箱
    enhanceCodeBlocks();
    bindLightbox();

    // 8. 全局快捷键：/ 聚焦搜索
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) {
        const s = $('#navSearch');
        if (s) { e.preventDefault(); s.focus(); }
      }
    });
  }

  /* ==========================================================================
   * 十六、加载动画控制（区分首次加载 / 页面切换）
   * ========================================================================*/
  /** 设置顶部进度条进度 */
  function progress(pct) {
    const bar = $('#topProgress');
    const inner = bar && bar.querySelector('i');
    if (!inner) return;
    bar.classList.add('show');
    inner.style.width = U.clamp(pct, 0, 100) + '%';
    if (pct >= 100) setTimeout(function () { bar.classList.remove('show'); }, 400);
  }

  /** 隐藏全屏加载动画 */
  function hideLoader() {
    const loader = $('#pageLoader');
    if (loader) {
      loader.classList.add('hidden');
      setTimeout(function () { if (loader.parentNode) loader.parentNode.removeChild(loader); }, 600);
    }
  }

  /** 显示数据加载中的骨架/提示（页面切换时使用） */
  function showLoading(text) {
    let el = $('#dataLoader');
    if (!el) {
      el = U.el('div', { id: 'dataLoader', class: 'page-loader' }, [
        U.el('div', { class: 'loader-core', html:
          '<div class="loader-ring"><i></i><i></i><i></i><i></i><span class="lr-core"></span></div>' +
          '<div class="loader-text">' + (text || 'LOADING DATA') + '</div>' }),
      ]);
      document.body.appendChild(el);
    } else {
      const t = el.querySelector('.loader-text');
      if (t) t.textContent = text || 'LOADING DATA';
      el.classList.remove('hidden');
    }
    return el;
  }

  /** 隐藏数据加载提示 */
  function hideDataLoading() {
    const el = $('#dataLoader');
    if (el) el.classList.add('hidden');
  }

  /* ==========================================================================
   * 十七、对外接口
   * ========================================================================*/
  App.core = {
    toast: toast,
    openModal: openModal,
    validate: validate,
    search: search,
    openSearchResult: openSearchResult,
    closeSearchModal: function () { if (searchModalClose) searchModalClose(); },
    applyTheme: applyTheme,
    applyWallpaper: applyWallpaper,
    applyFx: applyFx,
    cycleTheme: cycleTheme,
    openFontPanel: openFontPanel,
    openFxPanel: openFxPanel,
    renderStats: renderStats,
    articleCard: articleCard,
    renderArticleList: renderArticleList,
    enhanceCodeBlocks: enhanceCodeBlocks,
    bindLightbox: bindLightbox,
    lightbox: lightbox,
    highlight: highlight,
    progress: progress,
    hideLoader: hideLoader,
    showLoading: showLoading,
    hideDataLoading: hideDataLoading,
    initPage: initPage,
    setPage: function (k) { currentPage = k; },
    getPage: function () { return currentPage; },
  };

  return App.core;
})();
