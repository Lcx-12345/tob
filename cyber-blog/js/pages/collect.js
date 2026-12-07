/* ============================================================
 * pages/collect.js —— 个人收藏页逻辑
 * 职责：收藏列表渲染、关键词筛选、全选/批量取消收藏、
 *       收藏统计侧栏（容量比例 + 最近收藏时间线）
 * ============================================================ */
(function () {
  'use strict';
  const U = window.CBUtil;
  const D = window.CBData;
  const Store = window.CBStore;

  const state = { keyword: '', selected: new Set() };

  document.addEventListener('DOMContentLoaded', () => {
    window.CBComponents.init({ active: 'collect' });
    window.CBEffects.init();
    window.CBTheme.restore();
    window.CBStats.record();

    render();
    bindToolbar();
    U.bindReveal();
    U.initLazy();
  });

  /** 获取收藏文章列表（按收藏时间倒序） */
  function favList() {
    const favs = Store.getFavs();
    return Object.entries(favs)
      .map(([id, ts]) => ({ a: D.get(id), ts }))
      .filter(x => x.a)
      .sort((x, y) => y.ts - x.ts);
  }

  /* ================= 主渲染 ================= */
  function render() {
    const listEl = document.getElementById('cb-collect-list');
    const emptyEl = document.getElementById('cb-collect-empty');
    let list = favList();

    // 关键词筛选：匹配标题或标签
    const kw = state.keyword.trim().toLowerCase();
    if (kw) {
      list = list.filter(({ a }) =>
        a.title.toLowerCase().includes(kw) ||
        a.tags.some(t => t.toLowerCase().includes(kw)));
    }

    // 统计侧栏
    const total = favList().length;
    document.getElementById('cb-collect-count').textContent = total;
    const ratio = total ? Math.round(total / D.all().length * 100) : 0;
    const bar = document.getElementById('cb-collect-bar');
    requestAnimationFrame(() => { bar.style.width = Math.max(ratio, total ? 6 : 0) + '%'; });
    document.getElementById('cb-recent-favs').innerHTML = total
      ? favList().slice(0, 5).map(({ a, ts }) => `
          <a class="cb-menu-item" href="detail.html?id=${a.id}" style="padding:6px 8px;border-radius:8px" data-sound>
            <span class="cb-ellipsis block">${U.esc(a.title)}</span>
            <span style="color:var(--text-3);font-size:.68rem">⭐ ${U.fmtRelative(ts)}</span>
          </a>`).join('')
      : '<span style="color:var(--text-3)">暂无收藏记录</span>';

    // 空状态
    if (!total) { listEl.innerHTML = ''; emptyEl.style.display = 'block'; return; }
    if (!list.length) {
      listEl.innerHTML = `<div class="cb-card sm:col-span-2"><div class="cb-empty" style="padding:34px">
        <div class="cb-empty-icon">🔍</div>
        <div class="cb-empty-title">没有匹配「${U.esc(state.keyword)}」的收藏</div></div></div>`;
      return;
    }
    emptyEl.style.display = 'none';

    // 渲染卡片（带复选框）
    listEl.innerHTML = list.map(({ a, ts }) => `
      <article class="cb-card cb-card-hover cb-post-card cb-reveal" data-id="${a.id}">
        <div class="cb-post-cover" style="cursor:pointer" data-open="${a.id}">
          <img data-src="${a.cover}" alt="${U.esc(a.title)}" class="cb-lazy">
        </div>
        <div class="cb-post-body">
          <label class="flex items-center gap-2 text-xs cursor-pointer select-none" style="color:var(--text-3)">
            <input type="checkbox" data-check="${a.id}" ${state.selected.has(a.id) ? 'checked' : ''}
              style="accent-color:var(--accent);width:15px;height:15px"> 选择批量操作
            <span class="ml-auto">收藏于 ${U.fmtRelative(ts)}</span>
          </label>
          <h3 class="cb-post-title cb-ellipsis-2" style="font-size:1.02rem;cursor:pointer" data-open="${a.id}">${U.esc(a.title)}</h3>
          <div class="flex flex-wrap gap-1">
            ${a.tags.map(t => `<span class="cb-tag" style="cursor:default;font-size:.66rem;opacity:.75">${U.esc(t)}</span>`).join('')}
          </div>
          <div class="cb-post-meta">
            <span>📅 ${a.publishDate}</span>
            <span>❤️ ${U.fmtNum(D.likes(a))}</span>
            <span>👁 ${U.fmtNum(D.views(a))}</span>
          </div>
          <div class="flex gap-2">
            <button class="cb-btn cb-btn-sm" data-open="${a.id}" data-sound>📖 继续阅读</button>
            <button class="cb-btn cb-btn-sm cb-btn-ghost" data-remove="${a.id}" style="color:var(--text-2)" data-sound="unlike">✕ 取消收藏</button>
          </div>
        </div>
      </article>`).join('');

    U.bindReveal(listEl);
    U.initLazy(listEl);
    syncSelectAll(list);
  }

  /* ================= 工具栏事件 ================= */
  function bindToolbar() {
    const listEl = document.getElementById('cb-collect-list');

    // 筛选输入（防抖）
    document.getElementById('cb-collect-filter').addEventListener('input',
      U.debounce(function () { state.keyword = this.value; render(); }, 200));

    // 列表事件委托：打开 / 单个取消 / 复选
    listEl.addEventListener('click', e => {
      if (e.target.tagName === 'INPUT') return; // 复选框走 change
      const rm = e.target.closest('[data-remove]');
      if (rm) {
        const id = rm.dataset.remove;
        Store.removeFavs([id]);
        state.selected.delete(id);
        render();
        window.CBToast.show('已移出收藏舱');
        return;
      }
      const open = e.target.closest('[data-open]');
      if (open) window.CBComponents.goto('detail.html?id=' + open.dataset.open);
    });
    // 复选框状态
    listEl.addEventListener('change', e => {
      const box = e.target.closest('[data-check]');
      if (!box) return;
      if (box.checked) state.selected.add(box.dataset.check);
      else state.selected.delete(box.dataset.check);
      syncSelectAll();
    });

    // 全选
    document.getElementById('cb-select-all').addEventListener('change', function () {
      const boxes = document.querySelectorAll('#cb-collect-list [data-check]');
      boxes.forEach(b => { b.checked = this.checked; });
      state.selected = new Set(this.checked ? Array.from(boxes).map(b => b.dataset.check) : []);
    });

    // 批量取消收藏
    document.getElementById('cb-batch-remove').addEventListener('click', () => {
      if (!state.selected.size) {
        window.CBAudio.error();
        return window.CBToast.show('请先勾选要移除的文章', 'err');
      }
      // 二次确认弹窗（防误删）
      const mask = U.el('div', { class: 'cb-modal-mask', html: `
        <div class="cb-modal" style="max-width:380px">
          <div class="cb-modal-head"><span>⚠️ 批量操作确认</span><button class="cb-icon-btn" data-close>✕</button></div>
          <div class="cb-modal-body">
            <p style="color:var(--text-2);line-height:1.8">确定取消收藏选中的
              <b style="color:var(--accent-danger)">${state.selected.size}</b> 篇文章吗？<br>
              <span class="text-xs" style="color:var(--text-3)">此操作仅影响本机 LocalStorage 数据。</span></p>
            <div class="flex gap-3 mt-5">
              <button class="cb-btn cb-btn-danger flex-1" data-confirm>确认取消收藏</button>
              <button class="cb-btn cb-btn-ghost flex-1" data-close style="color:var(--text-2)">再想想</button>
            </div>
          </div>
        </div>` });
      document.body.appendChild(mask);
      requestAnimationFrame(() => mask.classList.add('open'));
      mask.addEventListener('click', e => {
        if (e.target === mask || e.target.closest('[data-close]')) {
          mask.classList.remove('open'); setTimeout(() => mask.remove(), 300);
          return;
        }
        if (e.target.closest('[data-confirm]')) {
          Store.removeFavs(Array.from(state.selected));
          window.CBToast.show(`已批量移除 ${state.selected.size} 篇收藏`, 'ok');
          state.selected.clear();
          mask.classList.remove('open');
          setTimeout(() => { mask.remove(); render(); }, 280);
        }
      });
    });
  }

  /** 同步「全选」复选框状态 */
  function syncSelectAll(list) {
    const boxes = document.querySelectorAll('#cb-collect-list [data-check]');
    const all = document.getElementById('cb-select-all');
    if (!boxes.length) { all.checked = false; all.disabled = true; return; }
    all.disabled = false;
    all.checked = Array.from(boxes).every(b => b.checked);
  }
})();
