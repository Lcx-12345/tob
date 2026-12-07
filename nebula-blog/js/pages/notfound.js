/* ============================================================================
 *  NEBULA BLOG · 404 失效页面逻辑 notfound.js
 * ----------------------------------------------------------------------------
 *  职责：
 *    1. 渲染科技风错误信息与系统日志
 *    2. 提供返回首页 / 返回上一页 / 前往归档的引导
 *    3. 展示热门文章推荐，避免用户走到死路
 *  依赖：config.js / data.js / store.js / effects.js / core.js
 * ==========================================================================*/
(function () {
  'use strict';

  const U = App.util;
  const $ = U.$, $$ = U.$$;

  /* ==========================================================================
   * 一、渲染系统日志
   * ========================================================================*/
  function renderLog() {
    const host = $('#errLog');
    if (!host) return;
    const from = U.query('from');
    const lines = [
      { t: '> 正在初始化 NEBULA CORE …', ok: true },
      { t: '> 加载本地存储 nebula:cache …', ok: true },
      { t: '> 挂载路由处理器 …', ok: true },
      { t: '> 解析请求路径 …', ok: false },
      { t: '> ERROR: 目标节点不存在 (' + (from ? U.escapeHtml(from) : 'unknown') + ')', ok: false },
      { t: '> 正在回退至安全路由 /404.html …', ok: true },
      { t: '> SYSTEM READY.', ok: true },
    ];
    host.innerHTML = lines.map(function (l, i) {
      return '<div class="' + (l.ok ? 'ok' : 'err') + '" style="animation-delay:' + (i * 0.12) + 's">' +
        l.t + '</div>';
    }).join('');
  }

  /* ==========================================================================
   * 二、渲染推荐文章
   * ========================================================================*/
  function renderHot() {
    const host = $('#errHot');
    if (!host) return;
    const hot = App.data.articles.slice().sort(function (x, y) { return y.likes - x.likes; }).slice(0, 4);
    host.innerHTML = hot.map(function (a) {
      return '<a class="card" href="detail.html?id=' + a.id + '" style="padding:15px;display:block">' +
        '<h4 style="font-size:14px;margin-bottom:7px;line-height:1.5">' + U.escapeHtml(a.title) + '</h4>' +
        '<div class="ac-footer" style="font-size:11.5px">' +
        '<span class="ac-stat">' + App.icon.get('eye', 12) + U.formatNum(a.views) + '</span>' +
        '<span class="ac-stat">' + App.icon.get('heart', 12) + U.formatNum(a.likes) + '</span>' +
        '</div></a>';
    }).join('');
  }

  /* ==========================================================================
   * 三、初始化
   * ========================================================================*/
  function init() {
    App.core.initPage('404');
    renderLog();
    renderHot();

    // 返回上一页（若没有历史则回首页）
    const back = $('#errBack');
    if (back) {
      back.addEventListener('click', function (e) {
        e.preventDefault();
        if (history.length > 1) history.back();
        else location.href = 'index.html';
      });
    }

    // 错误码数字动画
    const code = $('#errCode');
    if (code) {
      let n = 0;
      const target = 404;
      const timer = setInterval(function () {
        n += 4;
        if (n >= target) { n = target; clearInterval(timer); }
        code.textContent = n;
      }, 18);
    }

    App.core.progress(60);
    setTimeout(function () { App.core.progress(100); }, 320);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
