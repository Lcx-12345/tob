/* ============================================================
 * pages/tags.js —— 标签汇总页逻辑
 * 职责：标签热度云渲染（字号/亮度随热度分级）、
 *       多标签叠加筛选、系列文章聚合、URL 参数预选
 * ============================================================ */
(function () {
  'use strict';
  const U = window.CBUtil;
  const D = window.CBData;

  const state = { active: [] };

  document.addEventListener('DOMContentLoaded', () => {
    window.CBComponents.init({ active: 'tags' });
    window.CBEffects.init();
    window.CBTheme.restore();
    window.CBStats.record();

    // 支持 ?tag= 初始标签（从首页/详情页标签点入）
    const initial = new URLSearchParams(location.search).get('tag');
    if (initial) state.active.push(initial);

    renderCloud();
    renderArticles();
    U.bindReveal();
    U.initLazy();
  });

  /* ================= 标签热度云 ================= */
  function renderCloud() {
    const wrap = document.getElementById('cb-tag-cloud');
    const stats = D.tagStats();
    const max = stats[0] ? stats[0].count : 1;
    document.getElementById('cb-tag-total').textContent = `共 ${stats.length} 个标签 · ${D.all().length} 篇文章`;

    wrap.innerHTML = stats.map(t => {
      const ratio = t.count / max;
      const size = (0.8 + ratio * 0.9).toFixed(2);           // 0.8rem ~ 1.7rem
      const sat = Math.round(60 + ratio * 40);                // 饱和度随热度增强
      const active = state.active.includes(t.name);
      return `<button class="cb-tag ${active ? 'active' : ''}" data-tag="${U.esc(t.name)}"
        style="font-size:${size}rem;padding:${(6 + ratio * 6).toFixed(0)}px 16px;
               background:${active ? '' : `hsla(var(--tag-hue),80%,${sat}%,.12)`}"
        data-sound>#${U.esc(t.name)}
        <span style="font-size:.6em;opacity:.7">×${t.count}</span></button>`;
    }).join('');

    wrap.onclick = e => {
      const btn = e.target.closest('[data-tag]');
      if (!btn) return;
      const tag = btn.dataset.tag;
      const i = state.active.indexOf(tag);
      if (i >= 0) state.active.splice(i, 1); else state.active.push(tag);
      renderCloud();
      renderArticles();
    };

    // 清空
    document.getElementById('cb-tag-clear').onclick = () => {
      state.active = [];
      renderCloud();
      renderArticles();
      window.CBToast.show('已清空标签筛选', 'ok');
    };
  }

  /* ================= 系列文章聚合 ================= */
  function renderArticles() {
    const box = document.getElementById('cb-tag-articles');
    const empty = document.getElementById('cb-tag-empty');
    const title = document.getElementById('cb-result-title');

    // 多标签取交集（叠加筛选）
    let list = D.all();
    if (state.active.length) {
      list = list.filter(a => state.active.every(t => a.tags.includes(t)));
    }
    list.sort((x, y) => y.publishTS - x.publishTS);

    title.textContent = state.active.length
      ? `· 筛选：${state.active.map(t => '#' + t).join(' + ')}（${list.length} 篇）`
      : `· 全部文章（${list.length} 篇）`;

    if (!list.length) {
      box.innerHTML = '';
      empty.style.display = 'block';
      return;
    }
    empty.style.display = 'none';

    box.innerHTML = list.map(a => `
      <a class="cb-card cb-card-hover cb-post-card cb-reveal" href="detail.html?id=${a.id}" data-sound>
        <div class="cb-post-cover">
          <img data-src="${a.cover}" alt="${U.esc(a.title)}" class="cb-lazy">
        </div>
        <div class="cb-post-body">
          <h3 class="cb-post-title cb-ellipsis-2" style="font-size:1rem">${U.esc(a.title)}</h3>
          <p class="text-xs cb-ellipsis-2" style="color:var(--text-2)">${U.esc(a.summary)}</p>
          <div class="flex flex-wrap gap-1 mt-1">
            ${a.tags.map(t => `<span class="cb-tag" style="cursor:default;font-size:.66rem;${state.active.includes(t) ? '' : 'opacity:.7'}">${U.esc(t)}</span>`).join('')}
          </div>
          <div class="cb-post-meta">
            <span>📅 ${a.publishDate}</span>
            <span>❤️ ${U.fmtNum(D.likes(a))}</span>
            <span>👁 ${U.fmtNum(D.views(a))}</span>
          </div>
        </div>
      </a>`).join('');
    U.bindReveal(box);
    U.initLazy(box);
  }
})();
