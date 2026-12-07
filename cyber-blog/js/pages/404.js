/* ============================================================
 * pages/404.js —— 404 错误页逻辑
 * 职责：倒计时自动返回首页、上一页回退、热门文章推荐
 * ============================================================ */
(function () {
  'use strict';
  const U = window.CBUtil;
  const D = window.CBData;

  document.addEventListener('DOMContentLoaded', () => {
    window.CBComponents.init({ active: '' });
    window.CBEffects.init();
    window.CBTheme.restore();
    window.CBStats.record();

    // 记录来源，便于观察异常访问路径（仅本机控制台可见）
    const from = new URLSearchParams(location.search).get('from');
    if (from) console.warn('[404] 异常访问来源:', from);

    renderHot();
    startCountdown();
    U.bindReveal();
    U.initLazy();
  });

  /* ================= 热门文章推荐 ================= */
  function renderHot() {
    const hot = D.all().sort((x, y) => D.views(y) - D.views(x)).slice(0, 3);
    document.getElementById('cb-404-hot').innerHTML = hot.map(a => `
      <a class="cb-card cb-card-hover p-4 block" href="detail.html?id=${a.id}" data-sound>
        <div class="flex items-center gap-2 mb-2">
          <span class="cb-tag" style="cursor:default">${U.esc(a.category)}</span>
          <span class="text-xs" style="color:var(--text-3)">🔥 热度 TOP</span>
        </div>
        <p class="font-bold text-sm cb-ellipsis-2 mb-1">${U.esc(a.title)}</p>
        <p class="text-xs" style="color:var(--text-3)">👁 ${U.fmtNum(D.views(a))} · ❤️ ${U.fmtNum(D.likes(a))}</p>
      </a>`).join('');
  }

  /* ================= 倒计时自动跳转 ================= */
  function startCountdown() {
    let left = 15;
    const node = document.getElementById('cb-countdown');
    const timer = setInterval(() => {
      left -= 1;
      node.textContent = left;
      if (left <= 0) {
        clearInterval(timer);
        window.CBComponents.goto('index.html');
      }
    }, 1000);
    // 用户主动点击导航时停止倒计时（避免竞态跳转）
    document.addEventListener('click', e => {
      if (e.target.closest('a, button')) clearInterval(timer);
    }, { capture: true });
  }

  /* ================= 返回上一页 ================= */
  document.getElementById('cb-404-back')?.addEventListener('click', () => {
    if (history.length > 1) history.back();
    else window.CBComponents.goto('index.html');
  });
})();
