/* ============================================================================
 *  NEBULA BLOG · 标签汇总页逻辑 tags.js
 * ----------------------------------------------------------------------------
 *  职责：
 *    1. 渲染全局标签云（字号 / 颜色按热度分层）
 *    2. 支持单标签 / 多标签叠加筛选文章
 *    3. 支持批量归类查看（选中多个标签一次性查看内容）
 *    4. 分类维度统计面板
 *  依赖：config.js / data.js / store.js / effects.js / core.js
 * ==========================================================================*/
(function () {
  'use strict';

  const U = App.util;
  const $ = U.$, $$ = U.$$;

  /** 页面状态：选中的标签集合 */
  const state = { tags: [], mode: 'single' };

  /* ==========================================================================
   * 一、渲染大标签云
   * ========================================================================*/
  function renderBigTags() {
    const host = $('#bigTagCloud');
    if (!host) return;
    const stats = App.data.tagStats();
    const max = stats[0] ? stats[0].count : 1;

    host.innerHTML = stats.map(function (t) {
      const level = t.count / max;
      const size = (13 + level * 15).toFixed(1);              // 13px ~ 28px
      const active = state.tags.indexOf(t.name) > -1;
      return '<button class="big-tag' + (active ? ' active' : '') + '" data-tag="' + U.escapeHtml(t.name) + '" ' +
        'style="--hue:' + t.hue + ';font-size:' + size + 'px">' +
        U.escapeHtml(t.name) + '<span class="bt-num">' + t.count + '</span></button>';
    }).join('');
  }

  /* ==========================================================================
   * 二、分类统计面板
   * ========================================================================*/
  function renderCatStats() {
    const host = $('#catStats');
    if (!host) return;
    const stats = App.data.catStats();
    host.innerHTML = stats.map(function (c) {
      return '<div class="card" style="padding:14px 16px">' +
        '<div style="font-family:var(--font-display);font-weight:700;font-size:15px;margin-bottom:4px">' +
        U.escapeHtml(c.name) + '</div>' +
        '<div style="font-size:11.5px;color:var(--text-3);margin-bottom:8px">' + U.escapeHtml(c.desc) + '</div>' +
        '<div style="font-size:12px;color:var(--accent);font-family:var(--font-mono)">' + c.count + ' 篇文章</div>' +
        '</div>';
    }).join('');
  }

  /* ==========================================================================
   * 三、渲染筛选结果
   * ========================================================================*/
  function renderResult() {
    const host = $('#tagArticleList');
    const counter = $('#tagCounter');
    if (!host) return;

    let list = App.data.articles.slice();
    if (state.tags.length) {
      if (state.mode === 'single') {
        // 单标签模式：命中任意一个选中标签
        list = list.filter(function (a) {
          return state.tags.some(function (t) { return a.tags.indexOf(t) > -1; });
        });
      } else {
        // 批量归类模式：必须同时包含全部选中标签
        list = list.filter(function (a) {
          return state.tags.every(function (t) { return a.tags.indexOf(t) > -1; });
        });
      }
    }
    list.sort(function (x, y) { return new Date(y.date) - new Date(x.date); });

    if (counter) {
      counter.textContent = state.tags.length
        ? '标签【' + state.tags.join(' + ') + '】· 命中 ' + list.length + ' 篇文章'
        : '当前展示全部 ' + list.length + ' 篇文章，点击上方标签即可筛选';
    }
    App.core.renderArticleList(host, list);

    const reset = host.querySelector('[data-action="reset-filter"]');
    if (reset) {
      reset.addEventListener('click', function () {
        state.tags = [];
        renderBigTags();
        renderResult();
      });
    }
  }

  /* ==========================================================================
   * 四、交互绑定
   * ========================================================================*/
  function bind() {
    // 标签点击
    $('#bigTagCloud').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-tag]');
      if (!btn) return;
      const tag = btn.getAttribute('data-tag');
      const i = state.tags.indexOf(tag);
      if (i > -1) state.tags.splice(i, 1);
      else {
        if (state.mode === 'single') state.tags = [tag];
        else state.tags.push(tag);
      }
      renderBigTags();
      renderResult();
      U.vibrate(10);
    });

    // 模式切换：单选 / 批量
    $$('[data-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.mode = btn.getAttribute('data-mode');
        $$('[data-mode]').forEach(function (b) { b.classList.toggle('active', b === btn); });
        if (state.mode === 'single' && state.tags.length > 1) state.tags = [state.tags[0]];
        renderBigTags();
        renderResult();
      });
    });

    // 清空筛选
    const clear = $('#clearTags');
    if (clear) {
      clear.addEventListener('click', function () {
        state.tags = [];
        renderBigTags();
        renderResult();
        App.core.toast('已清空标签筛选', 'info');
      });
    }

    // URL 带标签参数（从详情页跳转过来）
    const t = U.query('tag');
    if (t) {
      const all = App.data.tagStats().map(function (x) { return x.name; });
      if (all.indexOf(t) > -1) {
        state.tags = [t];
        state.mode = 'single';
      }
    }
  }

  /* ==========================================================================
   * 五、初始化
   * ========================================================================*/
  function init() {
    App.core.initPage('tags');
    renderBigTags();
    renderCatStats();
    bind();
    renderResult();
    App.core.renderStats('#statGrid');

    App.core.progress(45);
    setTimeout(function () { App.core.progress(100); }, 380);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
