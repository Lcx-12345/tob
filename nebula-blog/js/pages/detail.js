/* ============================================================================
 *  NEBULA BLOG · 文章详情页逻辑 detail.js
 * ----------------------------------------------------------------------------
 *  职责：
 *    1. 读取 URL 参数渲染文章头部、正文、统计信息
 *    2. 生成悬浮目录（锚点跳转 + 滚动高亮）
 *    3. 阅读设置面板（字号 / 行距 / 字距 / 亮度 / 护眼模式）
 *    4. 点赞、收藏、复制链接（带冷却与音效反馈）
 *    5. 上一篇 / 下一篇 + 关联推荐
 *    6. 全功能评论系统（滚动加载、校验、删除）
 *    7. 阅读时长统计与顶部阅读进度
 *  依赖：config.js / data.js / store.js / effects.js / core.js
 * ==========================================================================*/
(function () {
  'use strict';

  const U = App.util;
  const $ = U.$, $$ = U.$$;

  /** 当前文章 */
  let art = null;
  /** 已渲染的评论数量（用于滚动加载） */
  let commentShown = 0;

  /* ==========================================================================
   * 一、渲染文章头部
   * ========================================================================*/
  function renderHeader() {
    const author = App.data.authorOf(art.author);
    const catName = App.data.catName(art.cat);
    const hue = author.hue;
    const liked = App.store.getLiked().indexOf(art.id) > -1;
    const collected = App.store.getCollected().indexOf(art.id) > -1;
    const readSec = App.store.getViewCount()[art.id] || 0;

    $('#detailTitle').textContent = art.title;
    $('#detailMeta').innerHTML =
      '<span class="dm">' + App.icon.get('calendar', 14) + '发布于 ' + U.formatDate(art.date) + '</span>' +
      '<span class="dm">' + App.icon.get('refresh', 14) + '更新于 ' + U.formatDate(art.updated) + '</span>' +
      '<span class="dm">' + App.icon.get('layers', 14) + catName + '</span>' +
      '<span class="dm">' + App.icon.get('users', 14) + U.escapeHtml(author.name) + ' · ' + U.escapeHtml(author.role) + '</span>' +
      '<span class="dm">' + App.icon.get('eye', 14) + U.formatNum(art.views) + ' 阅读</span>' +
      '<span class="dm">' + App.icon.get('clock', 14) + '累计阅读 ' + (readSec ? Math.round(readSec / 60) + ' 分钟' : '本次') + '</span>';

    $('#detailTags').innerHTML = a_tagsHtml();
    $('#detailAuthor').innerHTML =
      '<span class="ac-avatar" style="width:34px;height:34px;font-size:14px;background:linear-gradient(135deg,hsl(' +
      hue + ' 80% 55%),hsl(' + ((hue + 50) % 360) + ' 75% 45%))">' + U.escapeHtml(author.initial) + '</span>' +
      '<div><div style="font-weight:600">' + U.escapeHtml(author.name) + '</div>' +
      '<div style="font-size:11.5px;color:var(--text-3)">' + U.escapeHtml(author.role) + '</div></div>';

    // 点赞 / 收藏按钮初始状态
    const likeBtn = $('#likeBtn');
    likeBtn.classList.toggle('on', liked);
    likeBtn.querySelector('.act-count').textContent = U.formatNum(art.likes + (liked ? 1 : 0));
    const collectBtn = $('#collectBtn');
    collectBtn.classList.toggle('on', collected);
    collectBtn.querySelector('.act-count').textContent = U.formatNum(art.collects + (collected ? 1 : 0));
  }

  /** 标签 HTML */
  function a_tagsHtml() {
    return '<span class="chip">' + App.icon.get('layers', 12) + App.data.catName(art.cat) + '</span>' +
      art.tags.map(function (t) {
        return '<a class="chip" href="tags.html?tag=' + encodeURIComponent(t) + '">' + U.escapeHtml(t) + '</a>';
      }).join('');
  }

  /* ==========================================================================
   * 二、渲染正文
   * ========================================================================*/
  function renderBody() {
    const html = App.data.buildBody(art);
    const reader = $('#prose');
    reader.innerHTML = html;
    // 代码高亮 + 复制 + 图片灯箱 + 懒加载
    App.core.enhanceCodeBlocks(reader);
    App.core.bindLightbox(reader);
    // 目录
    buildToc();
    // 记录浏览历史
    App.store.pushHistory(art.id, art.title);
  }

  /* ==========================================================================
   * 三、目录导航（自动抓取 h2/h3 生成）
   * ========================================================================*/
  function buildToc() {
    const heads = $$('#prose h2, #prose h3');
    const toc = $('#tocList');
    if (!toc) return;
    if (!heads.length) { toc.innerHTML = '<p style="font-size:12px;color:var(--text-3)">本文暂无小节标题</p>'; return; }

    toc.innerHTML = heads.map(function (h, i) {
      if (!h.id) h.id = 'sec-' + (i + 1);
      const lv = h.tagName === 'H3' ? ' lv3' : '';
      return '<a class="toc-item' + lv + '" href="#' + h.id + '" data-target="' + h.id + '">' +
        U.escapeHtml(h.textContent) + '</a>';
    }).join('');

    // 滚动高亮当前章节
    const items = $$('.toc-item', toc);
    const onScroll = U.throttle(function () {
      let current = items[0];
      heads.forEach(function (h, i) {
        if (h.getBoundingClientRect().top <= 140) current = items[i];
      });
      items.forEach(function (it) { it.classList.toggle('active', it === current); });
    }, 120);
    window.addEventListener('scroll', onScroll, { passive: true });

    // 点击平滑跳转
    toc.addEventListener('click', function (e) {
      const item = e.target.closest('.toc-item');
      if (!item) return;
      e.preventDefault();
      const target = document.getElementById(item.getAttribute('data-target'));
      if (!target) return;
      const y = target.getBoundingClientRect().top + window.pageYOffset - 96;
      window.scrollTo({ top: y, behavior: 'smooth' });
    });
  }

  /* ==========================================================================
   * 四、阅读设置面板（侧边）
   * ========================================================================*/
  function renderReadSetting() {
    const cur = App.store.getReadSetting();
    const box = $('#readSetting');
    if (!box) return;
    box.innerHTML =
      '<div class="panel-title"><span class="pt-line"></span>阅读设置</div>' +
      '<div class="rs-row"><span class="rs-label">字号</span><span class="rs-val" id="rsSize">' + cur.fontSize + 'px</span></div>' +
      '<input class="range rs-range" type="range" id="rsRSize" min="13" max="24" step="1" value="' + cur.fontSize + '">' +
      '<div class="rs-row"><span class="rs-label">行距</span><span class="rs-val" id="rsLine">' + cur.lineHeight.toFixed(1) + '</span></div>' +
      '<input class="range rs-range" type="range" id="rsRLine" min="1.4" max="2.6" step="0.1" value="' + cur.lineHeight + '">' +
      '<div class="rs-row"><span class="rs-label">字距</span><span class="rs-val" id="rsLetter">' + cur.letterSpace.toFixed(2) + 'em</span></div>' +
      '<input class="range rs-range" type="range" id="rsRLetter" min="0" max="0.16" step="0.01" value="' + cur.letterSpace + '">' +
      '<div class="rs-row"><span class="rs-label">亮度</span><span class="rs-val" id="rsBright">' + Math.round(cur.brightness * 100) + '%</span></div>' +
      '<input class="range rs-range" type="range" id="rsRBright" min="0.6" max="1.3" step="0.05" value="' + cur.brightness + '">' +
      '<label class="switch" style="margin-top:14px;width:100%;justify-content:space-between">' +
      '<span class="rs-label">夜间护眼模式</span>' +
      '<input type="checkbox" id="rsEye"' + (cur.eyeCare ? ' checked' : '') + '><span class="switch-track"></span></label>';

    const rSize = $('#rsRSize'), rLine = $('#rsRLine'), rLetter = $('#rsRLetter'), rBright = $('#rsRBright');
    const reader = $('#reader');

    /** 同步设置到 CSS 变量与本地存储 */
    function sync() {
      const s = {
        fontSize: +rSize.value,
        lineHeight: +rLine.value,
        letterSpace: +rLetter.value,
        brightness: +rBright.value,
        eyeCare: $('#rsEye').checked,
      };
      const root = document.documentElement;
      root.style.setProperty('--reader-font-size', s.fontSize + 'px');
      root.style.setProperty('--reader-line-height', s.lineHeight);
      root.style.setProperty('--reader-letter-spacing', s.letterSpace + 'em');
      root.style.setProperty('--reader-brightness', s.brightness);
      reader.classList.toggle('eye-care', s.eyeCare);
      App.store.setReadSetting(s);
      $('#rsSize').textContent = s.fontSize + 'px';
      $('#rsLine').textContent = s.lineHeight.toFixed(1);
      $('#rsLetter').textContent = s.letterSpace.toFixed(2) + 'em';
      $('#rsBright').textContent = Math.round(s.brightness * 100) + '%';
    }

    [rSize, rLine, rLetter, rBright].forEach(function (r) { r.addEventListener('input', sync); });
    $('#rsEye').addEventListener('change', sync);
    sync();
  }

  /* ==========================================================================
   * 五、点赞 / 收藏 / 复制链接
   * ========================================================================*/
  function bindActions() {
    // 点赞
    $('#likeBtn').addEventListener('click', function () {
      const left = App.store.cooldownLeft('like', art.id, App.cfg.biz.likeCooldown);
      if (left > 0) {
        App.core.toast('操作过于频繁，请稍后再试', 'warn');
        return;
      }
      App.store.markCooldown('like', art.id);
      const now = App.store.toggleLike(art.id);
      const btn = $('#likeBtn');
      btn.classList.toggle('on', now);
      btn.querySelector('.act-count').textContent = U.formatNum(art.likes + (now ? 1 : 0));
      btn.classList.remove('heart-beat');
      void btn.offsetWidth; // 强制重排以重放动画
      btn.classList.add('heart-beat');
      if (now) {
        App.fx.Sound.play('like');
        App.core.toast('已点赞，感谢支持', 'success');
      } else {
        App.core.toast('已取消点赞', 'info');
      }
      U.vibrate(14);
    });

    // 收藏
    $('#collectBtn').addEventListener('click', function () {
      const left = App.store.cooldownLeft('collect', art.id, App.cfg.biz.likeCooldown);
      if (left > 0) {
        App.core.toast('操作过于频繁，请稍后再试', 'warn');
        return;
      }
      App.store.markCooldown('collect', art.id);
      const now = App.store.toggleCollect(art.id);
      const btn = $('#collectBtn');
      btn.classList.toggle('on', now);
      btn.querySelector('.act-count').textContent = U.formatNum(art.collects + (now ? 1 : 0));
      if (now) {
        App.fx.Sound.play('collect');
        App.core.toast('已加入收藏，可在收藏页统一管理', 'success');
      } else {
        App.core.toast('已取消收藏', 'info');
      }
      U.vibrate(12);
    });

    // 复制链接
    $('#shareBtn').addEventListener('click', function () {
      const url = location.href;
      U.copyText(url).then(function (ok) {
        if (ok) {
          App.core.toast('文章链接已复制，快去分享吧', 'success');
          App.fx.Sound.play('success');
        } else {
          App.core.toast('复制失败，请手动复制地址栏链接', 'error');
        }
      });
    });
  }

  /* ==========================================================================
   * 六、上一篇 / 下一篇 + 关联推荐
   * ========================================================================*/
  function renderAdjacent() {
    const list = App.data.articles.slice().sort(function (x, y) { return new Date(y.date) - new Date(x.date); });
    const idx = list.findIndex(function (a) { return a.id === art.id; });
    const prev = idx > 0 ? list[idx - 1] : null;      // 上一篇（更新的）
    const next = idx < list.length - 1 ? list[idx + 1] : null; // 下一篇（更早的）

    const host = $('#adjNav');
    if (host) {
      host.innerHTML =
        (prev ? adjCard(prev, '上一篇 · 更新') : '<div></div>') +
        (next ? adjCard(next, '下一篇 · 更早') : '<div></div>');
    }

    // 关联推荐：按共同标签数量排序
    const related = App.data.articles.filter(function (a) { return a.id !== art.id; })
      .map(function (a) {
        const common = a.tags.filter(function (t) { return art.tags.indexOf(t) > -1; }).length;
        return { a: a, common: common };
      })
      .filter(function (x) { return x.common > 0; })
      .sort(function (x, y) { return y.common - x.common || y.a.likes - x.a.likes; })
      .slice(0, 4)
      .map(function (x) { return x.a; });

    const rel = $('#relatedGrid');
    if (rel) {
      if (!related.length) {
        rel.innerHTML = '<p style="color:var(--text-3);font-size:13px">暂无关联推荐</p>';
      } else {
        rel.innerHTML = related.map(function (a) {
          return '<a class="card" href="detail.html?id=' + a.id + '" style="padding:16px;display:block">' +
            '<h4 style="font-size:14.5px;margin-bottom:8px;line-height:1.5">' + U.escapeHtml(a.title) + '</h4>' +
            '<p style="font-size:12.5px;color:var(--text-3);line-height:1.7;margin-bottom:10px">' +
            U.escapeHtml(a.summary.slice(0, 58)) + '…</p>' +
            '<div class="ac-footer" style="font-size:11.5px">' +
            '<span class="ac-stat">' + App.icon.get('eye', 13) + U.formatNum(a.views) + '</span>' +
            '<span class="ac-stat">' + App.icon.get('heart', 13) + U.formatNum(a.likes) + '</span>' +
            '<span class="ac-stat">' + App.icon.get('clock', 13) + U.formatDate(a.date) + '</span>' +
            '</div></a>';
        }).join('');
      }
    }
  }

  /** 生成上一篇/下一篇卡片 HTML */
  function adjCard(a, label) {
    return '<a class="adj-card card" href="detail.html?id=' + a.id + '">' +
      '<div class="adj-label">' + label + '</div>' +
      '<div class="adj-title">' + U.escapeHtml(a.title) + '</div>' +
      '<div class="adj-sub">' + App.icon.get('clock', 12) + ' ' + U.formatDate(a.date) + ' · ' +
      App.icon.get('eye', 12) + ' ' + U.formatNum(a.views) + ' 阅读</div></a>';
  }

  /* ==========================================================================
   * 七、评论系统
   * ========================================================================*/
  function renderCommentForm() {
    const nickInput = $('#commentNick');
    const saved = App.store.getNickname();
    if (saved) nickInput.value = saved;

    $('#commentForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const nick = nickInput.value.trim();
      const text = $('#commentText').value.trim();

      // 冷却检测：防止短时间内重复刷屏
      const left = App.store.cooldownLeft('comment', art.id, App.cfg.biz.commentCooldown);
      if (left > 0) {
        App.core.toast('提交过于频繁，请 ' + Math.ceil(left / 1000) + ' 秒后再试', 'warn');
        return;
      }
      // 表单校验
      const vn = App.core.validate.nick(nick);
      if (!vn.ok) { App.core.toast(vn.msg, 'error'); nickInput.classList.add('invalid'); return; }
      nickInput.classList.remove('invalid');
      const vt = App.core.validate.comment(text);
      if (!vt.ok) { App.core.toast(vt.msg, 'error'); $('#commentText').classList.add('invalid'); return; }
      $('#commentText').classList.remove('invalid');

      App.store.markCooldown('comment', art.id);
      App.store.addComment(art.id, { nick: nick, text: text, time: Date.now() });
      App.store.setNickname(nick);
      $('#commentText').value = '';
      commentShown = 0;
      renderComments(true);
      App.core.toast('评论发表成功', 'success');
      App.fx.Sound.play('comment');
      U.vibrate(16);
    });
  }

  /** 渲染评论列表（scroll 加载更多） */
  function renderComments(reset) {
    const host = $('#commentList');
    if (!host) return;
    const all = App.store.getComments(art.id);
    const size = App.cfg.biz.commentPageSize;

    if (reset || commentShown === 0) commentShown = Math.min(size, all.length);
    else commentShown = Math.min(commentShown + size, all.length);

    if (!all.length) {
      host.innerHTML = '<div class="empty" style="padding:26px 12px">' +
        '<div class="empty-icon">' + App.icon.get('chat', 26) + '</div>' +
        '<h3>还没有人评论</h3>' +
        '<p>来做第一个留言的人吧，你的想法也许正是别人想看到的。</p></div>';
      $('#commentMore').style.display = 'none';
      $('#commentCount').textContent = '0';
      return;
    }

    $('#commentCount').textContent = all.length;
    const slice = all.slice(0, commentShown);
    host.innerHTML = slice.map(function (c) {
      const hue = (c.nick.charCodeAt(0) * 37) % 360;
      return '<div class="comment-item' + (c.mine ? ' mine' : '') + '">' +
        '<div class="ci-head">' +
        '<span class="ci-avatar" style="background:linear-gradient(135deg,hsl(' + hue + ' 78% 55%),hsl(' +
        ((hue + 45) % 360) + ' 72% 45%))">' + U.escapeHtml(c.nick.slice(0, 1)) + '</span>' +
        '<span class="ci-name">' + U.escapeHtml(c.nick) + '</span>' +
        '<span class="ci-time">' + U.formatDate(c.time, true) + ' · ' + U.fromNow(c.time) + '</span>' +
        (c.mine ? '<button class="ci-del" data-del="' + c.id + '" title="删除我的评论">' +
          App.icon.get('trash', 14) + '</button>' : '') +
        '</div>' +
        '<div class="ci-body">' + U.escapeHtml(c.text) + '</div></div>';
    }).join('');

    // 更多按钮
    const more = $('#commentMore');
    if (more) {
      if (commentShown < all.length) {
        more.style.display = '';
        more.textContent = '加载更多评论（还有 ' + (all.length - commentShown) + ' 条）';
      } else {
        more.style.display = 'none';
      }
    }
  }

  /** 绑定评论删除与加载更多 */
  function bindCommentActions() {
    const host = $('#commentList');
    host.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-del]');
      if (!btn) return;
      const id = btn.getAttribute('data-del');
      if (!confirm('确定删除这条评论吗？删除后不可恢复。')) return;
      if (App.store.removeComment(art.id, id)) {
        commentShown = 0;
        renderComments(true);
        App.core.toast('评论已删除', 'success');
      }
    });

    $('#commentMore').addEventListener('click', function () {
      renderComments(false);
    });
  }

  /* ==========================================================================
   * 八、阅读进度 + 阅读时长统计
   * ========================================================================*/
  function initReadProgress() {
    const reader = $('#reader');
    const bar = $('#readProgressFill');
    const pct = $('#readPercent');
    if (!reader || !bar) return;

    function update() {
      const rect = reader.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.4;
      const scrolled = -rect.top + window.innerHeight * 0.35;
      const p = U.clamp(scrolled / Math.max(total, 1), 0, 1);
      bar.style.width = (p * 100).toFixed(1) + '%';
      if (pct) pct.textContent = Math.round(p * 100) + '%';
    }
    window.addEventListener('scroll', U.throttle(update, 80), { passive: true });
    update();

    // 阅读时长：每 5 秒累计一次，切页时保存
    let seconds = 0;
    const timer = setInterval(function () {
      seconds += 5;
      App.store.addReadTime(art.id, 5);
    }, 5000);
    window.addEventListener('beforeunload', function () {
      clearInterval(timer);
      App.store.addReadTime(art.id, seconds % 5);
    });
  }

  /* ==========================================================================
   * 九、快捷按钮
   * ========================================================================*/
  function renderQuickActs() {
    const host = $('#quickActs');
    if (!host) return;
    host.innerHTML =
      '<a class="quick-act" href="index.html">' + App.icon.get('home', 15) + '返回首页</a>' +
      '<a class="quick-act" href="index.html#all">' + App.icon.get('chart', 15) + '返回榜单</a>' +
      '<a class="quick-act" href="archive.html">' + App.icon.get('archive', 15) + '文章归档</a>' +
      '<a class="quick-act" href="message.html">' + App.icon.get('chat', 15) + '前往留言板</a>' +
      '<button class="quick-act" id="quickCopy">' + App.icon.get('link', 15) + '复制本页链接</button>';
    $('#quickCopy').addEventListener('click', function () {
      U.copyText(location.href).then(function (ok) {
        App.core.toast(ok ? '链接已复制' : '复制失败，请手动复制', ok ? 'success' : 'error');
      });
    });
  }

  /* ==========================================================================
   * 十、初始化
   * ========================================================================*/
  function init() {
    App.core.initPage('detail');

    const id = U.query('id');
    art = App.data.getArticle(id);

    // 文章不存在 → 兜底跳转到 404
    if (!art) {
      App.core.hideLoader();
      App.core.toast('未找到该文章，正在跳转到失效页面…', 'warn');
      setTimeout(function () { location.replace('404.html?from=' + encodeURIComponent(id)); }, 1200);
      return;
    }

    document.title = art.title + ' · ' + App.cfg.site.name;
    renderHeader();
    renderBody();
    renderReadSetting();
    bindActions();
    renderAdjacent();
    renderCommentForm();
    bindCommentActions();
    renderComments(true);
    renderQuickActs();
    initReadProgress();

    // 刷新统计数字
    App.core.renderStats('#statGrid');

    App.core.progress(40);
    setTimeout(function () { App.core.progress(100); }, 400);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
