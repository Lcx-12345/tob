/* ============================================================
 * pages/archive.js —— 文章归档页逻辑
 * 职责：按年月分组构建时间轴、年度锚点导航、年度产量统计
 * ============================================================ */
(function () {
  'use strict';
  const U = window.CBUtil;
  const D = window.CBData;

  document.addEventListener('DOMContentLoaded', () => {
    window.CBComponents.init({ active: 'archive' });
    window.CBEffects.init();
    window.CBTheme.restore();
    window.CBStats.record();

    // 全部文章按发布时间倒序（新 → 旧）
    const all = D.all().sort((x, y) => y.publishTS - x.publishTS);
    document.getElementById('cb-arch-total').textContent = all.length;

    // 分组：{ '2026': { '12': [articles], ... }, ... }
    const groups = {};
    all.forEach(a => {
      const [y, m] = a.publishDate.split('-');
      (groups[y] = groups[y] || {})[m] = (groups[y][m] || []).concat(a);
    });
    const years = Object.keys(groups).sort((a, b) => b - a);

    renderYearNav(years);
    renderTimeline(groups, years);
    renderYearStats(groups, years);
    U.bindReveal();
  });

  /* ================= 年度锚点导航 ================= */
  function renderYearNav(years) {
    const nav = document.getElementById('cb-year-nav');
    nav.innerHTML = years.map(y =>
      `<a class="cb-page-btn" href="#year-${y}" data-sound>${y} 年</a>`).join('');
  }

  /* ================= 时间轴渲染 ================= */
  function renderTimeline(groups, years) {
    const wrap = document.getElementById('cb-timeline-wrap');
    wrap.innerHTML = years.map(y => {
      const months = Object.keys(groups[y]).sort((a, b) => b - a);
      const yearCount = months.reduce((s, m) => s + groups[y][m].length, 0);
      return `
      <section class="cb-timeline-node cb-reveal" id="year-${y}">
        <h2 class="text-2xl font-extrabold mb-1" style="color:var(--text-1)">
          <span style="background:var(--grad-main);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent">${y}</span>
          <span class="text-sm font-normal ml-2" style="color:var(--text-3)">共 ${yearCount} 篇</span>
        </h2>
        ${months.map(m => monthBlock(y, m, groups[y][m])).join('')}
      </section>`;
    }).join('');

    wrap.onclick = e => {
      const link = e.target.closest('[data-post]');
      if (link) window.CBComponents.goto('detail.html?id=' + link.dataset.post);
    };
  }

  /** 单个月份块：月份标题 + 文章条目 */
  function monthBlock(year, month, list) {
    return `
    <div class="cb-timeline-node cb-reveal" style="padding-bottom:22px">
      <h3 class="font-bold mb-3 flex items-center gap-2">
        <span class="cb-tag" style="cursor:default">${U.cnMonth(+month)}月</span>
        <span class="text-xs font-normal" style="color:var(--text-3)">${list.length} 篇</span>
      </h3>
      <div class="grid gap-2">
        ${list.map(a => `
        <div class="cb-card cb-card-hover p-3.5 flex items-center gap-3" data-post="${a.id}" style="cursor:pointer">
          <span class="text-xs font-mono px-2 py-1 rounded-lg shrink-0"
            style="background:color-mix(in srgb,var(--accent) 12%,transparent);color:var(--accent)">${month}-${a.publishDate.slice(8)}</span>
          <div class="min-w-0 flex-1">
            <p class="font-bold text-sm cb-ellipsis">${U.esc(a.title)} ${a.pinned ? '<span style="color:var(--accent-4);font-size:.7rem">📌置顶</span>' : ''}</p>
            <p class="text-xs mt-0.5" style="color:var(--text-3)">
              ${U.esc(a.category)} · ❤️ ${U.fmtNum(D.likes(a))} · 👁 ${U.fmtNum(D.views(a))} · 💬 ${D.comments(a)}
            </p>
          </div>
          <span class="hidden sm:inline text-xs shrink-0" style="color:var(--text-3)">阅读 →</span>
        </div>`).join('')}
      </div>
    </div>`;
  }

  /* ================= 年度产量统计（横向条形） ================= */
  function renderYearStats(groups, years) {
    const box = document.getElementById('cb-year-stats');
    const max = Math.max(...years.map(y =>
      Object.values(groups[y]).reduce((s, arr) => s + arr.length, 0)));
    box.innerHTML = years.map(y => {
      const count = Object.values(groups[y]).reduce((s, arr) => s + arr.length, 0);
      return `
      <div>
        <div class="flex justify-between text-xs mb-1" style="color:var(--text-2)">
          <span>${y} 年</span><b style="color:var(--accent)">${count} 篇</b>
        </div>
        <div class="cb-skill-track"><div class="cb-skill-fill" data-level="${Math.round(count / max * 100)}"></div></div>
      </div>`;
    }).join('');
    // 进入视口后充能动画
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) {
        en.target.style.width = en.target.dataset.level + '%';
        io.unobserve(en.target);
      }
    }), { threshold: 0.3 });
    box.querySelectorAll('.cb-skill-fill').forEach(n => io.observe(n));
  }
})();
