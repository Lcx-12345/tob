/* ============================================================
 * pages/about.js —— 关于本站页逻辑
 * 职责：站点档案渲染、技术栈/特色功能卡片、社交链接、
 *       访客兴趣画像（基于本地浏览轨迹）
 * ============================================================ */
(function () {
  'use strict';
  const U = window.CBUtil;
  const D = window.CBData;
  const Store = window.CBStore;
  const SITE = window.CBConfig.site;

  document.addEventListener('DOMContentLoaded', () => {
    window.CBComponents.init({ active: 'about' });
    window.CBEffects.init();
    window.CBTheme.restore();
    window.CBStats.record();

    renderFacts();
    renderTech();
    renderFeatures();
    renderSocials();
    renderPreference();
    U.bindReveal();
  });

  /* ================= 站点档案 ================= */
  function renderFacts() {
    const s = window.CBStats.snapshot();
    const facts = [
      ['🛰️', '建站日期', SITE.birthDate],
      ['⏳', '持续运行', s.runDays + ' 天'],
      ['📚', '文章总数', s.articleCount + ' 篇'],
      ['🏷️', '标签体系', D.tagStats().length + ' 个'],
      ['❤️', '收获点赞', s.likeCount.toLocaleString() + ' 次'],
      ['👁', '累计阅读', s.readCount.toLocaleString() + ' 次']
    ];
    document.getElementById('cb-site-facts').innerHTML = facts.map(f => `
      <div class="flex justify-between items-center py-1" style="border-bottom:1px dashed var(--border-1)">
        <span>${f[0]} ${f[1]}</span><b style="color:var(--accent)">${f[2]}</b>
      </div>`).join('');
  }

  /* ================= 技术栈卡片 ================= */
  function renderTech() {
    const tech = [
      ['HTML5', '语义化结构与 8 个独立页面入口，无框架依赖', '96%'],
      ['CSS3', 'CSS 变量主题系统 / 磨砂玻璃 / 渐变边框 / 关键帧动画库', '94%'],
      ['Tailwind v3', '本地化 Play 运行时，离线可用的原子化布局工具类', '90%'],
      ['JavaScript', 'ES2020+ 模块化脚本：数据层/组件层/特效层清晰分层', '92%'],
      ['Web Storage', 'LocalStorage 持久化 + SessionStorage 会话去重', '95%'],
      ['Canvas / Audio', '星云粒子引擎 + Web Audio 实时合成音效（零素材）', '88%']
    ];
    document.getElementById('cb-tech-grid').innerHTML = tech.map(t => `
      <div class="cb-card p-4">
        <div class="flex justify-between items-baseline mb-2">
          <b class="text-sm">${t[0]}</b>
          <span class="text-xs" style="color:var(--accent)">${t[2]}</span>
        </div>
        <p class="text-xs leading-relaxed" style="color:var(--text-3)">${t[1]}</p>
        <div class="cb-skill-track mt-2"><div class="cb-skill-fill" data-level="${t[2]}"></div></div>
      </div>`).join('');
    // 进度条充能动画
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) {
        en.target.style.width = en.target.dataset.level;
        io.unobserve(en.target);
      }
    }), { threshold: 0.3 });
    document.querySelectorAll('#cb-tech-grid .cb-skill-fill').forEach(n => io.observe(n));
  }

  /* ================= 特色功能索引 ================= */
  function renderFeatures() {
    const feats = [
      ['🎨', '四套主题', '深空暗黑 / 简约亮色 / 护眼墨绿 / 赛博朋克，一键切换全局换肤'],
      ['🔍', '三维检索', '标题·正文·标签·作者多字段匹配，支持模糊与简拼首字母'],
      ['⭐', '本地互动', '点赞 / 收藏 / 评论 / 留言全部持久化，刷新关机不丢失'],
      ['🌌', '动态宇宙', 'Canvas 星云粒子 + 鼠标引力场 + 点击烟花 + 流光背景'],
      ['🎛️', '阅读工坊', '字号/行距/字间距/亮度四维调节 + 悬浮目录 + 进度环'],
      ['🔊', '合成音效', 'Web Audio 实时合成，零音频文件，音量自由调节'],
      ['📅', '时空归档', '年月双级时间轴，动态节点回溯全部历史内容'],
      ['🛡️', '防刷机制', '点赞/评论/留言冷却限流，表单多重格式校验'],
      ['🚀', '六大工具', '右下角悬浮舱：置顶/回顶/主题/字体/留言/刷新']
    ];
    document.getElementById('cb-feature-grid').innerHTML = feats.map(f => `
      <div class="cb-card cb-card-hover p-4">
        <div class="text-xl mb-1">${f[0]}</div>
        <b class="text-sm block mb-1">${f[1]}</b>
        <p class="text-xs leading-relaxed" style="color:var(--text-3)">${f[2]}</p>
      </div>`).join('');
  }

  /* ================= 社交链接 ================= */
  function renderSocials() {
    document.getElementById('cb-about-socials').innerHTML =
      window.CBConfig.socials.map(s =>
        `<a class="cb-btn cb-btn-ghost cb-btn-sm" href="${s.url}" target="_blank" rel="noopener" style="color:var(--text-2)" data-sound>${s.icon} ${s.name}</a>`).join('');
  }

  /* ================= 访客兴趣画像 =================
   * 读取本地浏览轨迹，统计标签频次生成画像标签云 */
  function renderPreference() {
    const box = document.getElementById('cb-pref-cloud');
    const history = Store.getHistory();
    const count = {};
    history.forEach(h => {
      const a = D.get(h.id);
      if (a) a.tags.forEach(t => count[t] = (count[t] || 0) + 1);
    });
    const entries = Object.entries(count).sort((x, y) => y[1] - x[1]).slice(0, 10);
    if (!entries.length) {
      box.innerHTML = '<p class="text-xs" style="color:var(--text-3)">还没有浏览记录，先去读几篇文章吧～</p>';
      return;
    }
    const max = entries[0][1];
    box.innerHTML = entries.map(([t, n]) => {
      const ratio = n / max;
      return `<span class="cb-tag" style="cursor:default;font-size:${(0.72 + ratio * 0.3).toFixed(2)}rem">
        ${U.esc(t)} <b style="opacity:.7">×${n}</b></span>`;
    }).join('');
  }
})();
