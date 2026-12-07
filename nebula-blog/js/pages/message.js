/* ============================================================================
 *  NEBULA BLOG · 公共留言板逻辑 message.js
 * ----------------------------------------------------------------------------
 *  职责：
 *    1. 访客留言表单（昵称 + 内容 + 校验 + 冷却防刷屏）
 *    2. 留言列表展示、点赞、删除自己的留言
 *    3. 侧栏统计信息与留言须知
 *  依赖：config.js / data.js / store.js / effects.js / core.js
 * ==========================================================================*/
(function () {
  'use strict';

  const U = App.util;
  const $ = U.$, $$ = U.$$;

  /* ==========================================================================
   * 一、渲染留言列表
   * ========================================================================*/
  function renderList() {
    const host = $('#msgList');
    if (!host) return;
    const list = App.store.getMessages();

    $('#msgCount').textContent = list.length;

    if (!list.length) {
      host.innerHTML = '<div class="empty"><div class="empty-icon">' + App.icon.get('chat', 28) + '</div>' +
        '<h3>留言板还空着</h3><p>成为第一个留言的人吧。</p></div>';
      return;
    }

    host.innerHTML = list.map(function (m) {
      const hue = (m.nick.charCodeAt(0) * 37) % 360;
      return '<div class="msg-item">' +
        '<div class="mi-head">' +
        '<span class="mi-avatar" style="background:linear-gradient(135deg,hsl(' + hue + ' 78% 55%),hsl(' +
        ((hue + 45) % 360) + ' 72% 45%))">' + U.escapeHtml(m.nick.slice(0, 1)) + '</span>' +
        '<span class="mi-name">' + U.escapeHtml(m.nick) + '</span>' +
        (m.mine ? '<span class="mi-badge">我</span>' : '') +
        '<span class="mi-time">' + U.escapeHtml(m.time) + '</span>' +
        '</div>' +
        '<div class="mi-body">' + U.escapeHtml(m.text) + '</div>' +
        '<div class="mi-foot">' +
        '<button data-like="' + m.id + '">' + App.icon.get('heart', 13) + ' <span>' + (m.likes || 0) + '</span></button>' +
        (m.mine ? '<button data-del="' + m.id + '" style="color:#ff7a7a">' + App.icon.get('trash', 13) + ' 删除</button>' : '') +
        '</div></div>';
    }).join('');
  }

  /* ==========================================================================
   * 二、侧栏统计
   * ========================================================================*/
  function renderSide() {
    const host = $('#msgStats');
    if (!host) return;
    const list = App.store.getMessages();
    const today = U.formatDate(Date.now());
    const todayCount = list.filter(function (m) { return String(m.time).slice(0, 10) === today; }).length;
    const mine = list.filter(function (m) { return m.mine; }).length;
    const totalLikes = list.reduce(function (s, m) { return s + (m.likes || 0); }, 0);

    host.innerHTML =
      '<div class="stat-grid" style="grid-template-columns:repeat(2,1fr)">' +
      '<div class="stat-card"><div class="sc-icon">' + App.icon.get('chat', 16) + '</div>' +
      '<div class="stat-num">' + list.length + '</div><div class="stat-label">总留言</div></div>' +
      '<div class="stat-card"><div class="sc-icon">' + App.icon.get('fire', 16) + '</div>' +
      '<div class="stat-num">' + todayCount + '</div><div class="stat-label">今日留言</div></div>' +
      '<div class="stat-card"><div class="sc-icon">' + App.icon.get('star', 16) + '</div>' +
      '<div class="stat-num">' + mine + '</div><div class="stat-label">我的留言</div></div>' +
      '<div class="stat-card"><div class="sc-icon">' + App.icon.get('heart', 16) + '</div>' +
      '<div class="stat-num">' + totalLikes + '</div><div class="stat-label">获赞总数</div></div>' +
      '</div>' +
      '<div class="panel-title" style="margin-top:22px"><span class="pt-line"></span>留言须知</div>' +
      '<ul class="prose" style="font-size:13px">' +
      '<li>留言内容请保持友善，聚焦技术与内容本身</li>' +
      '<li>支持 Markdown 风格的基础排版符号</li>' +
      '<li>你发布的留言仅保存在本机浏览器中</li>' +
      '<li>禁止发布广告、垃圾信息与违规内容</li>' +
      '</ul>';
  }

  /* ==========================================================================
   * 三、表单提交
   * ========================================================================*/
  function bindForm() {
    const form = $('#msgForm');
    const nick = $('#msgNick');
    const text = $('#msgText');

    // 记忆昵称
    const saved = App.store.getNickname();
    if (saved) nick.value = saved;

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      // 冷却：防止短时间内重复提交刷屏
      const left = App.store.cooldownLeft('message', '', App.cfg.biz.msgCooldown);
      if (left > 0) {
        App.core.toast('提交过于频繁，请 ' + Math.ceil(left / 1000) + ' 秒后再试', 'warn');
        return;
      }
      // 校验
      const vn = App.core.validate.nick(nick.value);
      if (!vn.ok) { App.core.toast(vn.msg, 'error'); nick.classList.add('invalid'); return; }
      nick.classList.remove('invalid');

      const vt = App.core.validate.message(text.value);
      if (!vt.ok) { App.core.toast(vt.msg, 'error'); text.classList.add('invalid'); return; }
      text.classList.remove('invalid');

      App.store.markCooldown('message', '');
      App.store.addMessage(nick.value.trim(), text.value.trim());
      App.store.setNickname(nick.value.trim());
      text.value = '';
      renderList();
      renderSide();
      App.core.toast('留言已发布，感谢你的分享', 'success');
      App.fx.Sound.play('message');
      U.vibrate(18);
    });
  }

  /* ==========================================================================
   * 四、列表交互（点赞 / 删除）
   * ========================================================================*/
  function bindList() {
    const host = $('#msgList');
    host.addEventListener('click', function (e) {
      const likeBtn = e.target.closest('[data-like]');
      if (likeBtn) {
        const id = likeBtn.getAttribute('data-like');
        const n = App.store.likeMessage(id);
        if (n !== null) {
          likeBtn.classList.add('liked');
          likeBtn.querySelector('span').textContent = n;
          App.fx.Sound.play('like');
          U.vibrate(10);
        } else {
          // 种子留言无法修改，仅做视觉反馈
          likeBtn.classList.add('liked');
          const span = likeBtn.querySelector('span');
          span.textContent = (parseInt(span.textContent, 10) || 0) + 1;
        }
        return;
      }
      const delBtn = e.target.closest('[data-del]');
      if (delBtn) {
        const id = delBtn.getAttribute('data-del');
        if (!confirm('确定删除这条留言吗？')) return;
        if (App.store.removeMessage(id)) {
          renderList();
          renderSide();
          App.core.toast('留言已删除', 'success');
        }
      }
    });
  }

  /* ==========================================================================
   * 五、初始化
   * ========================================================================*/
  function init() {
    App.core.initPage('message');
    bindForm();
    bindList();
    renderList();
    renderSide();
    App.core.renderStats('#statGrid');

    App.core.progress(45);
    setTimeout(function () { App.core.progress(100); }, 340);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
