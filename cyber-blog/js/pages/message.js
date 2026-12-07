/* ============================================================
 * pages/message.js —— 公共留言板逻辑
 * 职责：留言发布（校验+防刷屏）、留言墙渲染、留言点赞、
 *       删除本人留言、统计侧栏
 * ============================================================ */
(function () {
  'use strict';
  const U = window.CBUtil;
  const Store = window.CBStore;
  const RULES = window.CBConfig.rules;

  document.addEventListener('DOMContentLoaded', () => {
    window.CBComponents.init({ active: 'message' });
    window.CBEffects.init();
    window.CBTheme.restore();
    window.CBStats.record();

    // 昵称本地留存：与评论区共用记录
    const saved = localStorage.getItem('cb_last_name');
    if (saved) document.getElementById('cb-msg-name').value = saved;

    bindForm();
    render();
    U.bindReveal();
  });

  /* ================= 发布表单 ================= */
  function bindForm() {
    const nameInput = document.getElementById('cb-msg-name');
    const textInput = document.getElementById('cb-msg-text');
    const countTip = document.getElementById('cb-msg-count');

    textInput.addEventListener('input', () => {
      countTip.textContent = textInput.value.length + '/' + RULES.messageMaxLen;
    });

    document.getElementById('cb-msg-submit').addEventListener('click', () => {
      const name = nameInput.value.trim();
      const text = textInput.value.trim();

      // 昵称校验
      if (name.length < RULES.nameMinLen || name.length > RULES.nameMaxLen) {
        nameInput.classList.add('error');
        setTimeout(() => nameInput.classList.remove('error'), 500);
        window.CBAudio.error();
        return window.CBToast.show(`昵称需为 ${RULES.nameMinLen}~${RULES.nameMaxLen} 个字符`, 'err');
      }
      // 内容校验：长度 + 纯空白 + 违规字符
      if (text.length < RULES.commentMinLen || !/\S/.test(text)) {
        textInput.classList.add('error');
        setTimeout(() => textInput.classList.remove('error'), 500);
        window.CBAudio.error();
        return window.CBToast.show('留言内容不能为空或纯空白字符', 'err');
      }
      if (/<script/i.test(text)) {
        window.CBAudio.error();
        return window.CBToast.show('检测到违规字符，请文明留言', 'err');
      }
      // 防刷屏：30 秒冷却
      if (!Store.checkCooldown('message', RULES.messageCooldown)) {
        window.CBAudio.error();
        return window.CBToast.show('频道冷却中，30 秒后可再次发送～', 'err');
      }

      Store.addMessage({
        id: U.uid(),
        name,
        text,
        time: Date.now(),
        ua: /Mobile/.test(navigator.userAgent) ? '📱 移动端' : '🖥 桌面端'
      });
      localStorage.setItem('cb_last_name', name);
      textInput.value = '';
      countTip.textContent = '0/' + RULES.messageMaxLen;
      render();
      window.CBToast.show('📡 广播已发送，全宇宙可见！', 'ok');
    });
  }

  /* ================= 留言墙渲染 ================= */
  function render() {
    const listEl = document.getElementById('cb-msg-list');
    const emptyEl = document.getElementById('cb-msg-empty');
    const list = Store.getMessages();

    document.getElementById('cb-msg-total').textContent = `· ${list.length} 条`;
    document.getElementById('cb-msg-stat-count').textContent = list.length;
    document.getElementById('cb-msg-stat-people').textContent =
      new Set(list.map(m => m.name)).size;

    if (!list.length) {
      listEl.innerHTML = '';
      emptyEl.style.display = 'block';
      return;
    }
    emptyEl.style.display = 'none';

    listEl.innerHTML = list.map(m => {
      const liked = Store.isMsgLiked(m.id);
      const hue = (m.name.length * 47) % 360;  // 昵称决定头像色相
      return `
      <div class="cb-card cb-card-hover cb-reveal p-5" data-id="${m.id}">
        <div class="flex items-center gap-3 mb-3">
          <img class="cb-comment-avatar" style="width:38px;height:38px" alt="${U.esc(m.name)}"
            src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 60'%3E%3Ccircle cx='30' cy='30' r='30' fill='hsl(${hue},45%,18%)'/%3E%3Ccircle cx='30' cy='24' r='11' fill='hsl(${hue},85%,62%)'/%3E%3Cellipse cx='30' cy='52' rx='17' ry='12' fill='hsl(${(hue + 60) % 360},85%,62%)' opacity='.9'/%3E%3C/svg%3E">
          <div>
            <div class="font-bold text-sm" style="color:var(--accent)">${U.esc(m.name)}</div>
            <div class="text-xs" style="color:var(--text-3)">${U.fmtRelative(m.time)} · ${m.ua || ''}</div>
          </div>
          <button class="cb-comment-del" data-del="${m.id}" title="删除本人留言">🗑</button>
        </div>
        <p class="text-sm leading-relaxed whitespace-pre-wrap" style="color:var(--text-2)">${U.esc(m.text)}</p>
        <div class="flex items-center gap-3 mt-3 pt-3" style="border-top:1px dashed var(--border-1)">
          <button class="text-xs flex items-center gap-1 ${liked ? 'font-bold' : ''}"
            style="color:${liked ? 'var(--accent-danger)' : 'var(--text-3)'}" data-like="${m.id}" data-sound="${liked ? 'unlike' : 'like'}">
            ${liked ? '❤️' : '🤍'} <span data-like-num>${(m.baseLikes || 0) + (liked ? 1 : 0)}</span>
          </button>
          <span class="text-xs ml-auto" style="color:var(--text-3)">NO.${list.length - list.indexOf(m)}</span>
        </div>
      </div>`;
    }).join('');

    /* 事件委托：点赞 / 删除 */
    listEl.onclick = e => {
      const likeBtn = e.target.closest('[data-like]');
      if (likeBtn) {
        const liked = Store.toggleMsgLike(likeBtn.dataset.like);
        likeBtn.dataset.sound = liked ? 'like' : 'unlike';
        likeBtn.style.color = liked ? 'var(--accent-danger)' : 'var(--text-3)';
        likeBtn.classList.toggle('font-bold', liked);
        likeBtn.firstChild.textContent = liked ? '❤️' : '🤍';
        const card = likeBtn.closest('[data-id]');
        const msg = Store.getMessages().find(m => m.id === card.dataset.id);
        likeBtn.querySelector('[data-like-num]').textContent =
          (msg.baseLikes || 0) + (liked ? 1 : 0);
        return;
      }
      const delBtn = e.target.closest('[data-del]');
      if (delBtn) {
        const id = delBtn.dataset.del;
        Store.removeMessage(id);
        render();
        window.CBToast.show('留言已删除', 'ok');
      }
    };
    U.bindReveal(listEl);
  }
})();
