/* ============================================================================
 *  NEBULA BLOG · 本地持久化层 store.js
 * ----------------------------------------------------------------------------
 *  职责：
 *    1. 封装 LocalStorage / SessionStorage，file:// 场景下自动降级为内存存储
 *    2. 提供主题 / 壁纸 / 特效配置、点赞收藏集合、评论、留言、
 *       访问统计、浏览历史、冷却记录、离线缓存等读写接口
 *    3. 提供防重复提交、冷却判定、缓存读写等能力
 *  依赖：config.js
 * ==========================================================================*/
window.App = window.App || {};

App.store = (function () {
  'use strict';

  const K = App.cfg.keys;

  /* ---------------------------------------------------------------------------
   * 一、存储适配器
   *   file:// 直接双击打开时，部分浏览器会禁用 localStorage（SecurityError），
   *   因此这里做「可用性探测 + 内存兜底」，保证任何环境下功能都不中断。
   * -------------------------------------------------------------------------*/
  function probe(win) {
    try {
      const t = '__nebula_probe__';
      win.setItem(t, '1');
      win.removeItem(t);
      return true;
    } catch (e) {
      return false;
    }
  }

  /** 内存存储兜底实现 */
  function memoryStore() {
    const map = {};
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
      setItem: function (k, v) { map[k] = String(v); },
      removeItem: function (k) { delete map[k]; },
      key: function (i) { return Object.keys(map)[i] || null; },
      get length() { return Object.keys(map).length; },
    };
  }

  const lsOK = probe(window.localStorage);
  const ssOK = probe(window.sessionStorage);

  const LS = lsOK ? window.localStorage : memoryStore();
  const SS = ssOK ? window.sessionStorage : memoryStore();

  /** 存储不可用时给出一次提醒（避免刷屏） */
  let warned = false;
  function warnOnce() {
    if (warned || lsOK) return;
    warned = true;
    console.warn('[NEBULA] 当前环境无法使用 localStorage，数据将仅保存在内存中，刷新后丢失。');
  }

  /* ---------------------------------------------------------------------------
   * 二、基础读写
   * -------------------------------------------------------------------------*/
  /** 读取 JSON，失败返回默认值 */
  function getJSON(key, def) {
    try {
      const raw = LS.getItem(key);
      if (raw === null || raw === undefined) return def;
      return JSON.parse(raw);
    } catch (e) {
      return def;
    }
  }

  /** 写入 JSON，失败静默忽略 */
  function setJSON(key, val) {
    try {
      LS.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      warnOnce();
      return false;
    }
  }

  /** 读取会话级 JSON */
  function getSJSON(key, def) {
    try {
      const raw = SS.getItem(key);
      if (raw === null || raw === undefined) return def;
      return JSON.parse(raw);
    } catch (e) { return def; }
  }

  /** 写入会话级 JSON */
  function setSJSON(key, val) {
    try { SS.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }

  /** 移除键 */
  function remove(key) { try { LS.removeItem(key); } catch (e) { /* 忽略 */ } }

  /* ---------------------------------------------------------------------------
   * 三、集合型数据（点赞 / 收藏）
   * -------------------------------------------------------------------------*/
  /** 读取集合，返回数组 */
  function getSet(key) {
    const v = getJSON(key, []);
    return Array.isArray(v) ? v : [];
  }

  /** 保存集合 */
  function setSet(key, arr) { return setJSON(key, Array.isArray(arr) ? arr : []); }

  /** 集合中是否包含 id */
  function has(set, id) { return set.indexOf(id) > -1; }

  /* ---------------------------------------------------------------------------
   * 四、配置：主题 / 壁纸 / 特效 / 阅读参数
   * -------------------------------------------------------------------------*/
  /** 获取当前主题（默认深空暗黑） */
  function getTheme() {
    const t = LS.getItem(K.theme);
    const valid = App.cfg.themes.some(function (x) { return x.key === t; });
    return valid ? t : 'dark';
  }

  /** 设置主题并持久化 */
  function setTheme(key) {
    if (!App.cfg.themes.some(function (x) { return x.key === key; })) return false;
    LS.setItem(K.theme, key);
    return true;
  }

  /** 获取当前壁纸 */
  function getWallpaper() {
    const w = LS.getItem(K.wallpaper);
    const valid = App.cfg.wallpapers.some(function (x) { return x.key === w; });
    return valid ? w : 'nebula';
  }

  /** 设置壁纸 */
  function setWallpaper(key) {
    if (!App.cfg.wallpapers.some(function (x) { return x.key === key; })) return false;
    LS.setItem(K.wallpaper, key);
    return true;
  }

  /** 获取特效开关配置（与默认配置合并） */
  function getFx() {
    const saved = getJSON(K.fx, {});
    const fx = {};
    Object.keys(App.cfg.fx).forEach(function (k) {
      fx[k] = saved[k] === undefined ? App.cfg.fx[k] : !!saved[k];
    });
    return fx;
  }

  /** 保存特效开关配置 */
  function setFx(obj) { return setJSON(K.fx, obj); }

  /** 读取阅读设置（字体大小 / 行距 / 字距 / 亮度） */
  function getReadSetting() {
    return getJSON(K.readSetting, {
      fontSize: 16, lineHeight: 1.9, letterSpace: 0.02, brightness: 1, eyeCare: false,
    });
  }

  /** 保存阅读设置 */
  function setReadSetting(obj) { return setJSON(K.readSetting, obj); }

  /* ---------------------------------------------------------------------------
   * 五、点赞 / 收藏
   * -------------------------------------------------------------------------*/
  /** 获取已点赞文章 id 列表 */
  function getLiked() { return getSet(K.liked); }

  /** 获取已收藏文章 id 列表 */
  function getCollected() { return getSet(K.collected); }

  /** 切换点赞状态，返回切换后的状态 */
  function toggleLike(id) {
    const list = getLiked();
    const i = list.indexOf(id);
    if (i > -1) { list.splice(i, 1); setSet(K.liked, list); return false; }
    list.push(id); setSet(K.liked, list); return true;
  }

  /** 切换收藏状态，返回切换后的状态 */
  function toggleCollect(id) {
    const list = getCollected();
    const i = list.indexOf(id);
    if (i > -1) { list.splice(i, 1); setSet(K.collected, list); return false; }
    list.push(id); setSet(K.collected, list); return true;
  }

  /** 批量取消收藏（传入 id 数组） */
  function removeCollected(ids) {
    const set = ids.slice();
    const list = getCollected().filter(function (id) { return set.indexOf(id) < 0; });
    setSet(K.collected, list);
    return list;
  }

  /* ---------------------------------------------------------------------------
   * 六、评论（按文章 id 分组存储）
   *   结构：{ [articleId]: [ {id, nick, text, time, likes, mine} ] }
   *   用户自己发布的评论带有 mine 标记，界面上显示删除按钮。
   * -------------------------------------------------------------------------*/
  function getAllComments() { return getJSON(K.comments, {}); }

  /** 获取某篇文章的全部评论（含种子数据 + 本地数据，按时间升序） */
  function getComments(articleId) {
    const local = getAllComments();
    const mine = Array.isArray(local[articleId]) ? local[articleId] : [];
    const art = App.data.getArticle(articleId);
    const seed = art ? App.data.seedComments(art) : [];
    return seed.concat(mine).sort(function (a, b) { return a.time - b.time; });
  }

  /** 添加评论 */
  function addComment(articleId, obj) {
    const all = getAllComments();
    if (!all[articleId]) all[articleId] = [];
    const item = {
      id: App.util.uid('c'),
      nick: obj.nick,
      text: obj.text,
      time: obj.time || Date.now(),
      likes: 0,
      mine: true,
    };
    all[articleId].push(item);
    setJSON(K.comments, all);
    return item;
  }

  /** 删除自己发布的评论 */
  function removeComment(articleId, commentId) {
    const all = getAllComments();
    if (!all[articleId]) return false;
    const before = all[articleId].length;
    all[articleId] = all[articleId].filter(function (c) { return c.id !== commentId; });
    if (all[articleId].length === before) return false;
    setJSON(K.comments, all);
    return true;
  }

  /** 给评论点赞（本地记录） */
  function likeComment(articleId, commentId) {
    const all = getAllComments();
    if (!all[articleId]) return false;
    const c = all[articleId].filter(function (x) { return x.id === commentId; })[0];
    if (!c) return false;
    c.likes = (c.likes || 0) + 1;
    setJSON(K.comments, all);
    return c.likes;
  }

  /* ---------------------------------------------------------------------------
   * 七、留言板
   * -------------------------------------------------------------------------*/
  /** 获取全部留言（种子 + 本地） */
  function getMessages() {
    const local = getJSON(K.messages, []);
    return App.data.seedMessages.concat(local).sort(function (a, b) {
      return new Date(b.time).getTime() - new Date(a.time).getTime();
    });
  }

  /** 提交留言 */
  function addMessage(nick, text) {
    const list = getJSON(K.messages, []);
    const item = {
      id: App.util.uid('m'),
      nick: nick,
      text: text,
      time: App.util.formatDate(Date.now(), true),
      likes: 0,
      mine: true,
    };
    list.push(item);
    setJSON(K.messages, list);
    return item;
  }

  /** 删除自己的留言 */
  function removeMessage(id) {
    const list = getJSON(K.messages, []);
    const next = list.filter(function (m) { return m.id !== id; });
    setJSON(K.messages, next);
    return next.length !== list.length;
  }

  /** 留言点赞 */
  function likeMessage(id) {
    const list = getJSON(K.messages, []);
    const m = list.filter(function (x) { return x.id === id; })[0];
    if (!m) return 0;
    m.likes = (m.likes || 0) + 1;
    setJSON(K.messages, list);
    return m.likes;
  }

  /* ---------------------------------------------------------------------------
   * 八、访问统计
   *   visits: { total: 累计访问人次 }
   *   daily : { 'YYYY-MM-DD': 当日访问数 }
   * -------------------------------------------------------------------------*/
  /** 记录一次访问（每次进入页面 +1，同一天内累计） */
  function trackVisit() {
    const today = App.util.formatDate(Date.now());
    const total = (getJSON(K.visits, 0) || 0) + 1;
    setJSON(K.visits, total);

    const daily = getJSON(K.daily, {});
    daily[today] = (daily[today] || 0) + 1;
    // 清理过期数据，只保留最近 N 天
    const keep = App.cfg.biz.visitKeepDays;
    const keys = Object.keys(daily).sort();
    while (keys.length > keep) { delete daily[keys.shift()]; }
    setJSON(K.daily, daily);

    return { total: total, today: daily[today] || 1 };
  }

  /** 读取访问统计 */
  function getVisits() {
    const daily = getJSON(K.daily, {});
    const today = App.util.formatDate(Date.now());
    return {
      total: getJSON(K.visits, 0) || 0,
      today: daily[today] || 0,
      daily: daily,
      days: Object.keys(daily).length,
    };
  }

  /* ---------------------------------------------------------------------------
   * 九、浏览历史（访客行为记录）
   *   结构：[{ id, title, time }]，用于「近期热门浏览」与偏好推荐
   * -------------------------------------------------------------------------*/
  function getHistory() { return getJSON(K.history, []); }

  /** 记录一次浏览 */
  function pushHistory(id, title) {
    const list = getHistory().filter(function (h) { return h.id !== id; });
    list.unshift({ id: id, title: title, time: Date.now() });
    setJSON(K.history, list.slice(0, App.cfg.biz.hotViewLimit));
    return list;
  }

  /** 清空历史 */
  function clearHistory() { remove(K.history); return []; }

  /* ---------------------------------------------------------------------------
   * 十、阅读时长统计（单篇文章累计阅读秒数）
   * -------------------------------------------------------------------------*/
  function getViewCount() { return getJSON(K.viewCount, {}); }

  /** 累加阅读秒数 */
  function addReadTime(id, sec) {
    const map = getViewCount();
    map[id] = (map[id] || 0) + sec;
    setJSON(K.viewCount, map);
    return map[id];
  }

  /* ---------------------------------------------------------------------------
   * 十一、昵称记忆
   * -------------------------------------------------------------------------*/
  function getNickname() { return LS.getItem(K.nickname) || ''; }
  function setNickname(v) { try { LS.setItem(K.nickname, v); } catch (e) { /* 忽略 */ } }

  /* ---------------------------------------------------------------------------
   * 十二、冷却 / 防重复机制
   *   cooldown: { [action+id]: 时间戳 }
   *   用于限制短时间内的重复点赞、重复评论、重复留言等操作。
   * -------------------------------------------------------------------------*/
  /** 判断某个动作是否处于冷却中，返回剩余毫秒数（0 表示可执行） */
  function cooldownLeft(action, id, wait) {
    const map = getJSON(K.cooldown, {});
    const key = action + ':' + (id || '');
    const last = map[key] || 0;
    const diff = Date.now() - last;
    return diff < wait ? wait - diff : 0;
  }

  /** 记录一次动作时间戳（进入冷却） */
  function markCooldown(action, id) {
    const map = getJSON(K.cooldown, {});
    map[action + ':' + (id || '')] = Date.now();
    // 清理超过 1 天的记录，避免无限增长
    const now = Date.now();
    Object.keys(map).forEach(function (k) { if (now - map[k] > 86400000) delete map[k]; });
    setJSON(K.cooldown, map);
  }

  /* ---------------------------------------------------------------------------
   * 十三、离线缓存（缓存页面数据 / 高频文章）
   * -------------------------------------------------------------------------*/
  /** 写入缓存 */
  function setCache(key, val) {
    const map = getJSON(K.cache, {});
    map[key] = { t: Date.now(), v: val };
    setJSON(K.cache, map);
  }

  /** 读取缓存（带最大有效期判断，单位毫秒） */
  function getCache(key, maxAge) {
    const map = getJSON(K.cache, {});
    const item = map[key];
    if (!item) return null;
    if (maxAge && Date.now() - item.t > maxAge) return null;
    return item.v;
  }

  /* ---------------------------------------------------------------------------
   * 十四、统计数据汇总
   * -------------------------------------------------------------------------*/
  /** 汇总全站统计数据 */
  function stats() {
    const arts = App.data.articles;
    const comments = getAllComments();
    let localComments = 0;
    Object.keys(comments).forEach(function (k) { localComments += comments[k].length; });

    let seedComments = 0;
    arts.forEach(function (a) { seedComments += Math.min(a.comments, 6); });

    const baseLikes = arts.reduce(function (s, a) { return s + a.likes; }, 0);
    const baseCollects = arts.reduce(function (s, a) { return s + a.collects; }, 0);
    const visits = getVisits();

    return {
      days: App.util.daysBetween(App.cfg.site.since) + 1,
      visits: visits.total,
      todayVisitors: visits.today,
      articles: arts.length,
      comments: seedComments + localComments,
      likes: baseLikes + getLiked().length,
      collects: baseCollects + getCollected().length,
    };
  }

  /* ---------------------------------------------------------------------------
   * 十五、清空全部本地数据（关于页提供入口）
   * -------------------------------------------------------------------------*/
  function clearAll() {
    Object.keys(K).forEach(function (k) {
      if (k === 'prefix') return;
      try { LS.removeItem(K[k]); } catch (e) { /* 忽略 */ }
    });
    try { SS.clear(); } catch (e) { /* 忽略 */ }
  }

  return {
    // 原始存储（便于扩展）
    LS: LS, SS: SS, lsOK: lsOK,
    // 通用
    getJSON: getJSON, setJSON: setJSON, getSJSON: getSJSON, setSJSON: setSJSON, remove: remove,
    // 配置
    getTheme: getTheme, setTheme: setTheme,
    getWallpaper: getWallpaper, setWallpaper: setWallpaper,
    getFx: getFx, setFx: setFx,
    getReadSetting: getReadSetting, setReadSetting: setReadSetting,
    // 互动
    getLiked: getLiked, getCollected: getCollected,
    toggleLike: toggleLike, toggleCollect: toggleCollect, removeCollected: removeCollected,
    // 评论 / 留言
    getComments: getComments, addComment: addComment, removeComment: removeComment, likeComment: likeComment,
    getMessages: getMessages, addMessage: addMessage, removeMessage: removeMessage, likeMessage: likeMessage,
    // 统计与历史
    trackVisit: trackVisit, getVisits: getVisits,
    getHistory: getHistory, pushHistory: pushHistory, clearHistory: clearHistory,
    getViewCount: getViewCount, addReadTime: addReadTime,
    getNickname: getNickname, setNickname: setNickname,
    // 冷却 / 缓存 / 汇总
    cooldownLeft: cooldownLeft, markCooldown: markCooldown,
    setCache: setCache, getCache: getCache,
    stats: stats, clearAll: clearAll,
  };
})();
