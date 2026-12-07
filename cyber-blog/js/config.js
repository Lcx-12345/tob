/* ============================================================
 * config.js —— 全站全局配置中心
 * 职责：站点元信息、存储键名、默认设置、内置壁纸、公告等
 *       所有模块统一从 CBConfig 读取配置，便于集中维护
 * ============================================================ */
window.CBConfig = {
  /* ---------- 站点基础信息 ---------- */
  site: {
    name: 'NEBULA·星核',                    // 站点名称（LOGO 主标题）
    nameEn: 'NEBULA CORE BLOG',            // 英文副标题
    slogan: 'CODE THE GALAXY · 以代码丈量星海',  // 站点标语
    signature: '在比特与光子之间，记录每一次思想的跃迁。', // 个性签名
    author: '星核船长',                      // 站长昵称
    authorTitle: '全栈工程师 / 星际旅行爱好者 / 开源贡献者', // 作者头衔
    birthDate: '2023-01-01',               // 建站日期（用于计算运行天数）
    description: '一个运行在浏览器中的赛博科幻风个人博客，纯前端 + 本地存储实现。'
  },

  /* ---------- LocalStorage / SessionStorage 统一键名 ---------- */
  keys: {
    theme: 'cb_theme',             // 主题偏好
    settings: 'cb_settings',       // 偏好设置（音效/音量/壁纸/权限/阅读配置）
    likes: 'cb_likes',             // 点赞记录 {articleId: 时间戳}
    favs: 'cb_favs',               // 收藏记录 {articleId: 时间戳}
    comments: 'cb_comments',       // 文章评论 {articleId: [{id,name,text,time,ip}]}
    messages: 'cb_messages',       // 留言板 [{id,name,text,time}]
    msgLikes: 'cb_msg_likes',      // 留言点赞 {msgId: ts}
    history: 'cb_history',         // 浏览轨迹 [{id,title,tag,time}]
    stats: 'cb_stats',             // 访问统计 {total, first, last, days:{}}
    readTime: 'cb_read_time',      // 阅读时长 {articleId: 秒}
    articleViews: 'cb_article_views', // 本地追加浏览量 {id: n}
    viewLimit: 'cb_view_limit',    // 防刷屏时间戳
    visitSession: 'cb_visit_session' // 会话级访问标记（SessionStorage）
  },

  /* ---------- 默认偏好设置（首次访问初始化） ---------- */
  defaultSettings: {
    theme: 'dark',            // 当前主题：dark/light/green/cyber
    wallpaper: 'nebula',      // 当前壁纸：nebula/aurora/matrix/grid/none
    soundOn: true,            // 音效总开关
    volume: 0.4,              // 音效音量 0~1
    allowCopy: true,          // 允许复制文本
    allowSaveImg: true,       // 允许图片另存（右键菜单）
    artFontSize: 100,         // 正文字号百分比（详情页独立面板可改）
    artLineHeight: 190,       // 正文行高百分比
    artLetterSpacing: 2,      // 正文字间距（0.01em 单位）
    artBrightness: 100        // 正文背景亮度百分比
  },

  /* ---------- 业务规则常量 ---------- */
  rules: {
    pageSize: 6,                 // 首页每页文章数
    likeCooldown: 800,           // 点赞防连点间隔 ms
    commentCooldown: 30000,      // 评论防刷屏间隔 ms
    messageCooldown: 30000,      // 留言防刷屏间隔 ms
    commentMinLen: 2,            // 评论最小字数
    commentMaxLen: 500,          // 评论最大字数
    nameMinLen: 2,               // 昵称最小长度
    nameMaxLen: 16,              // 昵称最大长度
    messageMaxLen: 300,          // 留言最大字数
    searchDebounce: 220          // 搜索联想防抖 ms
  },

  /* ---------- 内置科技风壁纸（body 背景叠加层，纯 CSS 渐变实现） ---------- */
  wallpapers: [
    { id: 'nebula',  name: '深空星云', css:
      'radial-gradient(1100px 520px at 85% -5%, rgba(180,77,255,.16), transparent 60%),' +
      'radial-gradient(900px 480px at -10% 30%, rgba(77,124,255,.14), transparent 60%),' +
      'radial-gradient(1000px 600px at 55% 110%, rgba(0,229,255,.10), transparent 55%)' },
    { id: 'aurora',  name: '极光', css:
      'radial-gradient(900px 500px at 10% -10%, rgba(45,255,179,.14), transparent 60%),' +
      'radial-gradient(1000px 600px at 90% 20%, rgba(0,229,255,.12), transparent 60%),' +
      'radial-gradient(800px 500px at 50% 110%, rgba(180,77,255,.10), transparent 55%)' },
    { id: 'sunset',  name: '赛博落日', css:
      'radial-gradient(1000px 560px at 80% 100%, rgba(255,138,61,.16), transparent 60%),' +
      'radial-gradient(900px 480px at 15% -10%, rgba(255,77,109,.12), transparent 60%),' +
      'radial-gradient(800px 400px at 50% 40%, rgba(180,77,255,.08), transparent 60%)' },
    { id: 'matrix',  name: '矩阵雨', css:
      'radial-gradient(700px 400px at 50% 0%, rgba(45,255,179,.10), transparent 60%),' +
      'repeating-linear-gradient(90deg, rgba(45,255,179,.045) 0 1px, transparent 1px 46px),' +
      'repeating-linear-gradient(0deg, rgba(45,255,179,.045) 0 1px, transparent 1px 46px)' },
    { id: 'none',    name: '纯净', css: 'none' }
  ],

  /* ---------- 站点公告（跑马灯内容） ---------- */
  notices: [
    '🚀 欢迎登陆 NEBULA·星核 —— 纯前端赛博博客空间站',
    '💡 全站数据由 LocalStorage 驱动，点赞收藏评论刷新不丢失',
    '🎨 支持四套主题一键切换，右下角工具栏可自定义壁纸与音效',
    '📌 收藏文章后可在「个人收藏」页统一管理，支持批量操作'
  ],

  /* ---------- 社交链接（关于页/侧栏使用，# 表示演示占位） ---------- */
  socials: [
    { name: 'GitHub',   icon: '🐙', url: 'https://github.com' },
    { name: '掘金',     icon: '💎', url: 'https://juejin.cn' },
    { name: 'B站',      icon: '📺', url: 'https://bilibili.com' },
    { name: '邮箱',     icon: '📮', url: 'mailto:captain@nebula.dev' }
  ]
};
