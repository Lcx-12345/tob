/* ============================================================================
 *  NEBULA BLOG · 关于本站页逻辑 about.js
 * ----------------------------------------------------------------------------
 *  职责：
 *    1. 渲染个人履历时间线
 *    2. 渲染技术栈卡片
 *    3. 渲染特色功能清单
 *    4. 渲染运营说明与数据总览
 *  依赖：config.js / data.js / store.js / effects.js / core.js
 * ==========================================================================*/
(function () {
  'use strict';

  const U = App.util;
  const $ = U.$, $$ = U.$$;

  /** 个人履历（时间轴） */
  const TIMELINE = [
    { year: '2018', text: '开始系统学习前端开发，从 HTML/CSS 入门，到第一次做出属于自己的静态页面。' },
    { year: '2020', text: '进入工程化领域，接触构建工具、组件化与性能优化，开始关注「可维护」这件事。' },
    { year: '2021', text: '「NEBULA · 星云志」建站，起初只是一个静态页面，后来逐渐长成了现在的样子。' },
    { year: '2023', text: '投入大量时间研究交互细节与动效节奏，形成了本站的视觉与交互规范。' },
    { year: '2025', text: '完成全站纯前端重构，去除全部后端依赖，用 LocalStorage 承载所有交互数据。' },
    { year: '2026', text: '持续写作中。目前共收录 ' + App.data.articles.length + ' 篇文章，覆盖 AI、深空探索与前端工程。' },
  ];

  /** 技术栈 */
  const TECH = [
    { name: 'HTML5', desc: '语义化标签与无障碍属性，保证结构清晰、SEO 友好与屏幕阅读器兼容。' },
    { name: 'CSS3', desc: '自定义属性 + 逻辑属性 + Grid/Flex 布局，驱动四套主题的顺滑切换与全端响应式。' },
    { name: 'Tailwind CSS v3', desc: '本地离线构建，原子类组合出复杂布局，同时保留自定义组件层的语义与可维护性。' },
    { name: '原生 JavaScript', desc: '无框架、无构建依赖，使用命名空间 + 模块化文件组织，保持长期可读性。' },
    { name: 'Canvas 粒子系统', desc: 'requestAnimationFrame 驱动，固定时间步长积分，帧率无关且自动降频。' },
    { name: 'WebAudio 音效引擎', desc: '用振荡器实时合成全部音效，不依赖任何外部音频文件，完全离线可用。' },
    { name: 'LocalStorage', desc: '承载点赞、收藏、评论、留言、主题偏好、访问统计等全部交互数据。' },
    { name: 'SessionStorage', desc: '承载会话级状态，如阅读进度、页面切换标记等临时数据。' },
    { name: 'IntersectionObserver', desc: '实现滚动渐入、懒加载与目录高亮，避免滚动监听带来的性能问题。' },
    { name: 'Service Worker 思路', desc: '以缓存键策略实现常用页面与高频文章的离线缓存，二次访问显著提速。' },
  ];

  /** 特色功能 */
  const FEATURES = [
    { icon: 'palette', title: '四套主题自由切换', desc: '深空暗黑、简约亮色、护眼墨绿、赛博朋克，一键切换全局配色与控件样式，偏好自动记忆。' },
    { icon: 'star', title: '全息交互反馈', desc: '悬浮发光、点击波纹、图标形变、爱心跳动、鼠标跟随光晕、点击绽放烟花。' },
    { icon: 'search', title: '三维复合检索', desc: '支持精准、模糊、简拼三种模式，可匹配标题、正文、标签、作者与分类，并提供实时联想下拉。' },
    { icon: 'layers', title: '模块化数据架构', desc: '配置、数据、存储、特效、外壳、页面脚本六层分离，改一处不影响全局。' },
    { icon: 'shield', title: '本地数据私有化', desc: '点赞、评论、留言、访问记录全部保存在你自己的浏览器里，不上传任何服务器。' },
    { icon: 'chart', title: '实时数据可视化', desc: '运行天数、累计访问、今日访客、文章数、评论数、点赞数与收藏数实时刷新。' },
    { icon: 'moon', title: '个性化阅读设置', desc: '字号、行距、字距、亮度、护眼模式独立可调，并自动生成悬浮目录与阅读进度。' },
    { icon: 'rocket', title: '离线可用与秒开', desc: '常用页面与高频文章本地缓存，二次访问无需等待网络，可直接双击 HTML 文件离线运行。' },
  ];

  /* ==========================================================================
   * 一、渲染 Hero
   * ========================================================================*/
  function renderHero() {
    const s = App.store.stats();
    $('#aboutName').textContent = App.cfg.site.signature.split(' / ')[1] || '彩霞';
    $('#aboutRole').textContent = App.cfg.site.signature.split(' / ')[0];
    $('#aboutDesc').textContent = App.cfg.site.desc;
    $('#aboutMeta').innerHTML =
      '<div class="hero-meta-item"><span class="hm-num">' + s.days + '</span><span class="hm-label">DAYS</span></div>' +
      '<div class="hero-meta-item"><span class="hm-num">' + s.articles + '</span><span class="hm-label">ARTICLES</span></div>' +
      '<div class="hero-meta-item"><span class="hm-num">' + U.formatNum(s.visits) + '</span><span class="hm-label">VISITS</span></div>' +
      '<div class="hero-meta-item"><span class="hm-num">' + U.formatNum(s.likes) + '</span><span class="hm-label">LIKES</span></div>';
  }

  /* ==========================================================================
   * 二、渲染履历时间线
   * ========================================================================*/
  function renderTimeline() {
    const host = $('#aboutTimeline');
    if (!host) return;
    host.innerHTML = TIMELINE.map(function (t) {
      return '<div class="tf-item"><span class="tf-year">' + t.year + '</span><span>' + U.escapeHtml(t.text) + '</span></div>';
    }).join('');
  }

  /* ==========================================================================
   * 三、渲染技术栈
   * ========================================================================*/
  function renderTech() {
    const host = $('#techGrid');
    if (!host) return;
    host.innerHTML = TECH.map(function (t) {
      return '<div class="tech-card card">' +
        '<div class="tc-name">' + U.escapeHtml(t.name) + '</div>' +
        '<div class="tc-desc">' + U.escapeHtml(t.desc) + '</div></div>';
    }).join('');
  }

  /* ==========================================================================
   * 四、渲染特色功能
   * ========================================================================*/
  function renderFeatures() {
    const host = $('#featureGrid');
    if (!host) return;
    host.innerHTML = FEATURES.map(function (f) {
      return '<div class="tech-card card">' +
        '<div class="tc-name" style="display:flex;align-items:center;gap:8px">' +
        '<span style="color:var(--accent);display:flex">' + App.icon.get(f.icon, 17) + '</span>' +
        U.escapeHtml(f.title) + '</div>' +
        '<div class="tc-desc">' + U.escapeHtml(f.desc) + '</div></div>';
    }).join('');
  }

  /* ==========================================================================
   * 五、渲染运营说明
   * ========================================================================*/
  function renderOperation() {
    const host = $('#operationBody');
    if (!host) return;
    const s = App.store.stats();
    host.innerHTML =
      '<div class="tech-grid">' +
      '<div class="tech-card card"><div class="tc-name">更新节奏</div>' +
      '<div class="tc-desc">本站坚持「写完再发」的节奏，平均每月 2～4 篇长文，' +
      '内容集中在人工智能、深空探索、前端工程与赛博文化四个方向。</div></div>' +
      '<div class="tech-card card"><div class="tc-name">数据说明</div>' +
      '<div class="tc-desc">全站无后端与数据库，所有互动数据保存在访问者本地浏览器中。' +
      '清除浏览器数据或更换设备，互动记录将无法同步——这是纯前端方案的固有限制，也是它对隐私的承诺。</div></div>' +
      '<div class="tech-card card"><div class="tc-name">当前规模</div>' +
      '<div class="tc-desc">已收录 <b style="color:var(--accent)">' + s.articles + '</b> 篇文章、' +
      '<b style="color:var(--accent)">' + App.data.tagStats().length + '</b> 个标签、' +
      '<b style="color:var(--accent)">' + App.data.categories.length + '</b> 个分类，' +
      '累计被访问 <b style="color:var(--accent)">' + U.formatNum(s.visits) + '</b> 次。</div></div>' +
      '<div class="tech-card card"><div class="tc-name">部署方式</div>' +
      '<div class="tc-desc">纯静态文件，任意静态服务器（ Nginx / GitHub Pages / 对象存储 ）均可托管。' +
      '也可直接双击 index.html 以 file:// 协议离线打开，功能完整可用。</div></div>' +
      '</div>' +
      '<div class="flex gap-2 mt-4" style="flex-wrap:wrap">' +
      '<a class="btn btn-primary" href="index.html">' + App.icon.get('home', 15) + '返回首页</a>' +
      '<a class="btn" href="archive.html">' + App.icon.get('archive', 15) + '浏览归档</a>' +
      '<a class="btn" href="message.html">' + App.icon.get('chat', 15) + '给我留言</a>' +
      '</div>';
  }

  /* ==========================================================================
   * 六、初始化
   * ========================================================================*/
  function init() {
    App.core.initPage('about');
    renderHero();
    renderTimeline();
    renderTech();
    renderFeatures();
    renderOperation();
    App.core.renderStats('#statGrid');

    // 复制邮箱
    const mail = $('#copyMail');
    if (mail) {
      mail.addEventListener('click', function () {
        U.copyText(App.cfg.site.email).then(function (ok) {
          App.core.toast(ok ? '邮箱地址已复制' : '复制失败，请手动复制', ok ? 'success' : 'error');
        });
      });
    }

    App.core.progress(45);
    setTimeout(function () { App.core.progress(100); }, 340);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
