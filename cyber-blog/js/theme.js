/* ============================================================
 * theme.js —— 主题切换系统
 * 职责：四套主题（深空暗黑/简约亮色/护眼墨绿/赛博朋克）管理，
 *       切换过渡动画、偏好持久化、跟随系统首次推荐
 * 机制：切换 html[data-theme] 属性 + CSS 变量驱动全局换肤
 * ============================================================ */
(function () {
  'use strict';
  const U = window.CBUtil;

  /** 主题元数据：id / 名称 / 图标 */
  const THEMES = [
    { id: 'dark',  name: '深空暗黑', icon: '🌑' },
    { id: 'light', name: '简约亮色', icon: '☀️' },
    { id: 'green', name: '护眼墨绿', icon: '🌿' },
    { id: 'cyber', name: '赛博朋克', icon: '🌆' }
  ];

  const Theme = {
    /** 当前主题 id */
    current() {
      return window.CBStore.getTheme()
        || window.CBStore.getSettings().theme
        || this.systemSuggest();
    },
    /** 首次访问：跟随系统偏好推荐（暗色系统 → 深空，亮色系统 → 简约亮色） */
    systemSuggest() {
      try {
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches
          ? 'light' : 'dark';
      } catch (e) { return 'dark'; }
    },
    /** 全部主题列表（供面板渲染） */
    list() { return THEMES; },

    /**
     * 切换主题
     * @param {string} id 主题 id；缺省时循环切换到下一个
     * @param {boolean} sound 是否播放切换音效
     */
    set(id, sound = true) {
      if (!THEMES.some(t => t.id === id)) id = 'dark';
      document.documentElement.setAttribute('data-theme', id);
      document.documentElement.classList.toggle('theme-light-ui', id === 'light');
      window.CBStore.setTheme(id);
      window.CBStore.patchSettings({ theme: id });
      if (sound && window.CBAudio) window.CBAudio.toggle();
      // 派发事件：页面模块可监听重绘（如统计图表颜色）
      window.dispatchEvent(new CustomEvent('cb:theme-change', { detail: { id } }));
    },
    /** 循环切换：暗→亮→绿→赛博→暗 */
    cycle() {
      const cur = this.current();
      const idx = THEMES.findIndex(t => t.id === cur);
      const next = THEMES[(idx + 1) % THEMES.length];
      this.set(next.id);
      return next;
    },
    /**
     * 恢复保存的主题偏好（页面加载早期调用，避免闪白）
     * 首次访问时不落盘，待用户手动切换后再保存
     */
    restore() {
      const saved = window.CBStore.getTheme() || window.CBStore.getSettings().theme;
      const id = saved || this.systemSuggest();
      document.documentElement.setAttribute('data-theme', id);
      document.documentElement.classList.toggle('theme-light-ui', id === 'light');
      return id;
    },
    /**
     * 生成主题选择弹窗（含壁纸/音效/权限等完整设置）
     * 由 components.js 的设置按钮调用
     */
    openSettingsPanel() {
      const S = window.CBStore.getSettings();
      const cfg = window.CBConfig;

      // 主题选项 HTML
      const themeHtml = THEMES.map(t => `
        <button class="cb-btn ${t.id === S.theme ? '' : 'cb-btn-ghost'} cb-btn-sm" data-set-theme="${t.id}"
          style="${t.id === S.theme ? '' : 'color:var(--text-2)'}">
          ${t.icon} ${t.name}
        </button>`).join('');

      // 壁纸选项 HTML
      const wpHtml = cfg.wallpapers.map(w => `
        <button class="cb-btn ${w.id === S.wallpaper ? '' : 'cb-btn-ghost'} cb-btn-sm" data-set-wallpaper="${w.id}"
          style="${w.id === S.wallpaper ? '' : 'color:var(--text-2)'}">${w.name}</button>`).join('');

      // 弹窗骨架
      const mask = U.el('div', { class: 'cb-modal-mask', html: `
        <div class="cb-modal" style="max-width:520px">
          <div class="cb-modal-head"><span>⚙️ 控制中心</span><button class="cb-icon-btn" data-close>✕</button></div>
          <div class="cb-modal-body">
            <div class="cb-setting-row"><span>🎨 站点主题</span></div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 14px">${themeHtml}</div>
            <div class="cb-setting-row"><span>🌌 页面壁纸</span></div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 14px">${wpHtml}</div>
            <div class="cb-setting-row">
              <span>🔊 界面音效</span>
              <div style="display:flex;align-items:center;gap:10px">
                <input type="range" class="cb-range" data-set-volume min="0" max="100" value="${Math.round(S.volume * 100)}">
                <button class="cb-switch ${S.soundOn ? 'on' : ''}" data-set-sound role="switch"></button>
              </div>
            </div>
            <div class="cb-setting-row">
              <span>📋 允许复制文本</span>
              <button class="cb-switch ${S.allowCopy ? 'on' : ''}" data-set-copy role="switch"></button>
            </div>
            <div class="cb-setting-row">
              <span>🖼️ 允许图片另存</span>
              <button class="cb-switch ${S.allowSaveImg ? 'on' : ''}" data-set-img role="switch"></button>
            </div>
            <div class="cb-setting-row">
              <span>✨ 点击烟花特效</span>
              <button class="cb-switch ${S.firework !== false ? 'on' : ''}" data-set-fw role="switch"></button>
            </div>
          </div>
        </div>` });

      document.body.appendChild(mask);
      requestAnimationFrame(() => mask.classList.add('open'));

      /* ---------- 事件委托：弹窗内全部交互 ---------- */
      mask.addEventListener('click', async e => {
        const t = e.target;

        // 关闭（点击遮罩空白或关闭按钮）
        if (t === mask || t.closest('[data-close]')) {
          mask.classList.remove('open');
          setTimeout(() => mask.remove(), 300);
          return;
        }
        // 切主题
        const themeBtn = t.closest('[data-set-theme]');
        if (themeBtn) {
          this.set(themeBtn.dataset.setTheme);
          // 重新打开面板以刷新选中态
          mask.classList.remove('open');
          setTimeout(() => { mask.remove(); this.openSettingsPanel(); }, 280);
          return;
        }
        // 切壁纸
        const wpBtn = t.closest('[data-set-wallpaper]');
        if (wpBtn) {
          window.CBEffects && window.CBEffects.setWallpaper(wpBtn.dataset.setWallpaper);
          window.CBAudio.click();
          mask.classList.remove('open');
          setTimeout(() => { mask.remove(); this.openSettingsPanel(); }, 280);
          return;
        }
        // 音效开关
        const sndBtn = t.closest('[data-set-sound]');
        if (sndBtn) {
          const on = !sndBtn.classList.contains('on');
          sndBtn.classList.toggle('on', on);
          window.CBAudio.setEnabled(on);
          return;
        }
        // 音量滑杆（input 事件单独监听，见下方）
        // 文本复制权限
        const cpBtn = t.closest('[data-set-copy]');
        if (cpBtn) {
          const on = !cpBtn.classList.contains('on');
          cpBtn.classList.toggle('on', on);
          window.CBStore.patchSettings({ allowCopy: on });
          window.CBEffects.applyCopyPermission();
          window.CBAudio.toggle();
          return;
        }
        // 图片另存权限
        const imgBtn = t.closest('[data-set-img]');
        if (imgBtn) {
          const on = !imgBtn.classList.contains('on');
          imgBtn.classList.toggle('on', on);
          window.CBStore.patchSettings({ allowSaveImg: on });
          window.CBEffects.applyCopyPermission();
          window.CBAudio.toggle();
          return;
        }
        // 烟花开关
        const fwBtn = t.closest('[data-set-fw]');
        if (fwBtn) {
          const on = !fwBtn.classList.contains('on');
          fwBtn.classList.toggle('on', on);
          window.CBStore.patchSettings({ firework: on });
          window.CBEffects.fireworkEnabled = on;
          window.CBAudio.toggle();
        }
      });

      // 音量滑杆实时调节
      const range = mask.querySelector('[data-set-volume]');
      range.addEventListener('input', U.debounce(function () {
        window.CBAudio.setVolume(this.value / 100);
      }, 80));
    }
  };

  window.CBTheme = Theme;
})();
