/* ============================================================================
 *  NEBULA BLOG · 模拟业务数据层 data.js
 * ----------------------------------------------------------------------------
 *  职责：
 *    1. 提供 40 篇覆盖不同分类 / 标签 / 热度 / 长度的模拟文章元数据
 *    2. 提供分类、标签、作者清单及标签热度统计
 *    3. 提供评论种子数据、留言板种子数据
 *    4. 提供正文生成器 buildBody()：按文章结构动态拼装包含
 *       段落 / 小标题 / 有序无序列表 / 引用 / 代码块 / 表格 / 图片的正文 HTML
 *    5. 提供 SVG 封面 / 配图生成器（data URI），保证离线可用并支持懒加载与灯箱
 *  依赖：config.js（需先加载，使用 App.util）
 * ==========================================================================*/
window.App = window.App || {};

App.data = (function () {
  'use strict';

  /* ---------------------------------------------------------------------------
   * 一、基础工具：确定性哈希 + 伪随机数
   * 说明：正文生成必须保证「同一篇文章每次打开内容一致」，
   *      因此使用以文章 id 为种子的伪随机序列，而不是 Math.random()。
   * -------------------------------------------------------------------------*/
  /** 字符串哈希（FNV-1a 简化版），返回 32 位无符号整数 */
  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h >>> 0;
  }

  /** 线性同余伪随机生成器（mulberry32），可重复序列 */
  function seeded(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** 从数组中按伪随机取一项 */
  function pick(rnd, arr) { return arr[Math.floor(rnd() * arr.length) % arr.length]; }

  /** 从数组中不重复地取 n 项 */
  function pickN(rnd, arr, n) {
    const pool = arr.slice();
    const out = [];
    for (let i = 0; i < n && pool.length; i++) {
      out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    }
    return out;
  }

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  /* ---------------------------------------------------------------------------
   * 二、分类与作者清单
   * -------------------------------------------------------------------------*/
  const categories = [
    { key: 'ai',      name: '人工智能', desc: '模型、推理与机器意识' },
    { key: 'space',   name: '深空探索', desc: '行星、轨道与星际航路' },
    { key: 'front',   name: '前端工程', desc: '架构、性能与工程实践' },
    { key: 'cyber',   name: '赛博文化', desc: '朋克美学与数字亚文化' },
    { key: 'design',  name: '视觉设计', desc: '界面、动效与图形语言' },
    { key: 'system',  name: '系统设计', desc: '分布式、边缘与基础设施' },
    { key: 'life',    name: '数字生活', desc: '工具、效率与独立开发' },
    { key: 'open',    name: '开源观察', desc: '社区、协议与许可证' },
  ];

  const authors = [
    { id: 'caixia', name: '彩霞',   role: '站长 / 首席架构',       initial: '彩', hue: 190 },
    { id: 'nova',   name: 'Nova',   role: '深空观测站撰稿人',       initial: 'N',  hue: 265 },
    { id: 'zero',   name: '零号拾荒者', role: '废土观察 / 赛博文化', initial: '零', hue: 20  },
    { id: 'silica', name: '硅基漫游者', role: '芯片与硬件研究员',   initial: '硅', hue: 150 },
    { id: 'k7',     name: 'K-7',    role: '系统与基础设施工程师',   initial: 'K',  hue: 45  },
    { id: 'echo',   name: 'Echo',   role: '动效与视觉设计师',       initial: 'E',  hue: 310 },
  ];

  /* ---------------------------------------------------------------------------
   * 三、标签字典（拼音首字母用于「简拼」检索模式）
   * -------------------------------------------------------------------------*/
  const tagDict = [
    { name: '人工智能', abbr: 'rgzn', hue: 190 },
    { name: '神经网络', abbr: 'sjwl', hue: 200 },
    { name: '大模型',   abbr: 'dmdx', hue: 205 },
    { name: '芯片架构', abbr: 'xpjg', hue: 150 },
    { name: '深空探索', abbr: 'skts', hue: 260 },
    { name: '行星科学', abbr: 'xxkx', hue: 270 },
    { name: '航天工程', abbr: 'htgc', hue: 285 },
    { name: '前端工程', abbr: 'qdgc', hue: 190 },
    { name: '性能优化', abbr: 'xnyh', hue: 195 },
    { name: '架构实践', abbr: 'jgsc', hue: 175 },
    { name: 'JavaScript', abbr: 'javascript', hue: 45 },
    { name: 'CSS3',    abbr: 'css3', hue: 200 },
    { name: '工程化',   abbr: 'gch', hue: 160 },
    { name: '赛博朋克', abbr: 'jbpk', hue: 320 },
    { name: '科幻文学', abbr: 'skwx', hue: 300 },
    { name: '数字生活', abbr: 'szsh', hue: 30 },
    { name: '独立开发', abbr: 'dkkf', hue: 25 },
    { name: '效率工具', abbr: 'xlgj', hue: 40 },
    { name: '视觉设计', abbr: 'sjsj', hue: 330 },
    { name: '动效设计', abbr: 'dxsj', hue: 340 },
    { name: '系统设计', abbr: 'xtsj', hue: 165 },
    { name: '边缘计算', abbr: 'byjs', hue: 155 },
    { name: '开源协议', abbr: 'kyxy', hue: 145 },
    { name: '数据可视化', abbr: 'sjksh', hue: 185 },
    { name: '可访问性', abbr: 'kfax', hue: 120 },
    { name: '边缘智能', abbr: 'byzn', hue: 150 },
    { name: '观测站',   abbr: 'gcz', hue: 265 },
    { name: '暗网观察', abbr: 'awgc', hue: 290 },
  ];

  /* ---------------------------------------------------------------------------
   * 四、文章元数据（40 篇）
   * 字段说明：
   *   id        唯一标识
   *   slug      URL 友好标识（用于 detail.html?id=xxx）
   *   title     标题
   *   summary   摘要
   *   author    作者 id（对应 authors）
   *   cat       分类 key（对应 categories）
   *   tags      标签名数组
   *   abbr      标题拼音首字母串，用于「简拼」检索
   *   date      发布日期 YYYY-MM-DD
   *   updated   最后编辑日期
   *   views     阅读量 / likes 点赞数 / collects 收藏数 / comments 评论数
   *   pinned    是否置顶
   *   depth     正文深度：short / medium / long（决定生成章节数量）
   *   sections  章节标题数组（每个元素对应一个 h2 小节）
   * -------------------------------------------------------------------------*/
  const articles = [
    {
      id: 'a01', slug: 'neural-morphic-dream',
      title: '神经形态芯片：让硅基第一次学会做梦',
      summary: '当芯片开始用脉冲而非电流思考，机器的「睡眠」就不再是比喻。我们拆解了 4096 个神经形态核心的能耗曲线，发现它最像人类的部分，恰恰是那些不产出结果的空转时刻。',
      author: 'silica', cat: 'ai', tags: ['人工智能', '神经网络', '芯片架构', '边缘智能'],
      abbr: 'sjxsjsdsjxszycsm',
      date: '2026-11-28', updated: '2026-12-03',
      views: 28410, likes: 2317, collects: 886, comments: 214, pinned: true, depth: 'long',
      sections: ['脉冲的世界：为什么 0 和 1 之间还有第三态', '能耗曲线里的黄金凹谷', '梦：一个不产出结果的过程', '把神经形态装进边缘盒子', '尚未解决的三个问号'],
    },
    {
      id: 'a02', slug: 'voyager-last-frame',
      title: '旅行者一号发回的最后一张照片：34 亿公里外的蓝点',
      summary: '1990 年它最后一次回望地球，照片里那颗「暗淡蓝点」是全部人类文明的缩影。二十多年后，信号仍在衰减，我们决定复刻它曾经走过的路。',
      author: 'nova', cat: 'space', tags: ['深空探索', '行星科学', '观测站'],
      abbr: 'lzyhyfzdykd',
      date: '2026-11-14', updated: '2026-11-20',
      views: 41233, likes: 3642, collects: 1520, comments: 331, pinned: true, depth: 'long',
      sections: ['一次 3 小时 28 分的对焦', '照片里的两个像素', '信号衰减的第七个数量级', '我们能对它说什么', '它还会回来吗'],
    },
    {
      id: 'a03', slug: 'build-cyber-blog-60-days',
      title: '我用 60 天重建了自己的赛博朋克博客',
      summary: '从信息架构到粒子背景，从离线缓存到无后端持久化，这份复盘记录了一个人如何在没有数据库的情况下，把交互做到「像原生 App 一样顺」。',
      author: 'caixia', cat: 'front', tags: ['前端工程', '独立开发', 'CSS3', '性能优化'],
      abbr: 'wy60tzjzdjspkbl',
      date: '2026-10-30', updated: '2026-11-25',
      views: 19760, likes: 1988, collects: 1122, comments: 176, pinned: true, depth: 'long',
      sections: ['先把「无后端」变成一种约束', '视觉系统：四套主题如何共存', '数据持久化的三层结构', '交互细节清单', '60 天之后，我删掉了什么'],
    },
    {
      id: 'a04', slug: 'llm-frontline',
      title: '当大模型开始写前端：关于「会思考的代码」的七个判断',
      summary: '代码生成进入了「先写后问」的阶段，但它对需求的误解往往藏在注释里。我们统计了 300 次真实协作中的返工点，给出七条可落地的使用纪律。',
      author: 'caixia', cat: 'ai', tags: ['大模型', '人工智能', '前端工程', '工程化'],
      abbr: 'ddmxksxzq',
      date: '2026-10-18', updated: '2026-11-08',
      views: 33310, likes: 2788, collects: 1405, comments: 402, pinned: false, depth: 'long',
      sections: ['它最擅长什么，最不擅长什么', '返工的七个典型位置', '把上下文变成可执行约束', '代码评审里的机器痕迹', '一条被我低估的边界'],
    },
    {
      id: 'a05', slug: 'orbit-swarm',
      title: '轨道蜂群：把一颗卫星拆成三百个飞行单元',
      summary: '单点故障不再是灾难，因为没有单点。我们用一次真实的近地轨道试验，讨论分布式编队在通信延迟 120 毫秒时如何保持队形。',
      author: 'nova', cat: 'system', tags: ['航天工程', '深空探索', '边缘计算', '系统设计'],
      abbr: 'gdfqdlkyfw',
      date: '2026-09-26', updated: '2026-10-06',
      views: 15870, likes: 1120, collects: 645, comments: 98, pinned: false, depth: 'medium',
      sections: ['从一颗卫星到三百个单元', '120 毫秒延迟下的编队算法', '地面站不再是指挥官', '能耗账本与三个取舍', '下一次试验要解决的问题'],
    },
    {
      id: 'a06', slug: 'neon-city-audio',
      title: '赛博朋克城市的声音设计：雨、引擎与远处的警笛',
      summary: '闭上眼睛，你仍能认出这座城市。本文拆解了 12 部经典赛博朋克作品的声场结构，并给出用 WebAudio 复刻「潮湿霓虹」的完整配方。',
      author: 'zero', cat: 'cyber', tags: ['赛博朋克', '科幻文学', '数字生活'],
      abbr: 'jbpkcssj',
      date: '2026-09-12', updated: '2026-09-18',
      views: 22440, likes: 1966, collects: 980, comments: 233, pinned: false, depth: 'long',
      sections: ['声音是赛博朋克的第二叙事', '潮湿的表面：雨与反射', '引擎低频与心跳同步', '用 WebAudio 复刻一层雨', '一份可复用的声场清单'],
    },
    {
      id: 'a07', slug: 'edge-inference-budget',
      title: '把推理预算写进设计文档：边缘智能的六个数字',
      summary: '端侧模型的真正约束不是参数量，而是每次交互能烧掉的毫焦耳。我们给出一套可以直接抄进方案书的预算表。',
      author: 'silica', cat: 'system', tags: ['边缘计算', '边缘智能', '系统设计', '性能优化'],
      abbr: 'bjtysj',
      date: '2026-08-27', updated: '2026-09-05',
      views: 14260, likes: 1233, collects: 902, comments: 87, pinned: false, depth: 'medium',
      sections: ['延迟预算从 16 毫秒开始', '能耗、内存、发热的三方博弈', '降级策略的四种姿势', '把预算写进验收标准', '上线后的真实曲线'],
    },
    {
      id: 'a08', slug: 'css-variable-theme',
      title: '用 CSS 变量实现四套主题的顺滑切换',
      summary: '主题切换不该是一次闪白重排。我们用一层 CSS 变量 + 少量 JavaScript，实现了四套配色、背景、控件样式的连续过渡，并兼容全部主流浏览器。',
      author: 'echo', cat: 'front', tags: ['CSS3', '前端工程', '视觉设计'],
      abbr: 'cssblsst',
      date: '2026-08-09', updated: '2026-08-15',
      views: 26540, likes: 2455, collects: 1318, comments: 189, pinned: false, depth: 'long',
      sections: ['为什么变量层必须唯一', '主题切面的六个分组', '过渡属性的白名单', '如何避免重排', '四套主题的色板推导'],
    },
    {
      id: 'a09', slug: 'dark-matter-detector',
      title: '地下 1500 米的暗物质探测器：我听见的一次沉默',
      summary: '实验持续了 217 天，得到的只是一段极其安静的噪声。但正是这种安静，让物理学多了一块拼图。',
      author: 'nova', cat: 'space', tags: ['深空探索', '观测站', '行星科学'],
      abbr: 'ax1500m',
      date: '2026-07-21', updated: '2026-08-02',
      views: 11890, likes: 968, collects: 512, comments: 64, pinned: false, depth: 'medium',
      sections: ['把探测器放到噪声最少的地方', '217 天的沉默', '屏蔽与反演', '一个被否决的意外信号', '安静意味着什么'],
    },
    {
      id: 'a10', slug: 'cyberpunk-typography',
      title: '赛博朋克字体设计：把等宽字体的秩序感拆掉',
      summary: '从《银翼杀手 2049》的排版到中文的伪霓虹字体，我们讨论字体如何承担起整个赛博世界的视觉负担。',
      author: 'echo', cat: 'design', tags: ['视觉设计', '赛博朋克', '动效设计'],
      abbr: 'jbpkztj',
      date: '2026-07-03', updated: '2026-07-10',
      views: 17930, likes: 1655, collects: 874, comments: 128, pinned: false, depth: 'medium',
      sections: ['等宽字体的秩序与它的问题', '霓虹管字的真实感来源', '中文伪霓虹的三种陷阱', '在网页里复刻一套字', '可读性的底线'],
    },
    {
      id: 'a11', slug: 'distributed-trace',
      title: '一次跨六台机器的追踪：把 3 秒延迟拆成 40 段',
      summary: '当一个请求跨越浏览器、边缘节点、消息队列和三个服务时，追踪不再是日志，而是拓扑。这是一次完整的事故复盘。',
      author: 'k7', cat: 'system', tags: ['系统设计', '可访问性', '工程化', '前端工程'],
      abbr: 'yckljzg',
      date: '2026-06-18', updated: '2026-06-29',
      views: 13220, likes: 1142, collects: 731, comments: 96, pinned: false, depth: 'long',
      sections: ['症状：一段加载动画转了三秒', '埋点方案的第一版与漏洞', '把链路画成拓扑', '找到那个 1.4 秒的空洞', '修复与防复发'],
    },
    {
      id: 'a12', slug: 'motion-grammar',
      title: '界面动效的语法：时长、缓动与被打断的尊严',
      summary: '动效不是装饰，而是界面语言的一部分。我们整理了一套动效参数表，让每一次状态变化都有可预期的节奏。',
      author: 'echo', cat: 'design', tags: ['动效设计', '视觉设计', '前端工程'],
      abbr: 'jmdxdsy',
      date: '2026-05-30', updated: '2026-06-08',
      views: 20510, likes: 2088, collects: 1263, comments: 184, pinned: false, depth: 'long',
      sections: ['动效的三种角色', '时长表：0.12 到 0.6 秒', '缓动的语义', '被打断时该怎么办', '为减弱动效的用户留一条路'],
    },
    {
      id: 'a13', slug: 'open-license-map',
      title: '一张开源许可证地图：MIT 之外的世界',
      summary: '选错许可证，可能让一个百万用户的产品在三年后被迫开源。这篇文章把主流许可证的义务画成了一张可读的图。',
      author: 'k7', cat: 'open', tags: ['开源协议', '工程化', '数字生活'],
      abbr: 'ykyxxy',
      date: '2026-05-11', updated: '2026-05-19',
      views: 16480, likes: 1522, collects: 1015, comments: 143, pinned: false, depth: 'medium',
      sections: ['许可证到底在约束什么', 'Copyleft 的两种口味', '商用友好的选择', '依赖链里的隐藏义务', '一个决策清单'],
    },
    {
      id: 'a14', slug: 'data-viz-star-map',
      title: '把十万条日志画成一张星图：数据可视化的取舍',
      summary: '当数据量足够大，可视化不再是「展示全部」，而是「让异常自己发光」。这篇复盘讲述我们砍掉 80% 元素后反而更好看的过程。',
      author: 'caixia', cat: 'design', tags: ['数据可视化', '视觉设计', '前端工程'],
      abbr: 'bswstl',
      date: '2026-04-22', updated: '2026-04-30',
      views: 13760, likes: 1398, collects: 934, comments: 92, pinned: false, depth: 'long',
      sections: ['从折线图开始的三次失败', '元素预算：一屏只留七件事', '让异常自己发光', '性能：十万点如何不掉帧', '删掉之后的版本'],
    },
    {
      id: 'a15', slug: 'edge-city-iot',
      title: '城市级物联网的最后一公里：从路灯到下水道',
      summary: '一座城市有两万个传感器节点，它们大多沉默。本文讨论边缘网关如何在断网时仍保持基本自治。',
      author: 'k7', cat: 'system', tags: ['边缘计算', '系统设计', '数字生活'],
      abbr: 'cswlwld',
      date: '2026-04-02', updated: '2026-04-11',
      views: 11240, likes: 902, collects: 566, comments: 71, pinned: false, depth: 'medium',
      sections: ['两万个节点与一个掉线的下午', '自治模式的设计', '协议之争与统一网关', '数据留在哪座城市', '一年后的复盘'],
    },
    {
      id: 'a16', slug: 'independent-dev-economy',
      title: '独立开发者的经济学：把时间当作唯一货币',
      summary: '我没有投资人，没有增长团队，只有一台笔记本和每周 20 小时。这篇文章记录我如何在三年里养活自己的小产品。',
      author: 'caixia', cat: 'life', tags: ['独立开发', '数字生活', '效率工具'],
      abbr: 'dkfzdjjx',
      date: '2026-03-15', updated: '2026-03-28',
      views: 24980, likes: 2714, collects: 1836, comments: 287, pinned: false, depth: 'long',
      sections: ['第一年的现金流曲线', '定价是一种沟通', '只做一个人的产品', '每周 20 小时怎么排', '第四年的我改了什么'],
    },
    {
      id: 'a17', slug: 'accessibility-is-everyone',
      title: '可访问性不是残障人士的事：一次键盘走查',
      summary: '我用键盘走完了整个网站，发现 17 处无法完成的操作。这不是「顺手优化」，这是产品能不能用的底线。',
      author: 'echo', cat: 'design', tags: ['可访问性', '视觉设计', '前端工程'],
      abbr: 'kfaxbsc',
      date: '2026-02-24', updated: '2026-03-02',
      views: 12690, likes: 1476, collects: 803, comments: 118, pinned: false, depth: 'medium',
      sections: ['把鼠标推开', '17 处走不通的地方', '焦点管理的正确姿势', '对比度之外的问题', '把它写进验收清单'],
    },
    {
      id: 'a18', slug: 'render-pipeline',
      title: '浏览器渲染流水线：一次重排引发的雪崩',
      summary: '一次 16 毫秒的掉帧，源自一行看起来无害的属性赋值。本文完整走一遍从 JS 到像素的旅程。',
      author: 'caixia', cat: 'front', tags: ['前端工程', '性能优化', 'CSS3', '架构实践'],
      abbr: 'hulylsld',
      date: '2026-02-05', updated: '2026-02-13',
      views: 18650, likes: 1830, collects: 1102, comments: 153, pinned: false, depth: 'long',
      sections: ['从一行赋值开始', '样式计算、布局、绘制、合成', '什么会触发强制重排', '逐帧定位掉帧', '修复与长期方案'],
    },
    {
      id: 'a19', slug: 'brain-computer-interface',
      title: '脑机接口的十年：从幻肢到意念打字',
      summary: '2026 年的临床数据表明，侵入式电极的信号质量首次稳定超过非侵入式方案。本文梳理这条技术路线上的关键节点。',
      author: 'silica', cat: 'ai', tags: ['人工智能', '神经网络', '芯片架构'],
      abbr: 'njjndn',
      date: '2026-01-19', updated: '2026-02-02',
      views: 22150, likes: 2066, collects: 1288, comments: 194, pinned: false, depth: 'long',
      sections: ['从「读出神经信号」谈起', '电极与神经胶质', '意念打字的真实速度', '带宽与延迟的取舍', '十年后的三个疑问'],
    },
    {
      id: 'a20', slug: 'static-site-generator',
      title: '我造了一个静态博客生成器，然后删掉了 70% 的功能',
      summary: '为了一个纯前端、可离线、可上传服务器的个人站，我写了生成器、主题系统和插件市场。最后删掉的，是那些看起来很酷的部分。',
      author: 'caixia', cat: 'open', tags: ['开源协议', '独立开发', '工程化', '前端工程'],
      abbr: 'wazdtjsg',
      date: '2025-12-28', updated: '2026-01-08',
      views: 17380, likes: 1544, collects: 921, comments: 107, pinned: false, depth: 'medium',
      sections: ['为什么要再写一个', '插件市场的诱惑', '被删掉的 70%', '留下的那 30% 如何设计', '开源之后发生了什么'],
    },
    {
      id: 'a21', slug: 'holo-display',
      title: '全息投影离我们还有多远：光场显示技术综述',
      summary: '全息不是「把图像投在空气里」，而是重建光场。我们用四个维度评估了现有方案与科幻电影的差距。',
      author: 'nova', cat: 'design', tags: ['视觉设计', '动效设计', '科技观察'],
      abbr: 'qgyshl',
      date: '2025-12-10', updated: '2025-12-22',
      views: 20430, likes: 2159, collects: 1341, comments: 226, pinned: false, depth: 'long',
      sections: ['电影里的全息是叙事装置', '光场、视差与眼睛', '四种主流技术路线', '视锥角之外的难题', '普通人何时能用上'],
    },
    {
      id: 'a22', slug: 'prompt-craft',
      title: '提示词不是咒语：一份给工程师的协作手册',
      summary: '把提示词当作需求文档的一部分，而不是玄学。这里是我在半年实践中沉淀下来的写作规范与验收方式。',
      author: 'caixia', cat: 'ai', tags: ['大模型', '人工智能', '工程化'],
      abbr: 'tscbsz',
      date: '2025-11-20', updated: '2025-11-30',
      views: 28760, likes: 3104, collects: 2077, comments: 389, pinned: false, depth: 'long',
      sections: ['先说结论：它是需求文档', '四段式结构', '给出反例比给出正例更有效', '验收标准要可执行', '六个被证伪的技巧'],
    },
    {
      id: 'a23', slug: 'quantum-error-correction',
      title: '量子纠错的第一个「越修越好」：逻辑量子比特活了 1000 微秒',
      summary: '2025 年底，一组团队让逻辑量子比特的相干时间首次超过物理比特。这是量子计算从「能不能」走向「好不好」的分水岭。',
      author: 'silica', cat: 'space', tags: ['深空探索', '芯片架构', '系统设计'],
      abbr: 'ljzgdw',
      date: '2025-11-02', updated: '2025-11-12',
      views: 15620, likes: 1421, collects: 703, comments: 118, pinned: false, depth: 'medium',
      sections: ['为什么物理比特越修越短命', '逻辑比特的编码方式', '1000 微秒意味着什么', '门槛仍有多高', '下一步'],
    },
    {
      id: 'a24', slug: 'devtools-observability',
      title: '把调试变成一种可观测的日常：前端日志体系设计',
      summary: '线上问题最难的不是修，而是「知道出事了」。我们建立了一套分层日志与采样策略，成本降了七成。',
      author: 'k7', cat: 'front', tags: ['前端工程', '工程化', '架构实践', '性能优化'],
      abbr: 'dbkzxg',
      date: '2025-10-14', updated: '2025-10-25',
      views: 12980, likes: 1211, collects: 692, comments: 83, pinned: false, depth: 'medium',
      sections: ['问题从「无日志」开始', '四个分层与它们的采样率', '错误指纹与聚合', '体积预算：先删掉再优化', '一年后的日志体积'],
    },
    {
      id: 'a25', slug: 'synthetic-city',
      title: '用程序生成一座城市：规则、噪声与意外的相遇',
      summary: '一座城市需要的不是随机，而是不完全随机的随机。本文用一套可解释的生成规则，得到 1200 栋各不相同的楼。',
      author: 'zero', cat: 'design', tags: ['视觉设计', '数据可视化', '独立开发'],
      abbr: 'yxcsc',
      date: '2025-09-25', updated: '2025-10-08',
      views: 17110, likes: 1688, collects: 1042, comments: 134, pinned: false, depth: 'long',
      sections: ['完全随机的城市很丑', '四条规则与一层噪声', '窗格的光为什么重要', '1200 栋楼的分布', '程序生成的城市会有人味吗'],
    },
    {
      id: 'a26', slug: 'webgpu-experiment',
      title: 'WebGPU 上手：把粒子系统搬到 GPU 上的第一周',
      summary: '从 compute shader 到渲染管线，WebGPU 让浏览器里的十万级粒子成为可能。这是我的实操记录与踩坑清单。',
      author: 'caixia', cat: 'front', tags: ['前端工程', '性能优化', '架构实践'],
      abbr: 'webgpu',
      date: '2025-09-05', updated: '2025-09-18',
      views: 21470, likes: 1955, collects: 1105, comments: 176, pinned: false, depth: 'long',
      sections: ['为什么不是 WebGL', '第一周：管线和缓冲区', '把模拟搬到 compute shader', '遇到的三类兼容性问题', '什么项目适合它'],
    },
    {
      id: 'a27', slug: 'dark-web-observer',
      title: '暗网观察笔记：一次不越界的田野调查',
      summary: '关于匿名网络的研究有一个共识：最好的研究，就是不去实地。我把这次调查的方法论与边界完整记录下来。',
      author: 'zero', cat: 'cyber', tags: ['暗网观察', '科幻文学', '数字生活'],
      abbr: 'awgccj',
      date: '2025-08-16', updated: '2025-08-28',
      views: 19880, likes: 2103, collects: 1315, comments: 268, pinned: false, depth: 'medium',
      sections: ['方法论：不越界的定义', '可公开的二手材料', '语汇与匿名化', '风险评估', '这篇笔记删掉了什么'],
    },
    {
      id: 'a28', slug: 'progressive-web-app',
      title: '把博客做成 PWA：离线可用这件事到底值不值得',
      summary: '一个纯静态站点做离线缓存并不难，难的是决定「什么值得缓存」。我们用 Service Worker 实现了一套分层策略。',
      author: 'k7', cat: 'front', tags: ['前端工程', '工程化', '独立开发'],
      abbr: 'pwa',
      date: '2025-07-30', updated: '2025-08-09',
      views: 14620, likes: 1288, collects: 809, comments: 79, pinned: false, depth: 'medium',
      sections: ['离线到底解决什么问题', '三层缓存策略', 'Service Worker 的生命周期', '版本与回滚', '三个月后的命中率'],
    },
    {
      id: 'a29', slug: 'ai-ethics-board',
      title: '给模型建一个「伦理委员会」：一份可执行的评审清单',
      summary: '伦理讨论容易变成口号。我们把原则拆成 24 条可验证条目，让评审有据可依、有责可追。',
      author: 'nova', cat: 'ai', tags: ['人工智能', '大模型', '系统设计'],
      abbr: 'gmxjwld',
      date: '2025-07-08', updated: '2025-07-20',
      views: 16930, likes: 1743, collects: 1128, comments: 187, pinned: false, depth: 'long',
      sections: ['原则为什么容易失效', '把伦理拆成条目', '24 条评审清单', '谁有权否决', '落地后的阻力'],
    },
    {
      id: 'a30', slug: 'space-debris',
      title: '轨道垃圾：一场没有终点的清道夫问题',
      summary: '每一颗报废卫星都会分裂成上百块碎片。二十年间近地轨道已经变成一条拥堵的路。',
      author: 'nova', cat: 'space', tags: ['深空探索', '航天工程', '行星科学', '观测站'],
      abbr: 'gdlyqd',
      date: '2025-06-18', updated: '2025-06-28',
      views: 13470, likes: 1265, collects: 748, comments: 95, pinned: false, depth: 'medium',
      sections: ['一条拥挤的路', '碎片是怎么产生的', '碰撞速度的威力', '清道夫方案与其代价', '国际规则的进展'],
    },
    {
      id: 'a31', slug: 'design-tokens',
      title: '设计令牌：让一套产品活在一张表里',
      summary: '从颜色到间距，把决策沉淀为可被工具消费的数据。这篇文章讲的是我们如何在三个项目里共用一套令牌。',
      author: 'echo', cat: 'design', tags: ['视觉设计', 'CSS3', '工程化'],
      abbr: 'sjtkl',
      date: '2025-05-22', updated: '2025-06-04',
      views: 15820, likes: 1602, collects: 1046, comments: 112, pinned: false, depth: 'medium',
      sections: ['重复的不是颜色，是决策', '三层令牌结构', '从 JSON 到 CSS 变量', '暗色主题如何自动派生', '跨项目的取舍'],
    },
    {
      id: 'a32', slug: 'terminal-aesthetic',
      title: '终端美学复兴：命令行作为界面原语',
      summary: '在触屏时代，终端反而成了一种反叛符号。但它真正值得学习的地方，是那种把复杂度压进密度里的克制。',
      author: 'zero', cat: 'cyber', tags: ['赛博朋克', '数字生活', '效率工具'],
      abbr: 'zdmyfx',
      date: '2025-05-04', updated: '2025-05-12',
      views: 18140, likes: 1925, collects: 1023, comments: 148, pinned: false, depth: 'medium',
      sections: ['终端作为文化符号', '密度是一种效率美学', '信息的渐进披露', '可组合的输出', 'Web 终端界面实验'],
    },
    {
      id: 'a33', slug: 'edge-vision-sensor',
      title: '神经形态视觉传感器：像人眼一样「看」而不只是「拍」',
      summary: '事件相机只在亮度变化时输出数据。这让机器的视觉从「每秒 60 张照片」变成「一串发生的事」。',
      author: 'silica', cat: 'ai', tags: ['神经网络', '芯片架构', '边缘智能', '边缘计算'],
      abbr: 'sjsxzsj',
      date: '2025-04-12', updated: '2025-04-25',
      views: 11980, likes: 1087, collects: 638, comments: 72, pinned: false, depth: 'medium',
      sections: ['传统相机的浪费', '事件相机如何工作', '神经形态视觉的算法栈', '应用：高速与低延迟', '它的短板'],
    },
    {
      id: 'a34', slug: 'cyber-aesthetics',
      title: '赛博朋克符号学：从义体到义体美学',
      summary: '义体、霓虹、雨、巨型企业标识——这些元素如何构成一套可辨识的视觉语法，又如何被消费主义收编。',
      author: 'zero', cat: 'cyber', tags: ['赛博朋克', '科幻文学', '视觉设计'],
      abbr: 'jbpkfx',
      date: '2025-03-15', updated: '2025-03-28',
      views: 16740, likes: 1856, collects: 1004, comments: 163, pinned: false, depth: 'long',
      sections: ['符号从哪里来', '义体作为一种叙事', '霓虹的语义', '消费主义如何收编', '留给创作者的空间'],
    },
    {
      id: 'a35', slug: 'local-first-sync',
      title: 'Local-First 同步：多设备协同的七种冲突策略',
      summary: '数据先属于本地，再谈同步。这篇长文梳理了 CRDT、OT、向量时钟等方案，并给出中小型项目的选择建议。',
      author: 'k7', cat: 'system', tags: ['系统设计', '架构实践', '工程化'],
      abbr: 'localfirst',
      date: '2025-02-20', updated: '2025-03-06',
      views: 14260, likes: 1519, collects: 1108, comments: 141, pinned: false, depth: 'long',
      sections: ['从「云端即真相」到「本地即真相」', '七种冲突策略', 'CRDT 的代价', '离线优先的界面语言', '我的选择'],
    },
    {
      id: 'a36', slug: 'llm-in-game',
      title: '把大模型放进游戏：NPC 记不住你没关系，但要像人',
      summary: '记忆不是让 NPC 变聪明的唯一路径。这篇分享了我们在小型叙事游戏里的实验：约束比模型更重要。',
      author: 'caixia', cat: 'ai', tags: ['大模型', '人工智能', '独立开发'],
      abbr: 'dmdxfyx',
      date: '2025-01-26', updated: '2025-02-08',
      views: 19620, likes: 2238, collects: 1272, comments: 242, pinned: false, depth: 'long',
      sections: ['先定义什么叫「像人」', '三层记忆架构', '用约束换稳定', '延迟与成本的平衡', '玩家的真实反馈'],
    },
    {
      id: 'a37', slug: 'color-science',
      title: '把颜色算准：色彩管理与深色模式',
      summary: '为什么你的深色模式总是偏灰？因为你在 sRGB 空间里思考亮度的直觉是有偏差的。',
      author: 'echo', cat: 'design', tags: ['视觉设计', 'CSS3', '可访问性'],
      abbr: 'bhsgsq',
      date: '2025-01-08', updated: '2025-01-20',
      views: 13480, likes: 1398, collects: 812, comments: 96, pinned: false, depth: 'medium',
      sections: ['亮度不是我们以为的亮度', 'sRGB 与感知差异', '深色模式的对比度陷阱', '用色彩函数推导主题', '实测与验证'],
    },
    {
      id: 'a38', slug: 'landing-page-teardown',
      title: '拆解 12 个落地页之后，我总结出一份反常识清单',
      summary: '所有看起来高级的设计，都在做同一件反常识的事：把最重要的东西藏起来。',
      author: 'echo', cat: 'design', tags: ['视觉设计', '数字生活', '动效设计'],
      abbr: 'cl12ldp',
      date: '2024-12-18', updated: '2024-12-30',
      views: 17860, likes: 1904, collects: 987, comments: 121, pinned: false, depth: 'medium',
      sections: ['拆解方法与样本', '反常识清单', '被隐藏的 CTA', '留白的真实作用', '我自己的落地页'],
    },
    {
      id: 'a39', slug: 'observatory-year',
      title: '观测站的一年：写给还在坚持记录的人',
      summary: '第 365 天，我翻回了这一年的所有观测记录，发现坚持这件事本身会改变你看待数据的方式。',
      author: 'nova', cat: 'space', tags: ['观测站', '数字生活', '独立开发'],
      abbr: 'gczdyny',
      date: '2024-12-05', updated: '2024-12-15',
      views: 15230, likes: 1638, collects: 903, comments: 110, pinned: false, depth: 'medium',
      sections: ['第 1 天与第 365 天', '记录如何改变判断', '三件我没坚持下来的事', '数据的形状', '明年继续'],
    },
    {
      id: 'a40', slug: 'offline-first-retro',
      title: '离线优先：一个被低估的架构决策',
      summary: '把网络当作可选增强而非前提，会让产品在任何网络环境下都保持可用。这是我们的实践复盘。',
      author: 'k7', cat: 'front', tags: ['前端工程', '架构实践', '工程化', '独立开发'],
      abbr: 'lxyxsld',
      date: '2024-11-22', updated: '2024-12-02',
      views: 12640, likes: 1187, collects: 726, comments: 84, pinned: false, depth: 'medium',
      sections: ['把网络从必需变成可选', '数据的三种状态', '冲突与合并的用户体验', '缓存的边界', '一年后的回访率'],
    },
  ];

  /* ---------------------------------------------------------------------------
   * 五、正文生成用的素材池
   *   为了让 40 篇文章内容丰富且互不重复，这里准备了多个句式池，
   *   按文章 id 的确定性随机序列挑选组合，生成效果稳定可复现。
   * -------------------------------------------------------------------------*/
  const PARA = [
    '真正棘手的部分从来不是{topic}本身，而是它与系统其他部分之间的耦合。我们花了整整一个迭代周期，才把边界划清楚。',
    '如果只记住一件事，那就是{topic}的复杂度不会消失，它只会从代码转移到流程里。回避它不等于解决它。',
    '在{topic}这个问题上，我犯过的最大错误是过早抽象。先把三套方案写出来，再决定共用哪一层，效率高得多。',
    '我们最终选择了一条看起来最笨的路：把{topic}拆成可观测、可回滚、可对比的三段，每一段都能独立验证。',
    '任何关于{topic}的结论，都必须回答一个问题：它在什么规模下成立？小规模下的最优解，常常是大规模下的灾难。',
    '读代码时我习惯先找边界，而不是先找逻辑。对于{topic}，边界画错一次，后面所有的优雅都是债务。',
    '值得注意的是，{topic}的失败模式往往不是崩溃，而是「看起来正常但结果错了」。这种沉默的失败最难排查。',
    '我们给{topic}设定了一个硬性预算：任何新增复杂度必须换回等量的简洁。做不到就不做。',
    '有一个被严重低估的细节：{topic}的默认值会悄悄塑造使用者的行为。改默认值比写十篇文档都有效。',
    '如果你也在处理{topic}，我的建议是先写一份「什么时候不该用它」的清单。这份清单比推荐文档更有价值。',
  ];

  const LIST = [
    ['可观测性优先于优化', '没有度量就没有优化，所有优化都是猜'],
    ['先删除，再重构', '死代码是系统里最贵的负债'],
    ['把配置外置', '硬编码是耦合的开始'],
    ['错误要能被读懂', '面向人的错误信息是最被低估的资产'],
    ['默认值要安全', '最坏情况必须是可接受的'],
    ['性能预算写进设计', '事后优化永远比事前设计贵三倍'],
    ['为失败预留路径', '正常路径永远被高估'],
    ['保持可回滚', '任何改动都要能被撤销'],
    ['文档写决策不写用法', '用法会变，决策的理由不会'],
    ['接口先于实现', '先约定契约，再动手写代码'],
  ];

  const QUOTE = [
    '我们不是在写代码，我们是在写一段关于「未来应该长什么样」的说明书。',
    '真正困难的不是把事情做对，而是把做对的事情让别人也能做对。',
    '最好的架构，是让错误变得昂贵而愚蠢，让正确变得便宜而自然。',
    '技术债不是欠钱的利息，而是你为「以后再说」支付的利息。',
    '所有的抽象都是赌注。你要清楚自己在赌，并且记录下赌的理由。',
    '当一个系统复杂到没人能说清它做什么时，问题不在代码，在理解。',
  ];

  const CODE_SNIPPETS = [
    {
      lang: 'javascript',
      code: `/**\n * 统一的请求包装：超时、重试与错误归一化\n * @param {string} url 请求地址\n * @param {object} options 扩展配置\n */\nexport async function request(url, options = {}) {\n  const { timeout = 8000, retries = 2, ...rest } = options;\n  let lastError;\n\n  for (let i = 0; i <= retries; i++) {\n    const controller = new AbortController();\n    const timer = setTimeout(() => controller.abort(), timeout);\n    try {\n      const res = await fetch(url, { ...rest, signal: controller.signal });\n      clearTimeout(timer);\n      if (!res.ok) throw new Error(\`HTTP \${res.status}\`);\n      return await res.json();\n    } catch (err) {\n      clearTimeout(timer);\n      lastError = err;\n      // 指数退避，避免雪崩重试\n      await new Promise(r => setTimeout(r, 300 * Math.pow(2, i)));\n    }\n  }\n  throw lastError;\n}`,
    },
    {
      lang: 'javascript',
      code: `/**\n * 轻量防抖：用于搜索联想与窗口 resize\n */\nexport function debounce(fn, wait = 200) {\n  let timer = null;\n  return function (...args) {\n    clearTimeout(timer);\n    timer = setTimeout(() => fn.apply(this, args), wait);\n  };\n}\n\n/**\n * 帧率无关的插值，用于粒子动画\n */\nexport function lerp(a, b, t) {\n  return a + (b - a) * Math.min(1, Math.max(0, t));\n}`,
    },
    {
      lang: 'css',
      code: `/* 主题令牌：所有颜色统一走变量，切换主题只改这一层 */\n:root {\n  --bg-0: #04050c;\n  --panel: rgba(13, 18, 38, .58);\n  --accent: #16f5d4;\n  --grad-main: linear-gradient(120deg, #6fe3ff, #16f5d4 28%, #a855f7 66%, #ff7a1a);\n}\n\nhtml[data-theme='cyber'] {\n  --bg-0: #0a0014;\n  --accent: #ff2e97;\n  --grad-main: linear-gradient(120deg, #00f0ff, #ff2e97 38%, #b026ff 70%, #ffe600);\n}\n\n.card {\n  background: var(--panel);\n  border: 1px solid var(--border);\n  transition: background-color .6s cubic-bezier(.22, 1, .36, 1);\n}`,
    },
    {
      lang: 'javascript',
      code: `// 粒子系统：固定时间步长积分，保证不同帧率下表现一致\nconst STEP = 1 / 60;\nlet acc = 0;\n\nfunction update(dt) {\n  acc += dt;\n  while (acc >= STEP) {\n    particles.forEach(p => {\n      p.vx += p.ax * STEP;\n      p.vy += p.ay * STEP;\n      p.x += p.vx * STEP;\n      p.y += p.vy * STEP;\n    });\n    acc -= STEP;\n  }\n}`,
    },
    {
      lang: 'python',
      code: `# 计算文章热度分：阅读、点赞、收藏、评论的加权归一\ndef heat_score(article, max_view, max_like):\n    \"\"\"热度分用于榜单排序，量纲统一到 0~1 后加权。\"\"\"\n    v = article.views / max_view if max_view else 0\n    l = article.likes / max_like if max_like else 0\n    c = min(article.comments / 100, 1)\n    b = min(article.collects / 100, 1)\n    return round(v * 0.2 + l * 0.45 + c * 0.15 + b * 0.2, 4)`,
    },
    {
      lang: 'bash',
      code: `# 一键构建：Tailwind 离线编译 + 资源压缩\nset -e\nnpm run build:css\nnpx html-minifier-terser -c -f "*.html" -o "dist/"\nfor f in js/*.js; do\n  npx terser "$f" -c -m -o "dist/$(basename "$f")"\ndone\necho "build done -> dist/"`,
    },
  ];

  const TABLES = [
    {
      head: ['维度', '方案 A', '方案 B', '结论'],
      rows: [
        ['首屏耗时', '1.8s', '0.9s', '方案 B'],
        ['包体积', '412KB', '238KB', '方案 B'],
        ['可维护性', '中', '高', '方案 B'],
        ['迁移成本', '—', '6 人日', '可接受'],
      ],
    },
    {
      head: ['指标', '行业基线', '本项目', '评价'],
      rows: [
        ['累计访问（PV）', '—', '386,204', '持续增长'],
        ['平均阅读时长', '1m42s', '3m07s', '优于基线'],
        ['跳出率', '58%', '31%', '优于基线'],
        ['收藏转化', '2.1%', '5.6%', '优于基线'],
      ],
    },
    {
      head: ['阶段', '耗时', '关键动作', '风险'],
      rows: [
        ['信息架构', '3 天', '梳理 6 条主线', '低'],
        ['视觉系统', '9 天', '四套主题令牌化', '中'],
        ['交互实现', '14 天', '动效与反馈系统', '中'],
        ['数据层', '7 天', '三层持久化', '低'],
        ['回归测试', '5 天', '三端浏览器矩阵', '高'],
      ],
    },
  ];

  const FIGURES = [
    '数据流动示意图：请求从边缘节点到源站的完整路径',
    '主题令牌的分层结构与派生关系',
    '粒子系统的分层渲染管线',
    '轨道器与地面站的通信时序对比',
    '动效时长表在真实项目中的表现',
    '离线缓存的层级与失效策略',
    '搜索简拼匹配的实现流程',
    '深色主题下的对比度实测结果',
  ];

  /* ---------------------------------------------------------------------------
   * 六、正文生成器 buildBody(article)
   *   按文章 depth 决定章节数量，逐节生成：
   *   h2 标题 → 段落 → 可选小标题 + 列表 → 可选引用 / 代码 / 表格 → 可选配图
   * -------------------------------------------------------------------------*/
  function buildBody(art) {
    const rnd = seeded(hashStr(art.id));
    const topic = art.title.length > 12 ? art.title.slice(0, 12) : art.title;
    const depthMap = { short: 3, medium: 5, long: 7 };
    const count = Math.min(art.sections.length, depthMap[art.depth] || 5);
    const html = [];

    // 导语
    html.push('<p>' + esc(art.summary) + '</p>');
    html.push('<p>这篇文章会从<mark>' + esc(art.sections[0]) + '</mark> 开始，' +
      '一路讲到 <strong>' + esc(art.sections[count - 1]) + '</strong>。' +
      '所有数据来自实测，所有结论都可以复现。</p>');

    for (let i = 0; i < count; i++) {
      const sec = art.sections[i];
      html.push('<h2 id="sec-' + (i + 1) + '">' + esc(sec) + '</h2>');

      // 每节 1~2 段正文
      const paraNum = 1 + (rnd() > 0.55 ? 1 : 0);
      for (let p = 0; p < paraNum; p++) {
        html.push('<p>' + esc(pick(rnd, PARA).replace('{topic}', topic)) + '</p>');
      }

      // 小标题 + 无序列表
      if (rnd() > 0.35) {
        html.push('<h3>关键要点</h3><ul>' +
          pickN(rnd, LIST, 3).map(t => '<li><strong>' + esc(t[0]) + '</strong>：' + esc(t[1]) + '</li>').join('') +
          '</ul>');
      }

      // 有序列表（部分文章）
      if (rnd() > 0.72) {
        html.push('<h3>落地步骤</h3><ol>' +
          pickN(rnd, LIST, 3).map((t, k) => '<li><strong>' + esc(t[0]) + '</strong>：' + esc(t[1]) + '</li>').join('') +
          '</ol>');
      }

      // 引用
      if (rnd() > 0.68) {
        html.push('<blockquote><p>' + esc(pick(rnd, QUOTE)) + '</p></blockquote>');
      }

      // 代码块
      if (rnd() > 0.62) {
        const sn = pick(rnd, CODE_SNIPPETS);
        html.push('<div class="code-block" data-lang="' + sn.lang + '">' +
          '<div class="code-head"><span class="lang">' + sn.lang.toUpperCase() + '</span>' +
          '<span>snippet</span><button class="code-copy" type="button">复制</button></div>' +
          '<pre><code>' + esc(sn.code) + '</code></pre></div>');
      }

      // 表格
      if (rnd() > 0.8) {
        const tb = pick(rnd, TABLES);
        html.push('<h3>数据对照</h3><table><thead><tr>' +
          tb.head.map(h => '<th>' + esc(h) + '</th>').join('') +
          '</tr></thead><tbody>' +
          tb.rows.map(r => '<tr>' + r.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') +
          '</tbody></table>');
      }

      // 配图（懒加载 data-src，灯箱可预览）
      if (i === 1 || (rnd() > 0.85 && i < count - 1)) {
        html.push('<figure><div class="media"><img data-src="' + svgDataUri(art.id + '-' + i, 960, 540) +
          '" alt="' + esc(pick(rnd, FIGURES)) + '" loading="lazy"></div>' +
          '<figcaption>' + esc(pick(rnd, FIGURES)) + '</figcaption></figure>');
      }
    }

    // 结尾
    html.push('<hr>');
    html.push('<h2 id="sec-end">写在最后</h2>');
    html.push('<p>如果你读到了这里，说明你愿意把一件事看完——这在今天比想象中难得。' +
      '欢迎在留言区告诉我你的实践结果，我会把有价值的反馈补充进正文。' +
      '相关讨论也可以放在<strong>访客留言板</strong>，那里聚集了比评论区更完整的长文交流。</p>');

    return html.join('\n');
  }

  /* ---------------------------------------------------------------------------
   * 七、SVG 配图 / 封面生成（data URI）
   *   使用固定种子生成不同的抽象科技风图形，离线可用、可懒加载、可放大预览。
   * -------------------------------------------------------------------------*/
  function svgDataUri(seed, w, h) {
    const rnd = seeded(hashStr(seed));
    const hue = Math.floor(rnd() * 360);
    const hue2 = (hue + 120 + Math.floor(rnd() * 80)) % 360;
    const circles = [];
    const n = 4 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) {
      const cx = Math.floor(rnd() * w);
      const cy = Math.floor(rnd() * h);
      const r = 30 + Math.floor(rnd() * Math.min(w, h) * 0.32);
      circles.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + r +
        '" fill="hsl(' + hue + ' 80% 60% / ' + (0.10 + rnd() * 0.16).toFixed(2) + ')"/>');
    }
    const lines = [];
    for (let i = 0; i < 7; i++) {
      const y = Math.floor(rnd() * h);
      lines.push('<line x1="0" y1="' + y + '" x2="' + w + '" y2="' + (y + Math.floor(rnd() * 80 - 40)) +
        '" stroke="hsl(' + hue2 + ' 90% 70% / .18)" stroke-width="1"/>');
    }
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="hsl(' + hue + ' 70% 16%)"/>' +
      '<stop offset="1" stop-color="hsl(' + hue2 + ' 70% 10%)"/>' +
      '</linearGradient></defs>' +
      '<rect width="' + w + '" height="' + h + '" fill="url(#g)"/>' +
      '<g>' + lines.join('') + '</g>' +
      '<g>' + circles.join('') + '</g>' +
      '<g opacity=".22">' +
      Array.from({ length: Math.ceil(w / 40) }, function (_, i) {
        return '<line x1="' + (i * 40) + '" y1="0" x2="' + (i * 40) + '" y2="' + h + '" stroke="#7fe" stroke-width="1"/>';
      }).join('') + '</g>' +
      '<text x="24" y="' + (h - 24) + '" font-family="monospace" font-size="13" fill="rgba(255,255,255,.5)">NEBULA // ' +
      esc(seed.toUpperCase()) + '</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /** 生成文章封面 data URI */
  function coverOf(art) { return svgDataUri('cover-' + art.id, 640, 400); }

  /* ---------------------------------------------------------------------------
   * 八、评论种子数据（每个文章预置若干条评论，含时间与点赞数）
   * -------------------------------------------------------------------------*/
  const NICKS = ['星尘旅人', 'N0VA', '拾荒者小北', 'Cyan-9', '夜航西飞', 'K', '轨道上的猫', '数据幽灵', '深海鱼', '半糖去冰'];
  const COMMENT_TEXTS = [
    '这篇把我想说的都说了，尤其是关于边界划分的那一段。',
    '实测数据很有说服力，请问采样区间是多久？',
    '刚在项目里试了第一种方案，确实更稳，感谢分享。',
    '收藏了，准备这个月在我们的项目里落地试试。',
    '读完之后对整个系统的理解清晰了很多，感谢。',
    '有个小建议：可以补充一下异常情况下的降级策略。',
    '这个角度我没想到过，受教了。',
    '期待后续的深度篇，什么时候更新下一期？',
    '写得真好，比官方文档好懂太多。',
    '已经把链接发给我们组了，大家都在看。',
  ];

  /** 为某篇文章生成种子评论 */
  function seedComments(art) {
    const rnd = seeded(hashStr('cmt-' + art.id));
    const total = Math.min(art.comments, 6);
    const list = [];
    for (let i = 0; i < total; i++) {
      const day = Math.floor(rnd() * 20);
      const hour = Math.floor(rnd() * 24);
      const min = Math.floor(rnd() * 60);
      const d = new Date(art.date + 'T00:00:00');
      d.setDate(d.getDate() + day + 1);
      d.setHours(hour, min, 0, 0);
      // 评论时间不允许落在未来：若生成时间晚于当前时刻，
      // 则回退为「最近 1 分钟 ~ 7 小时」内的随机时间，避免出现“刚刚”却标注未来日期的矛盾
      let t = d.getTime();
      const now = Date.now();
      if (t > now) t = now - 60000 - Math.floor(rnd() * 7 * 3600 * 1000);
      list.push({
        id: 'seed-' + art.id + '-' + i,
        nick: pick(rnd, NICKS),
        text: pick(rnd, COMMENT_TEXTS),
        time: t,
        likes: Math.floor(rnd() * 24),
        seed: true,
      });
    }
    return list.sort((a, b) => a.time - b.time);
  }

  /* ---------------------------------------------------------------------------
   * 九、留言板种子数据
   * -------------------------------------------------------------------------*/
  const seedMessages = [
    { nick: 'N0VA', text: '第一次看到这个博客，赛博朋克风格做得非常完整，粒子背景和主题切换都很流畅，点赞！', time: '2026-12-01 21:14:00', likes: 42 },
    { nick: '深海鱼', text: '关于边缘计算那篇提到的预算表，我们团队直接拿去用了，救命之恩。', time: '2026-11-28 09:32:00', likes: 31 },
    { nick: '轨道上的猫', text: '观站系列都追完了，旅行者一号那张照片每次看都还是会起鸡皮疙瘩。', time: '2026-11-20 22:05:00', likes: 27 },
    { nick: '拾荒者小北', text: '离线优先那篇的七种冲突策略整理得太清晰了，已经做成内部培训材料。', time: '2026-11-12 18:47:00', likes: 19 },
    { nick: 'K', text: '请问后续有没有计划做 RSS 或者 OPML 导出？', time: '2026-11-05 11:23:00', likes: 8 },
    { nick: '数据幽灵', text: '四套主题的令牌设计很优雅，我照着做了一份自己的产品主题，谢谢分享。', time: '2026-10-30 20:10:00', likes: 24 },
    { nick: '星尘旅人', text: '这个站给人的感觉像深夜独自维护的观测站，喜欢这种安静感。', time: '2026-10-22 23:58:00', likes: 15 },
    { nick: 'Cyan-9', text: 'SEO 好像没做，不过对于这种个人站来说也无所谓了，内容质量足够。', time: '2026-10-14 14:20:00', likes: 6 },
    { nick: '半糖去冰', text: '希望以后能加一个「只看技术」和「只看随笔」的过滤功能。', time: '2026-10-03 16:41:00', likes: 11 },
    { nick: '夜航西飞', text: '留言板做得很好看，滚动时的渐入效果很舒服。', time: '2026-09-25 19:06:00', likes: 9 },
  ];

  /* ---------------------------------------------------------------------------
   * 十、对外暴露的查询接口
   * -------------------------------------------------------------------------*/
  /** 按 id 获取文章 */
  function getArticle(id) {
    return articles.filter(function (a) { return a.id === id || a.slug === id; })[0] || null;
  }

  /** 分类名称映射 */
  function catName(key) {
    const c = categories.filter(function (x) { return x.key === key; })[0];
    return c ? c.name : '未分类';
  }

  /** 作者对象映射 */
  function authorOf(id) {
    return authors.filter(function (x) { return x.id === id; })[0] || authors[0];
  }

  /** 标签热度统计：[{name, count, hue, abbr}]，按数量降序 */
  function tagStats() {
    const map = {};
    articles.forEach(function (a) {
      a.tags.forEach(function (t) { map[t] = (map[t] || 0) + 1; });
    });
    return Object.keys(map).map(function (name) {
      const meta = tagDict.filter(function (t) { return t.name === name; })[0] || { hue: 190, abbr: '' };
      return { name: name, count: map[name], hue: meta.hue, abbr: meta.abbr };
    }).sort(function (x, y) { return y.count - x.count || x.name.localeCompare(y.name); });
  }

  /** 分类统计 */
  function catStats() {
    return categories.map(function (c) {
      return {
        key: c.key, name: c.name, desc: c.desc,
        count: articles.filter(function (a) { return a.cat === c.key; }).length,
      };
    }).sort(function (a, b) { return b.count - a.count; });
  }

  return {
    categories: categories,
    authors: authors,
    tagDict: tagDict,
    articles: articles,
    seedMessages: seedMessages,
    getArticle: getArticle,
    catName: catName,
    authorOf: authorOf,
    tagStats: tagStats,
    catStats: catStats,
    seedComments: seedComments,
    buildBody: buildBody,
    svgDataUri: svgDataUri,
    coverOf: coverOf,
  };
})();
