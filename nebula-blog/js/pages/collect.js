/* ============================================================================
 *  NEBULA BLOG · 个人收藏页逻辑 collect.js
 * ----------------------------------------------------------------------------
 *  职责：
 *    1. 展示用户收藏的全部文章
 *    2. 支持单个取消收藏与批量取消收藏
 *    3. 支持按分类 / 关键词筛选收藏内容
 *    4. 空状态引导
 *  依赖：config.js / data.js / store.js / effects.js / core.js
 * ==========================================================================*/
(function () {
  'use strict';

  const U = App.util;
  const $ = U.$, $$ = U.$$;

  /** 页面状态 */
  const state = { checked: [], keyword: '', cat: 'all' };

  /* ==========================================================================
   * 一、获取当前收藏列表
   * ========================================================================*/
  function collectedArticles() {
    const ids = App.store.getCollected();
    return ids.map(function (id) { return App.data.getArticle(id); })
      .filter(Boolean)
      .sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
  }

  /* ==========================================================================
   * 二、渲染收藏列表
   * ========================================================================*/
  function renderList() {
    const host = $('#collectList');
    if (!host) return;
    let list = collectedArticles();

    if (state.cat !== 'all') {
      list = list.filter(function (a) { return a.cat === state.cat; });
    }
    if (state.keyword) {
      const kw = state.keyword.toLowerCase();
      list = list.filter(function (a) {
        return a.title.toLowerCase().indexOf(kw) > -1 ||
          a.summary.toLowerCase().indexOf(kw) > -1 ||
          a.tags.join(' ').toLowerCase().indexOf(kw) > -1;
      });
    }

    // 顶部信息
    const total = collectedArticles().length;
    $('#collectCount').textContent = total;
    $('#collectFilterInfo').textContent = state.keyword || state.cat !== 'all'
      ? '当前筛选出 ' + list.length + ' 篇（收藏总数 ' + total + ' 篇）'
      : '共收藏 ' + total + ' 篇文章';

    if (!total) {
      host.innerHTML = '<div class="empty">' +
        '<div class="empty-icon">' + App.icon.get('star', 30) + '</div>' +
        '<h3>收藏夹还是空的</h3>' +
        '<p>在文章详情页点击「收藏」按钮，就能把喜欢的内容存进这里，' +
        '数据保存在本地浏览器，刷新与关闭浏览器都不会丢失。</p>' +
        '<a class="btn btn-primary" href="index.html">去逛逛文章</a></div>';
      $('#batchBar').style.display = 'none';
      return;
    }

    if (!list.length) {
      host.innerHTML = '<div class="empty">' +
        '<div class="empty-icon">' + App.icon.get('search', 28) + '</div>' +
        '<h3>没有符合条件的收藏</h3>' +
        '<p>试试更换关键词或分类筛选条件。</p>' +
        '<button class="btn btn-primary" id="resetCollectFilter">清空筛选</button></div>';
      $('#batchBar').style.display = 'none';
      const rb = $('#resetCollectFilter');
      if (rb) rb.addEventListener('click', function () {
        state.keyword = ''; state.cat = 'all';
        $('#collectSearch').value = '';
        $$('[data-cat]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-cat') === 'all'); });
        renderList();
      });
      return;
    }

    $('#batchBar').style.display = '';
    host.innerHTML = list.map(function (a) {
      const checked = state.checked.indexOf(a.id) > -1;
      return '<div class="article-card card" data-id="' + a.id + '">' +
        '<div class="ac-body">' +
        '<div class="ac-head">' +
        '<label class="checkbox" title="选择此篇">' +
        '<input type="checkbox" data-check="' + a.id + '"' + (checked ? ' checked' : '') + '>' +
        '<span></span></label>' +
        '<h3 class="ac-title"><a href="detail.html?id=' + a.id + '">' + U.escapeHtml(a.title) + '</a></h3>' +
        '</div>' +
        '<p class="ac-summary">' + U.escapeHtml(a.summary) + '</p>' +
        '<div class="ac-tags">' +
        '<span class="chip">' + App.icon.get('layers', 12) + App.data.catName(a.cat) + '</span>' +
        a.tags.map(function (t) { return '<span class="chip">' + U.escapeHtml(t) + '</span>'; }).join('') +
        '</div>' +
        '<div class="ac-footer">' +
        '<span class="ac-stat">' + App.icon.get('clock', 14) + U.formatDate(a.date) + '</span>' +
        '<span class="ac-stat">' + App.icon.get('eye', 14) + U.formatNum(a.views) + '</span>' +
        '<span class="ac-stat">' + App.icon.get('heart', 14) + U.formatNum(a.likes) + '</span>' +
        '<span class="ac-stat">' + App.icon.get('comment', 14) + U.formatNum(a.comments) + '</span>' +
        '<button class="btn btn-sm btn-danger" data-remove="' + a.id + '" style="margin-left:auto">' +
        App.icon.get('trash', 13) + '取消收藏</button>' +
        '</div></div></div>';
    }).join('');
  }

  /* ==========================================================================
   * 三、分类筛选条
   * ========================================================================*/
  function renderCatBar() {
    const host = $('#collectCatBar');
    if (!host) return;
    const cats = App.data.catStats();
    host.innerHTML = '<button class="chip active" data-cat="all">全部分类</button>' +
      cats.map(function (c) {
        return '<button class="chip" data-cat="' + c.key + '">' + U.escapeHtml(c.name) +
          '<span class="chip-num">' + c.count + '</span></button>';
      }).join('');
  }

  /* ==========================================================================
   * 四、交互绑定
   * ========================================================================*/
  function bind() {
    // 搜索
    const search = $('#collectSearch');
    search.addEventListener('input', U.debounce(function () {
      const v = validateKeyword(search.value);
      if (!v.ok) { search.classList.add('invalid'); return; }
      search.classList.remove('invalid');
      state.keyword = search.value.trim();
      renderList();
    }, 220));

    // 分类
    $('#collectCatBar').addEventListener('click', function (e) {
      const chip = e.target.closest('[data-cat]');
      if (!chip) return;
      state.cat = chip.getAttribute('data-cat');
      $$('[data-cat]').forEach(function (b) { b.classList.toggle('active', b === chip); });
      renderList();
    });

    // 列表交互：勾选 / 取消收藏
    const host = $('#collectList');
    host.addEventListener('change', function (e) {
      const box = e.target.closest('[data-check]');
      if (!box) return;
      const id = box.getAttribute('data-check');
      const i = state.checked.indexOf(id);
      if (box.checked && i < 0) state.checked.push(id);
      else if (!box.checked && i > -1) state.checked.splice(i, 1);
      updateBatchBar();
    });

    host.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-remove]');
      if (!btn) return;
      const id = btn.getAttribute('data-remove');
      if (!confirm('确定取消收藏这篇文章吗？')) return;
      App.store.removeCollected([id]);
      const i = state.checked.indexOf(id);
      if (i > -1) state.checked.splice(i, 1);
      App.core.toast('已取消收藏', 'success');
      renderList();
    });

    // 全选 / 取消全选
    $('#checkAll').addEventListener('click', function () {
      const list = collectedArticles();
      const allChecked = state.checked.length >= list.length && list.length > 0;
      state.checked = allChecked ? [] : list.map(function (a) { return a.id; });
      renderList();
    });

    // 批量取消收藏
    $('#batchRemove').addEventListener('click', function () {
      if (!state.checked.length) {
        App.core.toast('请先勾选要取消收藏的文章', 'warn');
        return;
      }
      if (!confirm('确定取消收藏选中的 ' + state.checked.length + ' 篇文章吗？')) return;
      App.store.removeCollected(state.checked);
      App.core.toast('已批量取消 ' + state.checked.length + ' 篇收藏', 'success');
      state.checked = [];
      renderList();
    });
  }

  /** 关键词校验（复用全站校验规则） */
  function validateKeyword(v) {
    return App.core.validate.search(v);
  }

  /** 更新批量操作栏状态 */
  function updateBatchBar() {
    const el = $('#checkedCount');
    if (el) el.textContent = state.checked.length;
    const btn = $('#batchRemove');
    if (btn) btn.disabled = state.checked.length === 0;
  }

  /* ==========================================================================
   * 五、初始化
   * ========================================================================*/
  function init() {
    App.core.initPage('collect');
    renderCatBar();
    bind();
    renderList();
    updateBatchBar();
    App.core.renderStats('#statGrid');

    App.core.progress(45);
    setTimeout(function () { App.core.progress(100); }, 340);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
