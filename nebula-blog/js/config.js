/* ============================================================================
 *  NEBULA BLOG · 全局配置与工具库 config.js
 * ----------------------------------------------------------------------------
 *  职责：
 *    1. 定义站点元信息、导航结构、主题方案、壁纸方案等全局配置
 *    2. 暴露 App.util 通用工具函数（DOM、格式化、节流防抖、剪贴板等）
 *    3. 暴露 App.icon 内置 SVG 图标库，保证全站图标风格统一
 *  依赖：无（须最先加载）
 * ==========================================================================*/
window.App = window.App || {};

/* ---------------------------------------------------------------------------
 * 一、全局配置
 * -------------------------------------------------------------------------*/
App.cfg = {
  /* 站点元信息 */
  site: {
    name: 'NEBULA',
    cnName: '星云',
    title: 'NEBULA · 星云志 — 赛博科幻个人博客',
    slogan: '在数据洪流中 · 构筑属于自己的星际坐标',
    signature: 'CYBER-FRONTIER EXPLORER / 彩霞',
    desc: '一个关于人工智能、深空探索、赛博工程与未来设计的个人知识星云。全站纯前端实现，数据本地持久化，离线可运行。',
    keywords: '赛博朋克,科幻博客,前端开发,AI,深空探索,个人博客',
    author: '彩霞',
    since: '2021-03-14T08:30:00',   // 建站时间（用于计算运行时长）
    email: 'nebula@cyberfrontier.dev',
    icp: 'CYBER-FRONTIER · 离线运行版',
  },

  /* 导航菜单 */
  nav: [
    { key: 'home',    text: '首页',     href: 'index.html',    icon: 'home' },
    { key: 'all',     text: '全部文章', href: 'index.html#all', icon: 'grid' },
    { key: 'tags',    text: '标签分类', href: 'tags.html',     icon: 'tag' },
    { key: 'archive', text: '文章归档', href: 'archive.html',  icon: 'archive' },
    { key: 'collect', text: '个人收藏', href: 'collect.html',  icon: 'star' },
    { key: 'message', text: '访客留言', href: 'message.html',  icon: 'chat' },
    { key: 'about',   text: '关于本站', href: 'about.html',    icon: 'info' },
  ],

  /* 四套主题方案 */
  themes: [
    { key: 'dark',  name: '深空暗黑', desc: '经典深空黑 · 电光冰蓝', swatch: 'linear-gradient(135deg,#04050c,#16f5d4)' },
    { key: 'light', name: '简约亮色', desc: '高对比亮色 · 清晰阅读', swatch: 'linear-gradient(135deg,#eef2f8,#0f8fd8)' },
    { key: 'green', name: '护眼墨绿', desc: '低蓝光晕 · 深夜护眼',   swatch: 'linear-gradient(135deg,#0b1410,#6ee7a8)' },
    { key: 'cyber', name: '赛博朋克', desc: '霓虹洋红 · 极致夜店',   swatch: 'linear-gradient(135deg,#0a0014,#ff2e97)' },
  ],

  /* 背景壁纸方案 */
  wallpapers: [
    { key: 'nebula',    name: '星云',   css: 'radial-gradient(60% 45% at 18% 20%, rgba(111,227,255,.34), transparent 60%), radial-gradient(55% 40% at 82% 30%, rgba(168,85,247,.32), transparent 62%), radial-gradient(70% 50% at 50% 92%, rgba(255,122,26,.20), transparent 64%)' },
    { key: 'grid',      name: '网格',   css: 'linear-gradient(rgba(111,227,255,.16) 1px, transparent 1px), linear-gradient(90deg, rgba(111,227,255,.16) 1px, transparent 1px)' },
    { key: 'circuit',   name: '电路',   css: 'repeating-linear-gradient(0deg, transparent 0 46px, rgba(22,245,212,.12) 46px 47px), repeating-linear-gradient(90deg, transparent 0 46px, rgba(168,85,247,.12) 46px 47px)' },
    { key: 'starfield', name: '星域',   css: 'radial-gradient(1.6px 1.6px at 12% 22%, rgba(255,255,255,.9), transparent), radial-gradient(1.4px 1.4px at 57% 14%, rgba(255,255,255,.75), transparent)' },
    { key: 'aurora',    name: '极光',   css: 'radial-gradient(70% 40% at 30% 10%, rgba(110,231,168,.32), transparent 62%), radial-gradient(60% 38% at 72% 34%, rgba(111,227,255,.30), transparent 60%)' },
    { key: 'hex',       name: '蜂窝',   css: 'radial-gradient(circle at 50% 50%, transparent 12px, rgba(111,227,255,.12) 12px, rgba(111,227,255,.12) 13px, transparent 13px)' },
  ],

  /* 视觉特效开关（可在「特效控制台」中实时调整，自动本地保存）*/
  fx: {
    particle:  true,  // 悬浮粒子点阵
    nebula:    true,  // 动态旋转星云
    band:      true,  // 全屏流动光带 + 流光线条
    glow:      true,  // 鼠标跟随光晕
    firework:  true,  // 点击绽放烟花
    reveal:    true,  // 元素滚动渐入
    ripple:    true,  // 点击波纹
    sound:     true,  // 交互音效
    transition:true,  // 页面转场动画
    copyText:  true,  // 允许复制页面文本
    saveImage: true,  // 允许保存页面图片
  },

  /* 音效引擎参数 */
  sound: {
    volume: 0.35,
    types: { click: '点击', like: '点赞', comment: '留言', collect: '收藏' },
  },

  /* 存储键名（统一前缀，避免与其他站点冲突）*/
  keys: {
    prefix: 'nebula:',
    theme: 'nebula:theme',
    wallpaper: 'nebula:wallpaper',
    fx: 'nebula:fx',
    liked: 'nebula:liked',
    collected: 'nebula:collected',
    comments: 'nebula:comments',
    messages: 'nebula:messages',
    visits: 'nebula:visits',
    daily: 'nebula:daily',
    history: 'nebula:history',
    pref: 'nebula:pref',
    cooldown: 'nebula:cooldown',
    cache: 'nebula:cache',
    nickname: 'nebula:nickname',
    readSetting: 'nebula:read-setting',
    msgLiked: 'nebula:msg-liked',
    viewCount: 'nebula:view-count',
  },

  /* 业务参数 */
  biz: {
    pageSize: 6,            // 首页每页文章数
    tagPageSize: 9,         // 标签页每页文章数
    commentPageSize: 5,     // 评论区每次加载条数
    likeCooldown: 1500,     // 点赞冷却（毫秒），防重复点赞
    commentCooldown: 4000,  // 留言冷却（毫秒），防刷屏
    msgCooldown: 5000,      // 留言板提交冷却（毫秒）
    nicknameMax: 16,        // 昵称最大长度
    commentMin: 2,          // 评论最少字数
    commentMax: 300,        // 评论最多字数
    msgMin: 5,              // 留言最少字数
    msgMax: 500,            // 留言最多字数
    hotViewLimit: 12,       // 近期热门浏览记录条数
    visitKeepDays: 90,      // 访问统计保留天数
  },

  /* 搜索模式 */
  searchModes: [
    { key: 'exact',  name: '精准', tip: '完整子串匹配，命中标题/正文/标签/作者' },
    { key: 'fuzzy',  name: '模糊', tip: '按空格分词，任一关键词命中即可' },
    { key: 'abbr',   name: '简拼', tip: '按拼音首字母匹配，例如 sj → 深度' },
  ],

  /* 页脚版权 */
  footer: {
    icp: 'CYBER-FRONTIER NOVA · 本站为纯前端离线项目',
    links: [
      { text: '技术栈', href: 'about.html#tech' },
      { text: '特色功能', href: 'about.html#feature' },
      { text: '运营说明', href: 'about.html#operation' },
      { text: '留言交流', href: 'message.html' },
    ],
  },
};

/* ---------------------------------------------------------------------------
 * 二、通用工具函数
 * -------------------------------------------------------------------------*/
App.util = (function () {
  'use strict';

  /** 选择单个元素 */
  const $ = (sel, root) => (root || document).querySelector(sel);
  /** 选择多个元素（返回真数组）*/
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));

  /** 创建元素：el('div', {class:'x', onclick:fn}, [children|string]) */
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k === 'style' && typeof attrs[k] === 'object') Object.assign(node.style, attrs[k]);
        else if (k.slice(0, 2) === 'on' && typeof attrs[k] === 'function') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  }

  /** HTML 转义，防止留言/评论注入 */
  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /** 数字千分位 / 万次缩写 */
  function formatNum(n) {
    n = Number(n) || 0;
    if (n >= 100000000) return (n / 100000000).toFixed(1).replace(/\.0$/, '') + '亿';
    if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + '万';
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /** 日期格式化：'YYYY-MM-DD' / 'YYYY-MM-DD HH:mm' */
  function formatDate(date, withTime) {
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return '未知时间';
    const p = (n) => String(n).padStart(2, '0');
    const day = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    return withTime ? day + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) : day;
  }

  /** 相对时间：刚刚 / 3 分钟前 / 2 天前 */
  function fromNow(date) {
    const d = new Date(date).getTime();
    if (isNaN(d)) return '';
    const diff = Date.now() - d;
    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return Math.floor(diff / 60000) + ' 分钟前';
    if (diff < 86400000) return Math.floor(diff / 3600000) + ' 小时前';
    if (diff < 2592000000) return Math.floor(diff / 86400000) + ' 天前';
    return formatDate(date);
  }

  /** 计算两个时间相差的天数（向上取整）*/
  function daysBetween(from, to) {
    const a = new Date(from).getTime(), b = new Date(to || Date.now()).getTime();
    if (isNaN(a) || isNaN(b)) return 0;
    return Math.max(0, Math.floor((b - a) / 86400000));
  }

  /** 防抖：连续触发只执行最后一次 */
  function debounce(fn, wait) {
    let timer = null;
    return function () {
      const ctx = this, args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(ctx, args); }, wait || 200);
    };
  }

  /** 节流：固定间隔内最多执行一次 */
  function throttle(fn, wait) {
    let last = 0;
    return function () {
      const now = Date.now();
      if (now - last >= (wait || 100)) {
        last = now;
        return fn.apply(this, arguments);
      }
    };
  }

  /** 唯一 ID */
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  /** 区间随机整数 */
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /** 数值裁剪 */
  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  /** 延时 Promise */
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /** 复制文本到剪贴板（兼容非安全上下文，file:// 场景回退 execCommand）*/
  function copyText(text) {
    return new Promise(function (resolve) {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { resolve(true); }).catch(function () { resolve(fallbackCopy(text)); });
      } else {
        resolve(fallbackCopy(text));
      }
    });
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  /** 轻震动反馈（移动端）*/
  function vibrate(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) { /* 部分浏览器不支持，忽略 */ }
  }

  /** 解析 URL 查询参数 */
  function query(key, def) {
    const m = new RegExp('[?&]' + key + '=([^&#]*)').exec(location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : (def === undefined ? '' : def);
  }

  /** 从 URL 中读取 hash 参数（用于站内锚点路由）*/
  function hashKey() { return (location.hash || '').replace(/^#/, ''); }

  return {
    $: $, $$: $$, el: el, escapeHtml: escapeHtml, formatNum: formatNum,
    formatDate: formatDate, fromNow: fromNow, daysBetween: daysBetween,
    debounce: debounce, throttle: throttle, uid: uid, randInt: randInt,
    clamp: clamp, sleep: sleep, copyText: copyText, vibrate: vibrate,
    query: query, hashKey: hashKey,
  };
})();

/* ---------------------------------------------------------------------------
 * 三、内置 SVG 图标库（统一 24×24 线性风格，保证全站图标观感一致）
 * -------------------------------------------------------------------------*/
App.icon = (function () {
  'use strict';
  const wrap = (inner) =>
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
    'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';

  const map = {
    home:    wrap('<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/><path d="M9.5 21v-6h5v6"/>'),
    grid:    wrap('<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>'),
    tag:     wrap('<path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-9 9-9-9Z"/><circle cx="7.5" cy="7.5" r="1.4"/>'),
    archive: wrap('<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8"/><path d="M10 12h4"/>'),
    star:    wrap('<path d="m12 3.6 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9L12 3.6Z"/>'),
    chat:    wrap('<path d="M21 12a8 8 0 0 1-8 8H7l-4 3 1-5.4A8 8 0 1 1 21 12Z"/><path d="M8.5 11h7M8.5 14.5h4.5"/>'),
    info:    wrap('<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.6" r="1"/>'),
    search:  wrap('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>'),
    sun:     wrap('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/>'),
    moon:    wrap('<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.4 8.4 0 1 0 20 14.2Z"/>'),
    palette: wrap('<path d="M12 3a9 9 0 0 0 0 18c1.4 0 2.2-.9 2.2-2 0-1.3-1.1-1.7-1.1-2.8 0-.9.7-1.6 1.7-1.6H17a4.6 4.6 0 0 0 4.5-4.6C21.5 6 17.3 3 12 3Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="11" cy="7.5" r="1"/><circle cx="15.5" cy="9" r="1"/>'),
    up:      wrap('<path d="M12 20V5"/><path d="m6 11 6-6 6 6"/>'),
    refresh: wrap('<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/>'),
    font:    wrap('<path d="M4 20 10 4h2l6 16"/><path d="M7 14h8"/>'),
    pin:     wrap('<path d="M9 3h6l-1 6 3.5 3.5H6.5L10 9 9 3Z"/><path d="M12 12.5V21"/>'),
    heart:   wrap('<path d="M12 20s-7.5-4.6-7.5-9.6A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 7.5 3c0 5-7.5 9.6-7.5 9.6Z"/>'),
    bookmark:wrap('<path d="M6 3.5h12v17l-6-4-6 4v-17Z"/>'),
    link:    wrap('<path d="M10 13.5a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7l-1.4 1.4"/><path d="M14 10.5a4 4 0 0 0-5.7 0l-2.8 2.8a4 4 0 0 0 5.7 5.7l1.4-1.4"/>'),
    eye:     wrap('<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'),
    comment: wrap('<path d="M4 5h16v10H9l-5 4V5Z"/><path d="M8.5 9.5h7M8.5 12.5h4"/>'),
    clock:   wrap('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    fire:    wrap('<path d="M12 3c.6 3-1.5 4.2-2.8 6.2C7.6 11.4 9 14 12 14s4.4-2.6 2.8-4.8c-.6-.8-1-1.4-1-1.4.6 2-1 2.6-1.4 2.2-.5-.5 0-2.4-.4-3.5A5 5 0 0 0 12 3Z"/><path d="M6.5 14.5A5.5 5.5 0 0 0 12 21a5.5 5.5 0 0 0 5.5-6.5"/>'),
    eyeCare: wrap('<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z"/><path d="M9 9.8a4.6 4.6 0 0 0 0 4.4"/>'),
    settings:wrap('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.6 12H2.2M21.8 12h-2.4M6.8 6.8 5 5M19 19l-1.8-1.8M6.8 17.2 5 19M19 5l-1.8 1.8"/>'),
    code:    wrap('<path d="m9 8-5 4 5 4"/><path d="m15 8 5 4-5 4"/>'),
    trash:   wrap('<path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/>'),
    check:   wrap('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    close:   wrap('<path d="M6 6l12 12M18 6 6 18"/>'),
    music:   wrap('<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'),
    volume:  wrap('<path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4v-5Z"/><path d="M15.5 9a4 4 0 0 1 0 6"/>'),
    layers:  wrap('<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>'),
    bell:    wrap('<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z"/><path d="M10 19a2 2 0 0 0 4 0"/>'),
    calendar:wrap('<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    users:   wrap('<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.5a3 3 0 0 1 0 5.6M18 20a6 6 0 0 0-3-5.2"/>'),
    rocket:  wrap('<path d="M12 3c3.5 2 5.5 5.5 5.5 9.5L14 16h-4l-3.5-3.5C6.5 8.5 8.5 5 12 3Z"/><circle cx="12" cy="9" r="1.6"/><path d="M9 17.5 7 21l3.5-1.5M15 17.5 17 21l-3.5-1.5"/>'),
    shield:  wrap('<path d="M12 3 5 6v6c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>'),
    chart:   wrap('<path d="M4 20h16"/><rect x="5.5" y="11" width="3" height="7" rx="1"/><rect x="10.5" y="7" width="3" height="11" rx="1"/><rect x="15.5" y="13" width="3" height="5" rx="1"/>'),
    mail:    wrap('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6 8.5-6"/>'),
    send:    wrap('<path d="M21 3 10.5 13.5"/><path d="M21 3l-6.5 18-4-8-8-4L21 3Z"/>'),
    globe:   wrap('<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z"/>'),
    book:    wrap('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5Z"/>'),
    edit:    wrap('<path d="M4 20h4l10-10-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>'),
  };

  /** 返回指定名称的图标 SVG 字符串 */
  function get(name, size) {
    const svg = map[name] || map.info;
    return size ? svg.replace('width="18" height="18"', 'width="' + size + '" height="' + size + '"') : svg;
  }
  return { get: get, has: (n) => !!map[n], map: map };
})();
