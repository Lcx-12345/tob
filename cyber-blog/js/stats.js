/* ============================================================
 * stats.js —— 全站数据统计与可视化模块
 * 统计：建站运行天数、累计访问人次、当日访客、模拟在线人数、
 *       文章总数、评论总数、点赞总数、收藏总数
 * 数据源：CBConfig（建站日）+ CBData（内容）+ CBStore（行为）
 * ============================================================ */
(function () {
  'use strict';
  const U = window.CBUtil;

  const Stats = {
    /** 页面加载即记录一次访问（会话级去重） */
    record() {
      return window.CBStore.recordVisit();
    },

    /** 汇总当前全站统计快照 */
    snapshot() {
      const store = window.CBStore.getStats();
      const today = new Date().toISOString().slice(0, 10);
      const data = window.CBData;
      const articles = data.all();
      return {
        runDays: Math.max(1, Math.ceil((Date.now() - new Date(window.CBConfig.site.birthDate + 'T00:00:00').getTime()) / 86400000)),
        totalVisits: store.total,
        todayVisits: store.days[today] || 0,
        articleCount: articles.length,
        commentCount: articles.reduce((s, a) => s + data.comments(a), 0),
        likeCount: data.totalLikes(),
        favCount: data.totalFavs(),
        readCount: articles.reduce((s, a) => s + data.views(a), 0)
      };
    },

    /**
     * 将统计渲染到指定容器（数字滚动动画）
     * @param {HTMLElement} container 含 [data-stat] 标记的容器
     */
    render(container) {
      const s = this.snapshot();
      const map = {
        'run-days': s.runDays,
        'total-visits': s.totalVisits,
        'today-visits': s.todayVisits,
        'article-count': s.articleCount,
        'comment-count': s.commentCount,
        'like-count': s.likeCount,
        'fav-count': s.favCount,
        'read-count': s.readCount
      };
      Object.keys(map).forEach(key => {
        const node = container.querySelector(`[data-stat="${key}"]`);
        if (node) U.countUp(node, map[key]);
      });
      // 每 30 秒自动刷新一次数字（模拟实时性）
      if (!this._timer) {
        this._timer = setInterval(() => {
          if (document.hidden) return;
          const sn = this.snapshot();
          const safe = container.isConnected ? container : null;
          if (!safe) { clearInterval(this._timer); this._timer = null; return; }
          Object.keys(map).forEach(key => {
            const node = safe.querySelector(`[data-stat="${key}"]`);
            if (node) U.countUp(node, sn[key === 'run-days' ? key : key] , 500);
          });
        }, 30000);
      }
    },

    /**
     * 模拟实时在线人数（基于时段的正弦波动 + 随机抖动）
     * @param {HTMLElement} node 数字显示节点
     */
    simulateOnline(node) {
      if (!node) return;
      const base = () => {
        const h = new Date().getHours();
        // 时段系数：深夜低、午间与晚间高
        const peak = Math.sin(((h - 3) / 24) * Math.PI * 2) * 0.5 + 0.5;
        return Math.round(3 + peak * 12 + Math.random() * 4);
      };
      const update = () => {
        node.textContent = base();
        node.classList.remove('cb-anim-pop');
        void node.offsetWidth;
        node.classList.add('cb-anim-pop');
      };
      update();
      setInterval(() => { if (!document.hidden) update(); }, 30000);
    }
  };

  window.CBStats = Stats;
})();
