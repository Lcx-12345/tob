/* ============================================================
 * search.js —— 站内搜索检索系统
 * 能力：多维度检索（标题/正文/标签/作者）、三种匹配模式：
 *       ① 精确检索（完整子串）② 模糊检索（字符子序列）
 *       ③ 简拼匹配（拼音首字母）
 * 交互：输入实时联想下拉 + 关键词高亮标红 + 结果弹窗展示
 * ============================================================ */
(function () {
  'use strict';
  const U = window.CBUtil;
  const RULES = window.CBConfig.rules;

  const Search = {
    /** 绑定导航栏搜索框与联想容器 */
    bind(input, suggest) {
      if (!input) return;
      this.input = input;
      this.suggest = suggest;

      // 输入联想（防抖）
      input.addEventListener('input', U.debounce(() => this.suggestList(input.value.trim()), RULES.searchDebounce));
      // 回车直接打开结果弹窗
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          const kw = input.value.trim();
          if (kw) { this.closeSuggest(); this.openResults(kw); }
        }
        if (e.key === 'Escape') this.closeSuggest();
      });
      // 点击外部收起联想
      document.addEventListener('click', e => {
        if (!e.target.closest('.cb-search-box')) this.closeSuggest();
      });
    },

    /* ============ 匹配核心 ============ */
    /**
     * 判断文章是否命中关键词（三模式任一命中即算）
     * 返回 {hit: bool, field: 'title'|'tag'|'author'|'content', score: 相关度}
     */
    match(article, kw) {
      const kwLow = kw.toLowerCase();
      const kwPY = U.pinyinInitials(kw);
      const title = article.title;
      const author = article.author;
      const tags = article.tags;
      const contentText = this.plainText(article);

      // 权重：标题 > 标签 > 作者 > 正文
      if (title.toLowerCase().includes(kwLow)) return { hit: true, field: 'title', score: 100 };
      if (tags.some(t => t.toLowerCase().includes(kwLow))) return { hit: true, field: 'tag', score: 70 };
      if (author.toLowerCase().includes(kwLow)) return { hit: true, field: 'author', score: 60 };
      if (contentText.toLowerCase().includes(kwLow)) return { hit: true, field: 'content', score: 40 };
      // 简拼匹配（≥2 个字母才启用，避免单字母噪音）
      if (kwPY.length >= 2) {
        if (U.pinyinInitials(title).includes(kwPY)) return { hit: true, field: 'title', score: 90 };
        if (tags.some(t => U.pinyinInitials(t).includes(kwPY))) return { hit: true, field: 'tag', score: 65 };
        // 模糊子序列：k 每个字符按顺序出现在标题中
        if (this.isSubsequence(kwLow, title.toLowerCase())) return { hit: true, field: 'title', score: 30 };
      }
      return { hit: false, score: 0 };
    },
    /** 子序列判断：kw 的字符能否按序出现在 text 中 */
    isSubsequence(kw, text) {
      let i = 0;
      for (const ch of text) {
        if (ch === kw[i]) i++;
        if (i === kw.length) return true;
      }
      return kw.length === 0;
    },
    /** 剥离 HTML 标签得到纯文本（正文检索用，结果缓存） */
    plainText(article) {
      if (article._plain) return article._plain;
      article._plain = article.content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
      return article._plain;
    },
    /** 执行搜索：返回按相关度排序的结果数组 */
    run(kw) {
      const list = window.CBData.all();
      const out = [];
      for (const a of list) {
        const r = this.match(a, kw);
        if (r.hit) out.push({ article: a, score: r.score, field: r.field });
      }
      out.sort((x, y) => y.score - x.score);
      return out;
    },

    /* ============ 联想下拉 ============ */
    suggestList(kw) {
      const box = this.suggest;
      if (!box) return;
      if (!kw) { this.closeSuggest(); return; }
      const results = this.run(kw).slice(0, 6);
      if (!results.length) {
        box.innerHTML = `<div class="cb-suggest-item" style="cursor:default">🔍 未找到与「${U.esc(kw)}」相关的内容</div>`;
      } else {
        box.innerHTML = results.map(r => `
          <div class="cb-suggest-item" data-id="${r.article.id}">
            <span>📄</span>
            <span style="flex:1" class="cb-ellipsis">${U.highlight(r.article.title, kw)}</span>
            <span style="font-size:.7rem;color:var(--text-3)">${r.field === 'title' ? '标题' : r.field === 'tag' ? '标签' : r.field === 'author' ? '作者' : '正文'}</span>
          </div>`).join('');
      }
      box.classList.add('open');
      // 点击联想项跳转
      box.onclick = e => {
        const item = e.target.closest('[data-id]');
        if (item) { this.closeSuggest(); window.CBComponents.goto(`detail.html?id=${item.dataset.id}`); }
      };
    },
    closeSuggest() { if (this.suggest) this.suggest.classList.remove('open'); },

    /* ============ 结果弹窗 ============ */
    openResults(kw) {
      const results = this.run(kw);
      const bodyHtml = results.length
        ? results.map(r => {
            const a = r.article;
            // 摘要中提取关键词上下文片段
            const plain = this.plainText(a);
            const idx = plain.toLowerCase().indexOf(kw.toLowerCase());
            const snippet = idx >= 0
              ? (idx > 24 ? '…' : '') + plain.slice(Math.max(0, idx - 24), idx + 66) + '…'
              : a.summary;
            return `
            <div class="cb-suggest-item" data-id="${a.id}" style="display:block;padding:12px 14px;border-radius:12px;border:1px solid var(--border-1);margin-bottom:10px">
              <div style="font-weight:700;color:var(--text-1);margin-bottom:4px">📄 ${U.highlight(a.title, kw)}</div>
              <div style="font-size:.82rem;color:var(--text-2);line-height:1.6">${U.highlight(snippet, kw)}</div>
              <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                <span class="cb-tag" style="cursor:default">${U.esc(a.category)}</span>
                ${a.tags.map(t => `<span class="cb-tag" style="cursor:default">${U.highlight(t, kw)}</span>`).join('')}
                <span style="margin-left:auto;font-size:.72rem;color:var(--text-3)">👁 ${U.fmtNum ? U.fmtNum(window.CBData.views(a)) : window.CBData.views(a)} · ${U.fmtDate(a.publishTS)}</span>
              </div>
            </div>`;
          }).join('')
        : `<div class="cb-empty">
             <div class="cb-empty-icon">🛰️</div>
             <div class="cb-empty-title">星际漫游未发现信号</div>
             <p style="font-size:.85rem;line-height:1.8">没有找到与「<b style="color:var(--accent)">${U.esc(kw)}</b>」匹配的文章<br>换个关键词试试，或去<a href="tags.html" style="color:var(--accent)">标签云</a>逛逛～</p>
           </div>`;

      const mask = U.el('div', { class: 'cb-modal-mask', html: `
        <div class="cb-modal">
          <div class="cb-modal-head">
            <span>🔎 检索结果 <span style="color:var(--text-3);font-weight:400;font-size:.8rem">共 ${results.length} 条 · 关键词「${U.esc(kw)}」</span></span>
            <button class="cb-icon-btn" data-close>✕</button>
          </div>
          <div class="cb-modal-body">${bodyHtml}</div>
        </div>` });
      document.body.appendChild(mask);
      requestAnimationFrame(() => mask.classList.add('open'));
      mask.addEventListener('click', e => {
        if (e.target === mask || e.target.closest('[data-close]')) {
          mask.classList.remove('open');
          setTimeout(() => mask.remove(), 300);
          return;
        }
        const item = e.target.closest('[data-id]');
        if (item) window.CBComponents.goto(`detail.html?id=${item.dataset.id}`);
      });
      if (window.CBAudio) window.CBAudio.click();
    }
  };

  window.CBSearch = Search;
})();
