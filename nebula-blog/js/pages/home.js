/* ============================================================================
 *  NEBULA BLOG · 首页逻辑 home.js
 * ----------------------------------------------------------------------------
 *  职责：
 *    1. 渲染头部 Banner（打字机、数据徽章、装饰动效）
 *    2. 渲染全站数据统计面板
 *    3. 左侧标签云（多标签叠加筛选 + 一键清空）
 *    4. 中间文章榜单（点赞 / 阅读 / 时间 三种排序）+ 分页控件
 *    5. 右侧个人信息卡、在线访客、近期热门、公告跑马灯
 *  依赖：config.js / data.js / store.js / effects.js / core.js
 * ==========================================================================*/
(function () {
  'use strict';

  const U = App.util;
  const $ = U.$, $$ = U.$$;

  /** 首页筛选与分页状态 */
  const state = {
    sort: 'hot',      // hot 点赞 / views 阅读 / date 时间
    tags: [],         // 已选标签（多标签叠加）
    page: 1,
    pageSize: App.cfg.biz.pageSize,
  };

  /** 模拟在线访客昵称池 */
  const ONLINE_NICKS = ['N0VA', '深空旅人', 'Cyan', '拾荒者', '星尘', '轨道猫', '数据幽灵', 'K-7', 'Echo', '彩霞'];

  /* ==========================================================================
   * 一、Banner 区域
   * ========================================================================*/
  function renderHero() {
    const s = App.store.stats();
    // 更新 Hero 数据徽章
    const meta = $('#heroMeta');
    if (meta) {
      meta.innerHTML =
        '<div class="hero-meta-item"><span class="hm-num">' + s.articles + '</span><span class="hm-label">ARTICLES</span></div>' +
        '<div class="hero-meta-item"><span class="hm-num">' + U.formatNum(s.visits) + '</span><span class="hm-label">VISITS</span></div>' +
        '<div class="hero-meta-item"><span class="hm-num">' + U.formatNum(s.likes) + '</span><span class="hm-label">LIKES</span></div>' +
        '<div class="hero-meta-item"><span class="hm-num">' + s.days + '</span><span class="hm-label">DAYS</span></div>';
    }

    // 打字机效果：站点简介
    const typeEl = $('#typeTarget');
    if (typeEl) {
      App.fx.typewrite(typeEl, App.cfg.site.desc, {
        speed: 42,
        done: function () { typeEl.classList.add('done'); },
      });
    }
  }

  /* ==========================================================================
   * 二、数据统计面板
   * ========================================================================*/
  function renderStatsPanel() {
    App.core.renderStats('#statGrid');
  }

  /* ==========================================================================
   * 三、左侧标签云（多标签叠加筛选）
   * ========================================================================*/
  function renderTagCloud() {
    const host = $('#tagCloud');
    if (!host) return;
    const stats = App.data.tagStats();
    const max = stats[0] ? stats[0].count : 1;

    host.innerHTML = stats.map(function (t) {
      // 热度层级：字体大小与饱和度随文章数量变化
      const level = t.count / max;                 // 0~1
      const size = (11.5 + level * 7).toFixed(1);   // 11.5px ~ 18.5px
      const sat = Math.round(45 + level * 45);      // 45% ~ 90%
      const active = state.tags.indexOf(t.name) > -1;
      return '<span class="chip' + (active ? ' active' : '') + '" data-tag="' + U.escapeHtml(t.name) + '" ' +
        'style="font-size:' + size + 'px;color:hsl(' + t.hue + ' ' + sat + '% 62%);' +
        (active ? '' : 'border-color:hsl(' + t.hue + ' ' + sat + '% 55% / .3)') + '">' +
        U.escapeHtml(t.name) + '<span class="chip-num">' + t.count + '</span></span>';
    }).join('');

    // 点击标签：多选叠加
    host.addEventListener('click', function (e) {
      const chip = e.target.closest('[data-tag]');
      if (!chip) return;
      const tag = chip.getAttribute('data-tag');
      const i = state.tags.indexOf(tag);
      if (i > -1) state.tags.splice(i, 1);
      else state.tags.push(tag);
      state.page = 1;
      renderTagCloud();
      renderList();
      U.vibrate(10);
    });
  }

  /* ==========================================================================
   * 四、文章榜单排序 + 分页
   * ========================================================================*/
  /** 按当前排序与标签筛选，得到文章列表 */
  function currentList() {
    let list = App.data.articles.slice();
    if (state.tags.length) {
      // 多标签叠加筛选：文章需同时包含全部选中标签
      list = list.filter(function (a) {
        return state.tags.every(function (t) { return a.tags.indexOf(t) > -1; });
      });
    }
    if (state.sort === 'hot') list.sort(function (x, y) { return y.likes - x.likes; });
    else if (state.sort === 'views') list.sort(function (x, y) { return y.views - x.views; });
    else list.sort(function (x, y) { return new Date(y.date) - new Date(x.date); });
    // 置顶文章始终排在最前
    list.sort(function (x, y) { return (y.pinned ? 1 : 0) - (x.pinned ? 1 : 0); });
    return list;
  }

  /** 渲染文章列表与分页 */
  function renderList() {
    const list = currentList();
    const host = $('#articleList');
    if (!host) return;

    const total = list.length;
    const pages = Math.max(1, Math.ceil(total / state.pageSize));
    if (state.page > pages) state.page = pages;
    const start = (state.page - 1) * state.pageSize;
    const slice = list.slice(start, start + state.pageSize);

    // 标题行统计
    const counter = $('#listCounter');
    if (counter) {
      counter.textContent = state.tags.length
        ? '筛选「' + state.tags.join(' + ') + '」· 共 ' + total + ' 篇 · 第 ' + state.page + '/' + pages + ' 页'
        : '共 ' + total + ' 篇 · 第 ' + state.page + '/' + pages + ' 页';
    }

    App.core.renderArticleList(host, slice);

    // 空状态下的「清空筛选」按钮
    const resetBtn = host.querySelector('[data-action="reset-filter"]');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        state.tags = [];
        state.page = 1;
        renderTagCloud();
        renderList();
      });
    }

    renderPagination(pages);
  }

  /** 渲染分页控件 */
  function renderPagination(pages) {
    const host = $('#pagination');
    if (!host) return;
    if (pages <= 1) { host.innerHTML = ''; return; }

    let html = '<button class="page-btn' + (state.page === 1 ? ' disabled' : '') + '" data-page="1" title="首页">«</button>';
    html += '<button class="page-btn' + (state.page === 1 ? ' disabled' : '') + '" data-page="' + (state.page - 1) + '" title="上一页">‹</button>';

    // 页码窗口：当前页前后各 2 页
    const from = Math.max(1, state.page - 2);
    const to = Math.min(pages, from + 4);
    for (let i = from; i <= to; i++) {
      html += '<button class="page-btn' + (i === state.page ? ' active' : '') + '" data-page="' + i + '">' + i + '</button>';
    }
    html += '<button class="page-btn' + (state.page === pages ? ' disabled' : '') + '" data-page="' + (state.page + 1) + '" title="下一页">›</button>';
    html += '<button class="page-btn' + (state.page === pages ? ' disabled' : '') + '" data-page="' + pages + '" title="尾页">»</button>';
    html += '<div class="page-jump">跳至 <input class="input" type="number" id="pageJump" min="1" max="' + pages +
      '" value="' + state.page + '"> 页</div>';

    host.innerHTML = html;
  }

  /* ==========================================================================
   * 五、右侧栏：个人信息 / 在线访客 / 近期热门 / 公告
   * ========================================================================*/
  function renderSidebar() {
    // 5.1 个人信息卡
    const profile = $('#profileCard');
    if (profile) {
      const skills = ['HTML5', 'CSS3', 'Tailwind', 'JavaScript', 'Canvas', 'WebGL', 'Node.js', 'PWA', 'Python', 'Go'];
      profile.innerHTML =
        '<div class="avatar-ring"><span class="avatar-img">' + U.escapeHtml(App.cfg.site.signature.split(' / ')[1] || '彩') + '</span></div>' +
        '<div class="profile-name">' + U.escapeHtml(App.cfg.site.signature.split(' / ')[1] || '彩霞') + '</div>' +
        '<div class="profile-role">' + U.escapeHtml(App.cfg.site.signature.split(' / ')[0]) + '</div>' +
        '<p class="profile-desc">' + U.escapeHtml(App.cfg.site.slogan) + '</p>' +
        '<div class="skill-tags">' + skills.map(function (s) {
          return '<span class="skill-tag">' + s + '</span>';
        }).join('') + '</div>' +
        '<div class="social-row">' +
        '<a class="social-btn" href="mailto:' + App.cfg.site.email + '" title="邮箱">' + App.icon.get('mail', 16) + '</a>' +
        '<a class="social-btn" href="tags.html" title="标签">' + App.icon.get('tag', 16) + '</a>' +
        '<a class="social-btn" href="archive.html" title="归档">' + App.icon.get('archive', 16) + '</a>' +
        '<a class="social-btn" href="message.html" title="留言">' + App.icon.get('chat', 16) + '</a>' +
        '</div>';
    }

    // 5.2 在线访客面板（模拟 + 真实当日访客数）
    const visitors = $('#visitorPanel');
    if (visitors) {
      const today = App.store.getVisits().today;
      const n = Math.min(6, Math.max(3, Math.floor(today % 7) + 3));
      const rows = [];
      for (let i = 0; i < n; i++) {
        const nick = ONLINE_NICKS[(i + today) % ONLINE_NICKS.length];
        const mins = (i * 3 + 1);
        rows.push('<div class="visitor-item"><span class="vi-dot"></span>' +
          '<span>' + U.escapeHtml(nick) + '</span>' +
          '<span class="vi-time">' + (mins <= 1 ? '刚刚' : mins + ' 分钟前') + '</span></div>');
      }
      visitors.innerHTML =
        '<div class="visitor-bar"><span class="visitor-num">' + (today + n) + '</span>' +
        '<span style="font-size:12px;color:var(--text-3)">人在线</span></div>' +
        '<div class="visitor-list">' + rows.join('') + '</div>';
    }

    // 5.3 近期热门浏览（本地浏览历史 + 全站高阅读文章兜底）
    const hot = $('#hotList');
    if (hot) {
      const history = App.store.getHistory();
      let items = history.slice(0, 6).map(function (h) {
        const a = App.data.getArticle(h.id);
        return { id: h.id, title: a ? a.title : h.title, views: a ? a.views : 0 };
      });
      if (items.length < 4) {
        // 历史不足时用全站阅读量最高的文章补齐
        App.data.articles.slice().sort(function (x, y) { return y.views - x.views; })
          .forEach(function (a) {
            if (items.length >= 5) return;
            if (items.some(function (i) { return i.id === a.id; })) return;
            items.push({ id: a.id, title: a.title, views: a.views });
          });
      }
      hot.innerHTML = items.slice(0, 5).map(function (it, i) {
        return '<a class="hot-item" href="detail.html?id=' + it.id + '">' +
          '<span class="hot-rank">' + (i + 1) + '</span>' +
          '<span class="hi-title">' + U.escapeHtml(it.title) + '</span>' +
          '<span class="ac-stat" style="font-size:11px">' + U.formatNum(it.views) + '</span></a>';
      }).join('');
    }

    // 5.4 公告跑马灯
    const marquee = $('#noticeBar');
    if (marquee) {
      const notices = [
        '本站全站数据均保存在本地浏览器，刷新与关闭浏览器后依然保留',
        '四套主题可自由切换，偏好将自动记忆',
        '文章详情页支持目录导航、阅读设置与一键复制',
        '评论与留言仅保存在你的本地设备，属于你的私人星际信箱',
        '已收录 ' + App.data.articles.length + ' 篇文章，持续更新中',
      ];
      marquee.innerHTML = '<div class="marquee-track">' +
        notices.map(function (n) {
          return '<span class="marquee-item">' + App.icon.get('bell', 13) + U.escapeHtml(n) + '</span>';
        }).join('') + '</div>';
      App.fx.initMarquee(marquee);
    }
  }

  /* ==========================================================================
   * 六、榜单切换栏交互
   * ========================================================================*/
  function bindRankTabs() {
    const tabs = $('#rankTabs');
    if (!tabs) return;
    tabs.addEventListener('click', function (e) {
      const tab = e.target.closest('.rank-tab');
      if (!tab) return;
      const key = tab.getAttribute('data-sort');
      if (!key || key === state.sort) return;
      state.sort = key;
      state.page = 1;
      $$('.rank-tab', tabs).forEach(function (t) { t.classList.toggle('active', t === tab); });
      renderList();
      U.vibrate(8);
    });
  }

  /* ==========================================================================
   * 七、分页交互
   * ========================================================================*/
  function bindPagination() {
    const host = $('#pagination');
    if (!host) return;
    host.addEventListener('click', function (e) {
      const btn = e.target.closest('.page-btn');
      if (!btn || btn.classList.contains('disabled')) return;
      const p = parseInt(btn.getAttribute('data-page'), 10);
      if (!p || p === state.page) return;
      state.page = p;
      renderList();
      scrollToList();
    });
    // 手动输入页码跳转
    host.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      const input = e.target.closest('#pageJump');
      if (!input) return;
      const p = U.clamp(parseInt(input.value, 10) || 1, 1, 999);
      state.page = p;
      renderList();
      scrollToList();
    });
  }

  /** 分页切换后平滑滚动到列表顶部 */
  function scrollToList() {
    const target = $('#articleList');
    if (!target) return;
    const y = target.getBoundingClientRect().top + window.pageYOffset - 90;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }

  /* ==========================================================================
   * 八、初始化
   * ========================================================================*/
  function init() {
    App.core.initPage('home');

    renderHero();
    renderStatsPanel();
    renderTagCloud();
    renderSidebar();
    bindRankTabs();
    bindPagination();
    renderList();

    // 「全部文章」锚点：导航跳转时滚动到文章列表
    if (U.hashKey() === 'all') {
      setTimeout(function () { scrollToList(); }, 420);
    }

    // 页面加载进度条演示
    App.core.progress(35);
    setTimeout(function () { App.core.progress(78); }, 260);
    setTimeout(function () { App.core.progress(100); }, 560);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
