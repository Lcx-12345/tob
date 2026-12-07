/* ============================================================
 * store.js —— 本地数据持久化层
 * 职责：统一封装 LocalStorage / SessionStorage 读写，
 *       提供点赞、收藏、评论、留言、历史、统计、设置等业务存取 API
 * 特性：JSON 安全解析、变更自动派发自定义事件、防呆容错
 * ============================================================ */
(function () {
  'use strict';

  const K = window.CBConfig.keys;

  /** 内部通用读取：解析 JSON，失败返回 fallback */
  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null || raw === undefined) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      console.warn('[Store] 读取失败:', key, e);
      return fallback;
    }
  }

  /** 内部通用写入：序列化写入并派发存储变更事件 */
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      // 派发自定义事件，便于跨模块响应数据变化
      window.dispatchEvent(new CustomEvent('cb:store-change', { detail: { key } }));
      return true;
    } catch (e) {
      console.warn('[Store] 写入失败:', key, e);
      return false;
    }
  }

  const Store = {
    /* ============ 偏好设置 ============ */
    /** 读取完整设置对象（与默认值合并，保证新增字段有兜底） */
    getSettings() {
      return Object.assign({}, window.CBConfig.defaultSettings, read(K.settings, {}));
    },
    /** 合并写入部分设置字段 */
    patchSettings(patch) {
      const next = Object.assign(this.getSettings(), patch);
      write(K.settings, next);
      return next;
    },

    /* ============ 主题 ============ */
    getTheme() { return read(K.theme, null); },
    setTheme(t) { write(K.theme, t); },

    /* ============ 点赞 ============ */
    /** @returns {Object} {articleId: timestamp} */
    getLikes() { return read(K.likes, {}); },
    /** 是否已点赞 */
    isLiked(id) { return !!this.getLikes()[id]; },
    /** 点赞 / 取消点赞，返回最新状态 */
    toggleLike(id) {
      const likes = this.getLikes();
      if (likes[id]) delete likes[id]; else likes[id] = Date.now();
      write(K.likes, likes);
      return !!likes[id];
    },

    /* ============ 收藏 ============ */
    getFavs() { return read(K.favs, {}); },
    isFaved(id) { return !!this.getFavs()[id]; },
    toggleFav(id) {
      const favs = this.getFavs();
      if (favs[id]) delete favs[id]; else favs[id] = Date.now();
      write(K.favs, favs);
      return !!favs[id];
    },
    /** 批量取消收藏 @param {string[]} ids */
    removeFavs(ids) {
      const favs = this.getFavs();
      ids.forEach(id => delete favs[id]);
      write(K.favs, favs);
    },

    /* ============ 文章评论 ============ */
    getComments(articleId) { return read(K.comments, {})[articleId] || []; },
    /** 追加一条评论，返回新列表 */
    addComment(articleId, comment) {
      const all = read(K.comments, {});
      if (!all[articleId]) all[articleId] = [];
      all[articleId].push(comment);
      write(K.comments, all);
      return all[articleId];
    },
    /** 删除指定评论 */
    removeComment(articleId, commentId) {
      const all = read(K.comments, {});
      all[articleId] = (all[articleId] || []).filter(c => c.id !== commentId);
      write(K.comments, all);
      return all[articleId];
    },
    /** 全站评论总数（统计模块用） */
    totalComments() {
      const all = read(K.comments, {});
      return Object.values(all).reduce((s, arr) => s + arr.length, 0);
    },

    /* ============ 留言板 ============ */
    getMessages() { return read(K.messages, []); },
    addMessage(msg) {
      const list = this.getMessages();
      list.unshift(msg); // 新留言置顶
      write(K.messages, list);
      return list;
    },
    removeMessage(msgId) {
      const list = this.getMessages().filter(m => m.id !== msgId);
      write(K.messages, list);
      return list;
    },
    /* 留言点赞 */
    getMsgLikes() { return read(K.msgLikes, {}); },
    toggleMsgLike(msgId) {
      const likes = this.getMsgLikes();
      if (likes[msgId]) delete likes[msgId]; else likes[msgId] = Date.now();
      write(K.msgLikes, likes);
      return !!likes[msgId];
    },

    /* ============ 浏览轨迹（行为记录） ============ */
    getHistory() { return read(K.history, []); },
    /** 记录一次文章浏览（同文章短时间去重，最多保留 50 条） */
    pushHistory(item) {
      let list = this.getHistory().filter(h => !(h.id === item.id && Date.now() - h.time < 30 * 60 * 1000));
      list.unshift(item);
      list = list.slice(0, 50);
      write(K.history, list);
    },
    clearHistory() { write(K.history, []); },

    /* ============ 站点访问统计 ============ */
    getStats() {
      return read(K.stats, { total: 0, first: Date.now(), last: null, days: {} });
    },
    /**
     * 记录一次访问（会话级去重：同一会话多次刷新不重复计数）
     * 返回最新统计对象
     */
    recordVisit() {
      const sKey = K.visitSession;
      const stats = this.getStats();
      const today = new Date().toISOString().slice(0, 10);
      // SessionStorage 标记：本次会话已计入
      const visited = sessionStorage.getItem(sKey);
      if (!visited) {
        stats.total += 1;
        stats.last = Date.now();
        stats.days[today] = (stats.days[today] || 0) + 1;
        // 只保留近 90 天明细，避免无限膨胀
        const keys = Object.keys(stats.days).sort();
        while (keys.length > 90) delete stats.days[keys.shift()];
        write(K.stats, stats);
        try { sessionStorage.setItem(sKey, String(Date.now())); } catch (e) { /* 隐私模式忽略 */ }
      }
      return stats;
    },

    /* ============ 阅读时长 ============ */
    getReadTimes() { return read(K.readTime, {}); },
    /** 累加某文章阅读秒数 */
    addReadTime(articleId, seconds) {
      const map = this.getReadTimes();
      map[articleId] = (map[articleId] || 0) + seconds;
      write(K.readTime, map);
    },

    /* ============ 本地追加浏览量 ============ */
    getViewAdds() { return read(K.articleViews, {}); },
    /** 给文章追加一次浏览量（每次进入详情页调用） */
    addView(articleId) {
      const map = this.getViewAdds();
      map[articleId] = (map[articleId] || 0) + 1;
      write(K.articleViews, map);
    },

    /* ============ 防刷屏限流 ============ */
    /** 检查某动作是否处于冷却中，未冷却则记录并放行 */
    checkCooldown(action, ms) {
      const map = read(K.viewLimit, {});
      const now = Date.now();
      if (map[action] && now - map[action] < ms) return false;
      map[action] = now;
      write(K.viewLimit, map);
      return true;
    }
  };

  window.CBStore = Store;
})();
