/* ============================================================
 * pages/detail.js —— 文章详情页逻辑
 * 职责：文章渲染（代码高亮/复制按钮）、目录生成与滚动高亮、
 *       阅读进度（顶条+侧环）、阅读设置面板、点赞/收藏/分享、
 *       上下篇与关联推荐、评论系统、图片预览、阅读时长统计
 * ============================================================ */
(function () {
  'use strict';
  const U = window.CBUtil;
  const D = window.CBData;
  const Store = window.CBStore;
  const RULES = window.CBConfig.rules;

  const QS = new URLSearchParams(location.search);
  const articleId = QS.get('id');
  const article = articleId ? D.get(articleId) : null;

  /* 非法/缺失 ID：跳转 404 兜底页 */
  if (!article) {
    location.replace('404.html?from=' + encodeURIComponent(location.href));
    return;
  }

  /* 评论展示状态：滚动分批加载 */
  const commentState = { shown: 0, batch: 5, all: [] };

  /* ================= 启动入口 ================= */
  document.addEventListener('DOMContentLoaded', () => {
    window.CBComponents.init({ active: 'articles' });
    window.CBEffects.init();
    window.CBTheme.restore();
    window.CBStats.record();

    // 本地浏览量 +1、写入浏览轨迹（访客行为记录）
    Store.addView(article.id);
    Store.pushHistory({
      id: article.id, title: article.title,
      tag: article.tags[0], time: Date.now()
    });

    renderArticle();        // 正文渲染（含代码高亮）
    renderMeta();           // 头部信息 + 面包屑
    renderLikeFav();        // 点赞/收藏状态
    renderPrevNext();       // 上下篇
    renderRelated();        // 关联推荐
    buildTOC();             // 目录 + 滚动高亮
    initReadingProgress();  // 顶部进度条 + 侧边百分比环
    initReadingSettings();  // 阅读设置面板
    initShareButtons();     // 复制链接/标题
    initComments();         // 评论系统
    initImagePreview();     // 图片全屏预览
    trackReadTime();        // 阅读时长统计
    initMobileReadingPanel();

    U.bindReveal();
    U.initLazy();
    document.title = article.title + ' | NEBULA·星核';
  });

  /* ================= 文章正文渲染 ================= */
  function renderArticle() {
    const box = document.getElementById('cb-art-content');
    let html = article.content;

    // 代码块增强：语言徽标 + 窗口圆点 + 一键复制按钮
    box.innerHTML = html;
    const pres = box.querySelectorAll('pre');
    pres.forEach(pre => {
      const code = pre.querySelector('code');
      if (!code) return;
      // 语法高亮（轻量 token 着色）
      code.innerHTML = U.hlCode(code.textContent);
      // 头部装饰与复制按钮
      const lang = pre.dataset.lang || 'code';
      const bar = document.createElement('div');
      bar.innerHTML =
        '<span class="cb-code-dot"><i></i><i></i><i></i></span>' +
        `<span style="position:absolute;top:12px;left:62px;font-size:.68rem;letter-spacing:1px;color:var(--text-3)">${lang.toUpperCase()}</span>` +
        '<button class="cb-code-copy" data-code-copy>📋 复制代码</button>';
      pre.appendChild(bar);
    });

    // 代码复制事件委托
    box.addEventListener('click', async e => {
      const btn = e.target.closest('[data-code-copy]');
      if (!btn) return;
      const codeText = btn.closest('pre').querySelector('code').innerText;
      const ok = await U.copyText(codeText);
      btn.textContent = ok ? '✅ 已复制' : '❌ 复制失败';
      window.CBToast.show(ok ? '代码已复制到剪贴板' : '复制失败，请手动选择复制', ok ? 'ok' : 'err');
      setTimeout(() => btn.textContent = '📋 复制代码', 1800);
    });
  }

  /* ================= 头部信息渲染 ================= */
  function renderMeta() {
    document.getElementById('cb-breadcrumb').textContent = article.category;
    document.getElementById('cb-art-title').textContent = article.title;
    document.getElementById('cb-art-meta').innerHTML = `
      <span>✍️ <b style="color:var(--text-2)">${U.esc(article.author)}</b></span>
      <span>📅 发布：<b style="color:var(--text-2)">${article.publishDate}</b></span>
      <span>✏️ 更新：<b style="color:var(--text-2)">${article.updateDate}</b></span>
      <span>📂 ${U.esc(article.category)}</span>
      <span>👁 <b id="cb-meta-views" style="color:var(--text-2)">${D.views(article)}</b> 次阅读</span>
      <span>⏱ 预计 ${article.readMinutes} 分钟</span>
      <span>⭐ ${U.fmtNum(D.favs(article))} 人收藏</span>
      <span>${article.tags.map(t => `<a class="cb-tag" href="tags.html?tag=${encodeURIComponent(t)}" data-sound>#${U.esc(t)}</a>`).join(' ')}</span>`;
  }

  /* ================= 点赞 / 收藏 ================= */
  function renderLikeFav() {
    const likeBtn = document.getElementById('cb-like-btn');
    const favBtn = document.getElementById('cb-fav-btn');
    const likeNum = document.getElementById('cb-like-num');
    const favNum = document.getElementById('cb-fav-num');

    const syncLike = (anim) => {
      const liked = Store.isLiked(article.id);
      likeBtn.innerHTML = `${liked ? '❤️ 已点赞' : '🤍 点赞'} <b id="cb-like-num">${D.likes(article)}</b>`;
      likeBtn.classList.toggle('cb-btn-ghost', !liked);
      if (anim) { likeBtn.classList.remove('cb-anim-heart'); void likeBtn.offsetWidth; likeBtn.classList.add('cb-anim-heart'); }
    };
    const syncFav = () => {
      const faved = Store.isFaved(article.id);
      favBtn.innerHTML = `${faved ? '⭐ 已收藏' : '☆ 收藏'} <b id="cb-fav-num">${D.favs(article)}</b>`;
      favBtn.classList.toggle('cb-btn-ghost', !faved);
    };
    syncLike(false); syncFav();

    likeBtn.addEventListener('click', () => {
      if (!Store.checkCooldown('dlike_' + article.id, RULES.likeCooldown)) return;
      const liked = Store.toggleLike(article.id);
      likeBtn.dataset.sound = liked ? 'like' : 'unlike';
      syncLike(true);
      window.CBToast.show(liked ? '感谢点赞！作者收到了你的光波 👍' : '已取消点赞');
    });
    favBtn.addEventListener('click', () => {
      const faved = Store.toggleFav(article.id);
      favBtn.dataset.sound = faved ? 'like' : 'unlike';
      syncFav();
      window.CBToast.show(faved ? '已加入收藏，可在「个人收藏」页查看' : '已取消收藏');
    });
  }

  /* ================= 分享按钮 ================= */
  function initShareButtons() {
    const link = location.origin === 'null'
      ? location.href   // file:// 协议直接用完整地址
      : location.href;
    document.getElementById('cb-share-btn').addEventListener('click', async () => {
      const ok = await U.copyText(link);
      window.CBToast.show(ok ? '🔗 文章链接已复制，快去分享吧！' : '复制失败，请手动复制地址栏', ok ? 'ok' : 'err');
    });
    document.getElementById('cb-cite-btn').addEventListener('click', async () => {
      const ok = await U.copyText(`【${article.title}】 — ${article.author} · ${link}`);
      window.CBToast.show(ok ? '标题引用已复制' : '复制失败', ok ? 'ok' : 'err');
    });
  }

  /* ================= 上一篇 / 下一篇 ================= */
  function renderPrevNext() {
    const all = D.all().sort((x, y) => x.publishTS - y.publishTS); // 按发布时间排序
    const idx = all.findIndex(a => a.id === article.id);
    const prev = all[idx - 1];
    const next = all[idx + 1];
    const box = document.getElementById('cb-prev-next');
    const cell = (a, dir) => a ? `
      <a class="cb-card cb-card-hover p-4 block" href="detail.html?id=${a.id}" data-sound>
        <p class="text-xs mb-1" style="color:var(--text-3)">${dir === 'prev' ? '⬅️ 上一篇' : '下一篇 ➡️'}</p>
        <p class="font-bold cb-ellipsis-2 text-sm mb-1">${U.esc(a.title)}</p>
        <p class="text-xs cb-ellipsis-2" style="color:var(--text-3)">${U.esc(a.summary)}</p>
      </a>`
      : `<div class="cb-card p-4 opacity-40"><p class="text-xs mb-1" style="color:var(--text-3)">${dir === 'prev' ? '⬅️ 上一篇' : '下一篇 ➡️'}</p><p class="text-sm">已经到达${dir === 'prev' ? '时间线起点' : '最新一端'} 🛰️</p></div>`;
    box.innerHTML = cell(prev, 'prev') + cell(next, 'next');
  }

  /* ================= 关联推荐 ================= */
  function renderRelated() {
    const list = D.related(article.id, 3);
    document.getElementById('cb-related').innerHTML = list.map(a => `
      <a class="cb-card cb-card-hover p-4 block" href="detail.html?id=${a.id}" data-sound>
        <img data-src="${a.cover}" alt="${U.esc(a.title)}" class="cb-lazy rounded-lg mb-2" style="aspect-ratio:16/8;object-fit:cover;width:100%">
        <p class="text-sm font-bold cb-ellipsis-2">${U.esc(a.title)}</p>
        <p class="text-xs mt-1" style="color:var(--text-3)">❤️ ${U.fmtNum(D.likes(a))} · 👁 ${U.fmtNum(D.views(a))}</p>
      </a>`).join('');
  }

  /* ================= 目录生成 + 滚动高亮 ================= */
  function buildTOC() {
    const box = document.getElementById('cb-art-content');
    const toc = document.getElementById('cb-toc');
    const heads = box.querySelectorAll('h2, h3');
    if (!heads.length) { toc.innerHTML = '<p class="text-xs" style="color:var(--text-3)">本文暂无章节结构</p>'; return; }

    // 为标题注入锚点 id，并生成目录项
    heads.forEach((h, i) => {
      h.id = 'h-' + i;
      toc.insertAdjacentHTML('beforeend',
        `<a class="cb-toc-item ${h.tagName === 'H3' ? 'lv3' : ''}" href="#h-${i}" data-target="h-${i}" data-sound>${U.esc(h.textContent)}</a>`);
    });

    // 点击目录：精准锚点滚动
    toc.addEventListener('click', e => {
      e.preventDefault();
      const item = e.target.closest('[data-target]');
      if (!item) return;
      const target = document.getElementById(item.dataset.target);
      if (target) window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 84, behavior: 'smooth' });
    });

    // 滚动监听：高亮当前章节（IntersectionObserver 实现）
    const links = {}; toc.querySelectorAll('[data-target]').forEach(l => links[l.dataset.target] = l);
    const spy = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          toc.querySelectorAll('.active').forEach(n => n.classList.remove('active'));
          const link = links[en.target.id];
          if (link) {
            link.classList.add('active');
            // 目录过长时让激活项保持可见
            const tr = link.getBoundingClientRect();
            const pr = toc.getBoundingClientRect();
            if (tr.top < pr.top || tr.bottom > pr.bottom) link.scrollIntoView({ block: 'nearest' });
          }
        }
      });
    }, { rootMargin: '-90px 0px -65% 0px' });
    heads.forEach(h => spy.observe(h));
  }

  /* ================= 阅读进度：顶部条 + 侧边百分比环 ================= */
  function initReadingProgress() {
    // 动态注入顶部阅读进度条（复用 .cb-progress 样式，但改为随滚动）
    const bar = document.createElement('div');
    bar.className = 'cb-progress';
    bar.style.width = '0%';
    bar.style.transition = 'width .12s linear';
    document.body.appendChild(bar);

    const ring = document.getElementById('cb-ring-bar');
    const pct = document.getElementById('cb-ring-pct');
    const LEN = 2 * Math.PI * 22; // 环周长

    const update = U.throttle(() => {
      const total = document.documentElement.scrollHeight - innerHeight;
      const p = Math.min(100, Math.round((scrollY / (total || 1)) * 100));
      bar.style.width = p + '%';
      ring.style.strokeDashoffset = LEN * (1 - p / 100);
      pct.textContent = p + '%';
      if (p >= 100) bar.classList.add('done');
    }, 80);
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ================= 阅读设置面板（字号/行距/字间距/亮度） ================= */
  function initReadingSettings() {
    const art = document.querySelector('.cb-article');
    const S = () => Store.getSettings();
    const inputs = {
      font: document.getElementById('rd-font'),
      line: document.getElementById('rd-line'),
      space: document.getElementById('rd-space'),
      light: document.getElementById('rd-light')
    };
    // 初始化：读取持久化的阅读偏好
    const s = S();
    inputs.font.value = s.artFontSize;
    inputs.line.value = s.artLineHeight;
    inputs.space.value = s.artLetterSpacing;
    inputs.light.value = s.artBrightness;
    apply();

    function apply() {
      art.style.setProperty('--art-font-size', inputs.font.value / 100 + 'rem');
      art.style.setProperty('--art-line-height', inputs.line.value / 100);
      art.style.setProperty('--art-letter-spacing', inputs.space.value / 100 + 'em');
      // 亮度：对主内容卡片做滤镜（夜间护眼=降低亮度）
      const card = document.querySelector('.cb-page-main');
      card.style.filter = `brightness(${inputs.light.value / 100})`;
      Store.patchSettings({
        artFontSize: +inputs.font.value,
        artLineHeight: +inputs.line.value,
        artLetterSpacing: +inputs.space.value,
        artBrightness: +inputs.light.value
      });
    }
    Object.values(inputs).forEach(inp => inp.addEventListener('input', U.debounce(apply, 60)));
    document.getElementById('rd-reset').addEventListener('click', () => {
      inputs.font.value = 100; inputs.line.value = 190; inputs.space.value = 2; inputs.light.value = 100;
      apply();
      window.CBToast.show('阅读设置已恢复默认', 'ok');
    });
  }

  /** 移动端阅读设置：点击后以弹窗形式呈现同一组控件 */
  function initMobileReadingPanel() {
    const btn = document.getElementById('cb-reading-mobile');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const mask = U.el('div', { class: 'cb-modal-mask', html: `
        <div class="cb-modal" style="max-width:420px">
          <div class="cb-modal-head"><span>🎛️ 阅读设置</span><button class="cb-icon-btn" data-close>✕</button></div>
          <div class="cb-modal-body">
            <p class="text-xs mb-3" style="color:var(--text-3)">拖动滑杆实时调节，窄屏同样支持全部阅读参数。</p>
            <p class="text-xs" style="color:var(--text-3)">👉 请使用右侧 / 底部的滑杆控件（与桌面端面板实时联动）。</p>
          </div>
        </div>`});
      // 简化实现：移动端直接滚动到设置面板并临时显示
      const panel = document.querySelector('.xl\\:sticky');
      panel && panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      mask.classList.add('open');
      setTimeout(() => mask.remove(), 1800);
    });
  }

  /* ================= 评论系统 ================= */
  function initComments() {
    const listBox = document.getElementById('cb-comment-list');
    const nameInput = document.getElementById('cb-comment-name');
    const textInput = document.getElementById('cb-comment-text');
    const countTip = document.getElementById('cb-comment-count');
    const submitBtn = document.getElementById('cb-comment-submit');
    const moreBtn = document.getElementById('cb-comment-more');
    const emptyBox = document.getElementById('cb-comment-empty');

    // 记住上次使用的昵称（本地留存操作逻辑）
    const savedName = localStorage.getItem('cb_last_name');
    if (savedName) nameInput.value = savedName;

    /* 字数统计与上限拦截 */
    textInput.addEventListener('input', () => {
      const len = textInput.value.length;
      countTip.textContent = len + '/' + RULES.commentMaxLen;
      countTip.style.color = len > RULES.commentMaxLen ? 'var(--accent-danger)' : 'var(--text-3)';
    });

    /* 组装全部评论：种子演示评论 + 本地真实评论（按时间倒序） */
    function loadAll() {
      const seeds = D.seedCommentOf(article);
      const local = Store.getComments(article.id);
      // 本地评论在前（最新交互优先），种子评论随后
      commentState.all = local.concat(seeds).sort((x, y) => y.time - x.time);
      commentState.shown = 0;
      listBox.innerHTML = '';
      appendBatch();
    }

    /* 分批渲染（滚动加载的按钮式实现：每次 +batch 条） */
    function appendBatch() {
      const next = commentState.all.slice(commentState.shown, commentState.shown + commentState.batch);
      next.forEach(c => listBox.appendChild(commentNode(c)));
      commentState.shown += next.length;
      document.getElementById('cb-comment-total').textContent = `共 ${commentState.all.length} 条`;
      emptyBox.style.display = commentState.all.length ? 'none' : 'flex';
      moreBtn.style.display = commentState.shown < commentState.all.length ? 'inline-flex' : 'none';
    }
    moreBtn.addEventListener('click', appendBatch);

    /* 生成单条评论 DOM */
    function commentNode(c) {
      const avatarSeed = encodeURIComponent(c.name);
      const node = U.el('div', { class: 'cb-comment' });
      node.innerHTML = `
        <img class="cb-comment-avatar" alt="${U.esc(c.name)}"
          src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 60'%3E%3Ccircle cx='30' cy='30' r='30' fill='%230a1830'/%3E%3Ccircle cx='30' cy='24' r='11' fill='%2300e5ff' opacity='.9'/%3E%3Cellipse cx='30' cy='52' rx='17' ry='12' fill='%23b44dff' opacity='.85'/%3E%3Ccircle cx='30' cy='30' r='28' fill='none' stroke='hsl(${((c.name.length * 37) % 360)},80%,60%)' stroke-width='2'/%3E%3C/svg%3E">
        <div class="cb-comment-main">
          <div class="cb-comment-head">
            <span class="cb-comment-name">${U.esc(c.name)}</span>
            <span class="cb-comment-time">${U.fmtTime(c.time)}</span>
            ${c.seed ? '<span class="cb-tag" style="cursor:default;font-size:.62rem;padding:1px 7px">演示</span>' : ''}
            ${c.seed ? '' : '<button class="cb-comment-del" data-del="' + c.id + '">🗑 删除</button>'}
          </div>
          <div class="cb-comment-content">${U.esc(c.text)}</div>
        </div>`;
      // 删除自己的评论（种子演示评论不允许删除）
      node.querySelector('[data-del]')?.addEventListener('click', () => {
        Store.removeComment(article.id, c.id);
        loadAll();
        window.CBToast.show('评论已删除', 'ok');
      });
      return node;
    }

    /* 提交评论：格式校验 + 防刷屏 */
    submitBtn.addEventListener('click', () => {
      const name = nameInput.value.trim();
      const text = textInput.value.trim();

      // 昵称校验
      if (name.length < RULES.nameMinLen || name.length > RULES.nameMaxLen) {
        nameInput.classList.add('error');
        setTimeout(() => nameInput.classList.remove('error'), 500);
        window.CBAudio.error();
        return window.CBToast.show(`昵称需为 ${RULES.nameMinLen}~${RULES.nameMaxLen} 个字符`, 'err');
      }
      // 内容校验：长度 + 空白
      if (text.length < RULES.commentMinLen) {
        textInput.classList.add('error');
        setTimeout(() => textInput.classList.remove('error'), 500);
        window.CBAudio.error();
        return window.CBToast.show(`评论至少 ${RULES.commentMinLen} 个字符，请勿发布空白内容`, 'err');
      }
      if (text.length > RULES.commentMaxLen) {
        window.CBAudio.error();
        return window.CBToast.show(`评论不能超过 ${RULES.commentMaxLen} 字`, 'err');
      }
      // 违规字符拦截（演示规则：拦截 <script> 注入意图）
      if (/<script/i.test(text)) {
        window.CBAudio.error();
        return window.CBToast.show('检测到违规字符，请文明发言', 'err');
      }
      // 防刷屏：30 秒冷却
      if (!Store.checkCooldown('comment', RULES.commentCooldown)) {
        window.CBAudio.error();
        return window.CBToast.show('发送太频繁啦，30 秒后再试～', 'err');
      }

      const comment = {
        id: U.uid(),
        name,
        text,
        time: Date.now(),
        page: location.pathname // 记录来源页
      };
      Store.addComment(article.id, comment);
      localStorage.setItem('cb_last_name', name); // 昵称本地留存
      textInput.value = '';
      countTip.textContent = '0/' + RULES.commentMaxLen;
      loadAll();
      window.CBToast.show('🚀 评论发射成功！', 'ok');
      // 滚动到新评论位置
      listBox.firstElementChild?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    loadAll();
  }

  /* ================= 图片全屏预览（拖拽 + 滚轮缩放） ================= */
  function initImagePreview() {
    const layer = U.el('div', { class: 'cb-img-preview', html: `
      <button class="cb-preview-close">✕</button>
      <img alt="预览图片" draggable="false">
      <span class="cb-preview-tip">拖拽移动 · 滚轮缩放 · 点击空白或 ✕ 关闭</span>` });
    document.body.appendChild(layer);
    const img = layer.querySelector('img');
    let scale = 1, tx = 0, ty = 0, dragging = false, sx = 0, sy = 0;

    // 点击文章内图片打开预览
    document.getElementById('cb-art-content').addEventListener('click', e => {
      if (e.target.tagName !== 'IMG') return;
      img.src = e.target.src;
      scale = 1; tx = 0; ty = 0;
      img.style.transform = '';
      layer.classList.add('open');
      window.CBAudio.click();
    });
    // 关闭
    const close = () => layer.classList.remove('open');
    layer.addEventListener('click', e => {
      if (e.target === layer || e.target.closest('.cb-preview-close')) close();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

    // 拖拽移动
    layer.addEventListener('pointerdown', e => {
      if (e.target !== img) return;
      dragging = true; sx = e.clientX - tx; sy = e.clientY - ty;
      layer.style.cursor = 'grabbing';
      e.preventDefault();
    });
    window.addEventListener('pointermove', e => {
      if (!dragging) return;
      tx = e.clientX - sx; ty = e.clientY - sy;
      img.style.transform = `translate(${tx}px,${ty}px) scale(${scale})`;
    });
    window.addEventListener('pointerup', () => { dragging = false; layer.style.cursor = 'grab'; });

    // 滚轮缩放（限制 0.4~4 倍）
    layer.addEventListener('wheel', e => {
      e.preventDefault();
      scale = Math.min(4, Math.max(0.4, scale * (e.deltaY < 0 ? 1.12 : 0.89)));
      img.style.transform = `translate(${tx}px,${ty}px) scale(${scale})`;
    }, { passive: false });
  }

  /* ================= 单次阅读时长统计 ================= */
  function trackReadTime() {
    let seconds = 0;
    // 每 5 秒累计一次，仅当页面处于前台
    const timer = setInterval(() => {
      if (document.hidden) return;
      seconds += 5;
      // 每 30 秒落盘一次，避免频繁写入
      if (seconds % 30 === 0) Store.addReadTime(article.id, 30);
    }, 5000);
    // 离开页面前把不足 30 秒的余数写入
    window.addEventListener('pagehide', () => {
      clearInterval(timer);
      if (seconds % 30 !== 0) Store.addReadTime(article.id, seconds % 30);
    });
  }
})();
