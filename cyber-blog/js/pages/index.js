/* ============================================================
 * pages/index.js —— 首页逻辑
 * 职责：Banner 打字机、统计渲染、标签云/分类渲染、
 *       榜单排序切换、多标签筛选、文章卡片渲染、分页、
 *       侧栏（在线人数/热门足迹/公告跑马灯）等
 * 依赖：config / utils / store / data / theme / effects /
 *       components / stats / search（按序先于本文件加载）
 * ============================================================ */
(function () {
  'use strict';
  const U = window.CBUtil;
  const D = window.CBData;
  const Store = window.CBStore;

  /* ---------------- 页面状态 ---------------- */
  const state = {
    sort: 'hot',          // 当前排序：hot 点赞 | views 阅读 | time 时间
    activeTags: [],       // 当前选中的标签（支持多选叠加）
    activeCategory: '',   // 当前选中的分类
    page: 1               // 当前页码
  };

  /* ================= 启动入口 ================= */
  document.addEventListener('DOMContentLoaded', () => {
    // 1) 公共组件装配（导航/工具栏/页脚/加载层）
    window.CBComponents.init({ active: 'index' });
    // 2) 全站特效系统
    window.CBEffects.init();
    window.CBEffects.bindParallax();
    // 3) 主题恢复 + 访问统计
    window.CBTheme.restore();
    window.CBStats.record();
    // 4) 各业务区块
    initBannerTypewriter();
    window.CBStats.render(document.getElementById('cb-stats-strip'));
    renderTagCloud();
    renderCategoryList();
    renderSocialRow();
    renderHotList();
    renderNotices();
    window.CBStats.simulateOnline(document.getElementById('cb-online-num'));
    bindSortTabs();
    bindClearFilter();
    renderPosts();          // 渲染文章流（含分页）
    // 5) 滚动渐入 + 懒加载
    U.bindReveal();
    U.initLazy();
    // 6) 技能条动画：进入视口后充能
    animateSkillBars();
    // 7) 记录偏好标签类型（访客行为记录：用于智能推荐）
    recordVisitPreference();
  });

  /* ================= Banner 打字机 ================= */
  function initBannerTypewriter() {
    const node = document.getElementById('cb-type-target');
    if (node) {
      window.CBEffects.typewriter(node, window.CBConfig.site.description, 65);
    }
  }

  /* ================= 标签云（热度分级） ================= */
  function renderTagCloud() {
    const wrap = document.getElementById('cb-tag-cloud');
    const stats = D.tagStats();               // [{name,count}] 按热度降序
    const max = stats[0] ? stats[0].count : 1;
    wrap.innerHTML = stats.map(t => {
      // 热度层级：字号 0.72~1.05rem，热度越高越大越亮
      const ratio = t.count / max;
      const size = (0.72 + ratio * 0.34).toFixed(2);
      const active = state.activeTags.includes(t.name);
      return `<button class="cb-tag ${active ? 'active' : ''}" data-tag="${U.esc(t.name)}"
        style="font-size:${size}rem;opacity:${(0.62 + ratio * 0.38).toFixed(2)}"
        data-sound>#${U.esc(t.name)}<span style="font-size:.62rem;opacity:.75"> ${t.count}</span></button>`;
    }).join('');
    // 点击标签：切换选中态并重新渲染列表
    wrap.onclick = e => {
      const btn = e.target.closest('[data-tag]');
      if (!btn) return;
      toggleTag(btn.dataset.tag);
    };
  }
  /** 切换标签选中（多选叠加筛选） */
  function toggleTag(tag) {
    const i = state.activeTags.indexOf(tag);
    if (i >= 0) state.activeTags.splice(i, 1);
    else state.activeTags.push(tag);
    state.page = 1;
    renderTagCloud();
    renderPosts();
  }

  /* ================= 分类列表 ================= */
  function renderCategoryList() {
    const wrap = document.getElementById('cb-category-list');
    const cats = D.categoryStats();
    wrap.innerHTML = cats.map(c => {
      const active = state.activeCategory === c.name;
      return `<button class="cb-menu-item w-full text-left flex justify-between items-center ${active ? 'active' : ''}"
        data-cat="${U.esc(c.name)}" style="padding:8px 10px;border-radius:10px" data-sound>
        <span>${active ? '📂' : '📄'} ${U.esc(c.name)}</span>
        <span class="text-xs cb-tag" style="cursor:default">${c.count}</span></button>`;
    }).join('');
    wrap.onclick = e => {
      const btn = e.target.closest('[data-cat]');
      if (!btn) return;
      const cat = btn.dataset.cat;
      state.activeCategory = state.activeCategory === cat ? '' : cat;
      state.page = 1;
      renderCategoryList();
      renderPosts();
    };
  }

  /* ================= 榜单排序切换 ================= */
  function bindSortTabs() {
    const box = document.querySelector('.sort-btn');
    document.querySelectorAll('.sort-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.sort = btn.dataset.sort;
        state.page = 1;
        // 视觉态切换
        document.querySelectorAll('.sort-btn').forEach(b => {
          b.classList.toggle('cb-btn-ghost', b !== btn);
          b.classList.toggle('active', b === btn);
        });
        renderPosts();
      });
    });
  }

  /* ================= 清空筛选 ================= */
  function bindClearFilter() {
    document.getElementById('cb-clear-filter').addEventListener('click', () => {
      state.activeTags = [];
      state.activeCategory = '';
      state.page = 1;
      renderTagCloud();
      renderCategoryList();
      renderPosts();
      window.CBToast.show('已清空全部筛选条件', 'ok');
    });
  }

  /* ================= 文章流渲染（含置顶/筛选/排序/分页） ================= */
  function renderPosts() {
    const listEl = document.getElementById('cb-post-list');
    const emptyEl = document.getElementById('cb-post-empty');
    const pageEl = document.getElementById('cb-pagination');
    const statusEl = document.getElementById('cb-filter-status');

    // 1) 筛选：标签叠加（需同时含全部选中标签）+ 分类
    let list = D.all().filter(a => {
      if (state.activeCategory && a.category !== state.activeCategory) return false;
      if (state.activeTags.length && !state.activeTags.every(t => a.tags.includes(t))) return false;
      return true;
    });
    // 2) 排序：置顶永远在最前，其余按当前榜单规则
    const sorted = list.slice().sort((x, y) => {
      if (x.pinned !== y.pinned) return x.pinned ? -1 : 1;
      if (state.sort === 'hot') return D.likes(y) - D.likes(x);
      if (state.sort === 'views') return D.views(y) - D.views(x);
      return y.publishTS - x.publishTS;
    });
    statusEl.textContent = `共 ${sorted.length} 篇${state.activeTags.length ? ' · 标签 ' + state.activeTags.map(t => '#' + t).join(' + ') : ''}${state.activeCategory ? ' · ' + state.activeCategory : ''}`;

    // 3) 空状态
    if (!sorted.length) {
      listEl.innerHTML = '';
      emptyEl.style.display = 'block';
      pageEl.innerHTML = '';
      return;
    }
    emptyEl.style.display = 'none';

    // 4) 分页切片
    const PAGE_SIZE = window.CBConfig.rules.pageSize;
    const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
    if (state.page > totalPages) state.page = totalPages;
    const slice = sorted.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);

    listEl.innerHTML = slice.map(cardHTML).join('');
    renderPagination(totalPages, state.page);

    // 5) 卡片事件委托：点赞 / 收藏 / 跳转
    listEl.onclick = e => {
      const likeBtn = e.target.closest('[data-like]');
      const favBtn = e.target.closest('[data-fav]');
      if (likeBtn) { doLike(likeBtn.dataset.like, likeBtn); return; }
      if (favBtn) { doFav(favBtn.dataset.fav, favBtn); return; }
      const card = e.target.closest('[data-open]');
      if (card) window.CBComponents.goto('detail.html?id=' + card.dataset.open);
    };
    // 6) 新渲染的卡片重新渐入
    U.bindReveal(listEl);
    U.initLazy(listEl);
  }

  /** 生成单张文章卡片 HTML */
  function cardHTML(a) {
    const liked = Store.isLiked(a.id);
    const faved = Store.isFaved(a.id);
    return `
    <article class="cb-card cb-card-hover cb-post-card cb-reveal ${a.pinned ? 'cb-pin-card' : ''}" data-open="${a.id}" style="cursor:pointer">
      ${a.pinned ? '<span class="cb-pin-badge">📌 置顶推荐</span>' : ''}
      <div class="cb-post-cover">
        <img data-src="${a.cover}" alt="${U.esc(a.title)}" class="cb-lazy">
      </div>
      <div class="cb-post-body">
        <div class="flex flex-wrap gap-2 items-center">
          <span class="cb-tag" style="cursor:default">${U.esc(a.category)}</span>
          ${a.tags.slice(0, 2).map(t => `<span class="cb-tag" style="cursor:default;opacity:.8">${U.esc(t)}</span>`).join('')}
          ${a.updateDate !== a.publishDate ? `<span class="text-xs" style="color:var(--text-3)" title="最后编辑于 ${a.updateDate}">✏️ 已更新</span>` : ''}
        </div>
        <h3 class="cb-post-title cb-ellipsis-2">${U.esc(a.title)}</h3>
        <p class="text-xs cb-ellipsis-3" style="color:var(--text-2);line-height:1.75">${U.esc(a.summary)}</p>
        <div class="cb-post-meta">
          <span>✍️ <b>${U.esc(a.author)}</b></span>
          <span>📅 ${a.publishDate}</span>
          <span>👁 <b class="meta-views">${U.fmtNum(D.views(a))}</b></span>
          <span>❤️ <b class="meta-likes" style="color:${liked ? 'var(--accent-danger)' : ''}">${U.fmtNum(D.likes(a))}</b></span>
          <span>💬 <b>${D.comments(a)}</b></span>
          <span>⭐ <b>${U.fmtNum(D.favs(a))}</b></span>
          <span>⏱ 约 ${a.readMinutes} 分钟</span>
        </div>
        <div class="flex gap-2 mt-1">
          <button class="cb-btn cb-btn-sm ${liked ? '' : 'cb-btn-ghost'}" data-like="${a.id}" data-sound
            style="${liked ? '' : 'color:var(--text-2)'}">${liked ? '❤️ 已点赞' : '🤍 点赞'}</button>
          <button class="cb-btn cb-btn-sm ${faved ? '' : 'cb-btn-ghost'}" data-fav="${a.id}" data-sound
            style="${faved ? '' : 'color:var(--text-2)'}">${faved ? '⭐ 已收藏' : '☆ 收藏'}</button>
        </div>
      </div>
    </article>`;
  }

  /* ================= 分页控件 ================= */
  function renderPagination(total, cur) {
    const el = document.getElementById('cb-pagination');
    if (total <= 1) { el.innerHTML = ''; return; }
    // 生成页码序列：首页 … 中段窗口 … 尾页
    const nums = [];
    for (let i = 1; i <= total; i++) {
      if (i === 1 || i === total || Math.abs(i - cur) <= 1) nums.push(i);
      else if (nums[nums.length - 1] !== '…') nums.push('…');
    }
    el.innerHTML = `
      <button class="cb-page-btn" data-page="1" ${cur === 1 ? 'disabled' : ''} data-sound>« 首页</button>
      <button class="cb-page-btn" data-page="${cur - 1}" ${cur === 1 ? 'disabled' : ''} data-sound>‹ 上一页</button>
      ${nums.map(n => n === '…'
        ? '<span class="px-1" style="color:var(--text-3)">…</span>'
        : `<button class="cb-page-btn ${n === cur ? 'active' : ''}" data-page="${n}" data-sound>${n}</button>`).join('')}
      <button class="cb-page-btn" data-page="${cur + 1}" ${cur === total ? 'disabled' : ''} data-sound>下一页 ›</button>
      <button class="cb-page-btn" data-page="${total}" ${cur === total ? 'disabled' : ''} data-sound>尾页 »</button>
      <span class="flex items-center gap-1 text-sm ml-2" style="color:var(--text-3)">
        跳至<input class="cb-page-jump" id="cb-page-jump" type="number" min="1" max="${total}" value="${cur}">页
      </span>`;
    el.onclick = e => {
      const btn = e.target.closest('[data-page]');
      if (btn && !btn.disabled) {
        state.page = +btn.dataset.page;
        renderPosts();
        U.scrollTo(document.getElementById('articles').offsetTop - 80); // 平滑滚动到列表顶部
      }
    };
    // 手动输入页码跳转
    const jump = el.querySelector('#cb-page-jump');
    jump.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const v = Math.min(Math.max(1, +jump.value || 1), total);
        state.page = v;
        renderPosts();
        U.scrollTo(document.getElementById('articles').offsetTop - 80);
      }
    });
  }

  /* ================= 卡片上的点赞 / 收藏 ================= */
  /** 点赞（带防连点 + 心跳动画） */
  function doLike(id, btn) {
    if (!Store.checkCooldown('like_' + id, window.CBConfig.rules.likeCooldown)) return;
    const liked = Store.toggleLike(id);
    btn.dataset.sound = liked ? 'like' : 'unlike';
    btn.classList.toggle('cb-btn-ghost', !liked);
    btn.style.color = liked ? '' : 'var(--text-2)';
    btn.innerHTML = liked ? '❤️ 已点赞' : '🤍 点赞';
    const num = btn.closest('.cb-post-body').querySelector('.meta-likes');
    if (num) {
      num.textContent = U.fmtNum(D.likes(D.get(id)));
      num.classList.remove('cb-anim-pop'); void num.offsetWidth; num.classList.add('cb-anim-pop');
    }
    window.CBToast.show(liked ? '已为这篇文章点赞 ❤️' : '已取消点赞');
  }
  /** 收藏 / 取消收藏 */
  function doFav(id, btn) {
    const faved = Store.toggleFav(id);
    btn.dataset.sound = faved ? 'like' : 'unlike';
    btn.classList.toggle('cb-btn-ghost', !faved);
    btn.style.color = faved ? '' : 'var(--text-2)';
    btn.innerHTML = faved ? '⭐ 已收藏' : '☆ 收藏';
    window.CBToast.show(faved ? '已加入收藏夹，可在「个人收藏」页管理' : '已移出收藏夹');
  }

  /* ================= 侧栏：社交图标 ================= */
  function renderSocialRow() {
    const row = document.getElementById('cb-social-row');
    row.innerHTML = window.CBConfig.socials.map(s =>
      `<a class="cb-icon-btn" href="${s.url}" target="_blank" rel="noopener"
        title="${s.name}" data-sound>${s.icon}</a>`).join('');
  }

  /* ================= 侧栏：近期热门足迹 ================= */
  function renderHotList() {
    const wrap = document.getElementById('cb-hot-list');
    // 数据源：本机浏览轨迹优先；为空时展示全站热度 Top5
    const history = Store.getHistory();
    let items = [];
    if (history.length) {
      items = history.slice(0, 5).map(h => {
        const a = D.get(h.id);
        return a ? { a, label: U.fmtRelative(h.time) } : null;
      }).filter(Boolean);
    }
    if (!items.length) {
      items = D.all().sort((x, y) => D.views(y) - D.views(x)).slice(0, 5)
        .map(a => ({ a, label: '🔥 热度 ' + U.fmtNum(D.views(a)) }));
    }
    wrap.innerHTML = items.map((it, i) => `
      <a class="cb-menu-item flex items-center gap-2" href="detail.html?id=${it.a.id}"
        style="padding:7px 8px;border-radius:10px" data-sound>
        <b style="color:${['var(--accent-4)', 'var(--accent-3)', 'var(--accent)', 'var(--text-3)', 'var(--text-3)'][i]};font-family:monospace">${i + 1}</b>
        <span class="cb-ellipsis flex-1" style="font-size:.85rem">${U.esc(it.a.title)}</span>
      </a>`).join('');
  }

  /* ================= 侧栏：公告跑马灯 ================= */
  function renderNotices() {
    const track = document.getElementById('cb-notice-track');
    track.innerHTML = window.CBConfig.notices.map(n => `<span>${U.esc(n)}</span>`).join('');
  }

  /* ================= 技能条动画 ================= */
  function animateSkillBars() {
    const fills = U.$$('#cb-skill-list .cb-skill-fill');
    const io = 'IntersectionObserver' in window
      ? new IntersectionObserver(es => es.forEach(en => {
          if (en.isIntersecting) {
            en.target.style.width = en.target.dataset.level + '%';
            io.unobserve(en.target);
          }
        }), { threshold: 0.4 })
      : null;
    fills.forEach(f => io ? io.observe(f) : f.style.width = f.dataset.level + '%');
  }

  /* ================= 访客行为记录（偏好画像） =================
   * 记录用户筛选/浏览过的标签，about 页与推荐位可据此个性化 */
  function recordVisitPreference() {
    const prefs = Store.getHistory();
    // 仅作演示统计：近期轨迹中标签频次写入 sessionStorage 供会话内使用
    try {
      const tagCount = {};
      prefs.forEach(h => {
        const a = D.get(h.id);
        if (a) a.tags.forEach(t => tagCount[t] = (tagCount[t] || 0) + 1);
      });
      sessionStorage.setItem('cb_tag_pref', JSON.stringify(tagCount));
    } catch (e) { /* 隐私模式忽略 */ }
  }
})();
