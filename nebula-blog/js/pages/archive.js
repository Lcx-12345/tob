/* ============================================================================
 *  NEBULA BLOG · 文章归档页逻辑 archive.js
 * ----------------------------------------------------------------------------
 *  职责：
 *    1. 按「年 → 月」两级时间轴归档全部文章
 *    2. 时间节点动态样式标识
 *    3. 侧栏统计年度产出与热门标签
 *  依赖：config.js / data.js / store.js / effects.js / core.js
 * ==========================================================================*/
(function () {
  'use strict';

  const U = App.util;
  const $ = U.$, $$ = U.$$;

  /** 归档筛选状态 */
  const state = { year: 'all', keyword: '' };

  /* ==========================================================================
   * 一、按年月分组
   * ========================================================================*/
  function groupByDate() {
    const groups = {};
    App.data.articles.forEach(function (a) {
      const y = a.date.slice(0, 4);
      const m = a.date.slice(5, 7);
      if (!groups[y]) groups[y] = {};
      if (!groups[y][m]) groups[y][m] = [];
      groups[y][m].push(a);
    });
    return groups;
  }

  /** 渲染时间轴 */
  function renderTimeline() {
    const host = $('#timeline');
    if (!host) return;
    const groups = groupByDate();
    const years = Object.keys(groups).sort(function (a, b) { return b - a; });

    // 年份筛选
    const filtered = years.filter(function (y) { return state.year === 'all' || y === state.year; });
    if (!filtered.length) {
      host.innerHTML = '<div class="empty"><div class="empty-icon">' + App.icon.get('archive', 28) + '</div>' +
        '<h3>该年份暂无归档内容</h3><p>换一个年份或清空筛选条件试试。</p></div>';
      return;
    }

    host.innerHTML = filtered.map(function (y) {
      const months = Object.keys(groups[y]).sort(function (a, b) { return b - a; });
      const yearCount = months.reduce(function (s, m) { return s + groups[y][m].length; }, 0);

      return '<div class="tl-year">' +
        '<div class="tl-year-title">' + y + ' 年<span class="tl-count">' + yearCount + ' 篇</span></div>' +
        months.map(function (m) {
          const items = groups[y][m];
          return '<div class="tl-month">' +
            '<div class="tl-month-title">' + m + ' 月<span class="tl-count">' + items.length + ' 篇</span></div>' +
            '<div class="tl-items">' +
            items.map(function (a) {
              return '<a class="tl-item" href="detail.html?id=' + a.id + '">' +
                '<span class="tl-date">' + a.date.slice(5) + '</span>' +
                '<span class="tl-title">' + U.escapeHtml(a.title) + '</span>' +
                '<span class="tl-count">' + App.icon.get('heart', 12) + ' ' + U.formatNum(a.likes) + '</span>' +
                '</a>';
            }).join('') +
            '</div></div>';
        }).join('') +
        '</div>';
    }).join('');
  }

  /* ==========================================================================
   * 二、年份筛选栏
   * ========================================================================*/
  function renderYearBar() {
    const host = $('#yearBar');
    if (!host) return;
    const years = Object.keys(groupByDate()).sort(function (a, b) { return b - a; });
    host.innerHTML =
      '<button class="chip' + (state.year === 'all' ? ' active' : '') + '" data-year="all">全部年份</button>' +
      years.map(function (y) {
        const n = App.data.articles.filter(function (a) { return a.date.slice(0, 4) === y; }).length;
        return '<button class="chip' + (state.year === y ? ' active' : '') + '" data-year="' + y + '">' +
          y + ' 年<span class="chip-num">' + n + '</span></button>';
      }).join('');
  }

  /* ==========================================================================
   * 三、侧栏统计
   * ========================================================================*/
  function renderSideStats() {
    const host = $('#archiveStats');
    if (!host) return;
    const groups = groupByDate();
    const years = Object.keys(groups).sort().reverse();
    const maxYear = Math.max.apply(null, years.map(function (y) {
      return Object.keys(groups[y]).reduce(function (s, m) { return s + groups[y][m].length; }, 0);
    }));

    const bars = years.map(function (y) {
      const c = Object.keys(groups[y]).reduce(function (s, m) { return s + groups[y][m].length; }, 0);
      const w = Math.round((c / maxYear) * 100);
      return '<div style="margin-bottom:10px">' +
        '<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">' +
        '<span>' + y + ' 年</span><span style="color:var(--accent);font-family:var(--font-mono)">' + c + ' 篇</span></div>' +
        '<div style="height:6px;border-radius:6px;background:var(--bg-3);overflow:hidden">' +
        '<div style="height:100%;width:' + w + '%;background:var(--grad-main)"></div></div></div>';
    }).join('');

    const topTags = App.data.tagStats().slice(0, 8).map(function (t) {
      return '<span class="chip" style="margin:0 4px 6px 0;display:inline-flex">' +
        U.escapeHtml(t.name) + '<span class="chip-num">' + t.count + '</span></span>';
    }).join('');

    host.innerHTML =
      '<div class="panel-title"><span class="pt-line"></span>年度产出</div>' + bars +
      '<div class="panel-title" style="margin-top:20px"><span class="pt-line"></span>高频标签</div>' +
      '<div style="line-height:2">' + topTags + '</div>';
  }

  /* ==========================================================================
   * 四、交互绑定
   * ========================================================================*/
  function bind() {
    $('#yearBar').addEventListener('click', function (e) {
      const chip = e.target.closest('[data-year]');
      if (!chip) return;
      state.year = chip.getAttribute('data-year');
      renderYearBar();
      renderTimeline();
      U.vibrate(8);
    });
  }

  /* ==========================================================================
   * 五、初始化
   * ========================================================================*/
  function init() {
    App.core.initPage('archive');
    renderYearBar();
    renderTimeline();
    renderSideStats();
    bind();
    App.core.renderStats('#statGrid');

    App.core.progress(45);
    setTimeout(function () { App.core.progress(100); }, 360);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
