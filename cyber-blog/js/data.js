/* ============================================================
 * data.js —— 模拟业务数据层
 * 内容：20 篇多元化测试文章（不同分类/标签/篇幅/热度）、
 *       分类与标签元数据、热门评论种子数据
 * 说明：封面与插图使用 utils.genCover 程序化生成 SVG，
 *       无外部图片依赖，可完全离线运行
 * ============================================================ */
(function () {
  'use strict';
  const U = window.CBUtil;

  /** 内联插图快捷函数：按 seed 生成独立风格的 SVG data URI */
  const IMG = (seed, caption) =>
    `<img data-src="${U.genCover(seed, '')}" alt="${U.esc(caption || '文章插图')}" class="cb-lazy">` +
    (caption ? `<p style="text-align:center;color:var(--text-3);font-size:.8rem;margin-top:-4px">▲ ${U.esc(caption)}</p>` : '');

  /* ---------------- 文章数据 ---------------- */
  const RAW = [
    {
      id: 'a001',
      title: '2026 前端超进化：从像素工匠到体验架构师',
      category: '前端开发',
      tags: ['前端工程化', '趋势观察', '性能优化'],
      author: '星核船长',
      publishDate: '2026-11-18',
      updateDate: '2026-12-01',
      baseLikes: 1286,
      baseViews: 20543,
      baseFavs: 356,
      pinned: true,
      summary: '当编译器开始理解设计意图，当浏览器原生拥抱响应式组件，前端工程师的职能边界正在被重新定义。本文梳理 2026 年前端领域最具确定性的六个进化方向。',
      content: `
<h2>一、开篇：一场静悄悄的范式迁移</h2>
<p>十年前我们谈论前端，谈论的是<mark>像素级还原</mark>；五年前我们谈论的是组件化与工程化；而今天，编译器开始理解设计意图，浏览器原生拥抱了几乎所有的现代范式。前端工程师的职能，正在从「实现界面」进化为「<strong>架构体验</strong>」。</p>
<blockquote>未来已来，只是分布不均。 —— 威廉·吉布森</blockquote>
${IMG('a001-1', '前端能力边界的扩张轨迹')}
<h2>二、确定性趋势盘点</h2>
<h3>2.1 原生优先（Web Platform First）</h3>
<p>View Transitions、Container Queries、Popover API、CSS Nesting……越来越多的能力从框架下放到平台。框架的价值从「提供能力」转向「<strong>组织复杂度</strong>」。</p>
<pre data-lang="css"><code>/* 原生 CSS 嵌套 + 容器查询：2026 已是默认写法 */
.card-wrap {
  container-type: inline-size;

  & .card {
    display: grid;
    gap: 12px;

    @container (min-width: 480px) {
      grid-template-columns: 240px 1fr;
    }
  }
}</code></pre>
<h3>2.2 岛屿架构与局部水合</h3>
<p>整页水合正在退场，<strong>岛屿架构</strong>让交互单元按需复活。首屏 JS 体积中位数在两年内下降了约 43%。</p>
<ul>
  <li>静态内容：零 JS 直出，CDN 边缘缓存</li>
  <li>交互孤岛：Web Components 按需水合</li>
  <li>数据层：Server Components + 流式注水</li>
</ul>
<h3>2.3 AI 协作式开发</h3>
<p>AI 不再只是补全代码，而是接管了<mark>从需求到 PR 的完整链路</mark>。工程师的核心竞争力迁移为：架构判断、体验审美与系统思维。</p>
${IMG('a001-2', 'AI 协作开发流程示意')}
<h2>三、给从业者的四条建议</h2>
<ol>
  <li><strong>深耕平台</strong>：框架会更迭，Web 平台标准是长期资产；</li>
  <li><strong>性能敏感</strong>：Web Vitals 已深度影响搜索权重与商业指标；</li>
  <li><strong>建立品味</strong>：当实现被 AI 接管，审美与判断成为护城河；</li>
  <li><strong>保持好奇</strong>：WebGPU、WebNN 等新大陆正在打开。</li>
</ol>
<pre data-lang="javascript"><code>// 用 Performance API 建立你的个人性能基线
const observer = new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    // 上报 LCP / INP / CLS 到自建看板
    report(entry.name, entry.startTime, entry.duration);
  }
});
observer.observe({ type: 'largest-contentful-paint', buffered: true });</code></pre>
<h2>四、结语</h2>
<p>工具会过时，范式会更替，但「<strong>在约束中创造最佳体验</strong>」这个命题永远成立。愿我们都能在下一个十年，继续做体验的架构师。</p>`
    },
    {
      id: 'a002',
      title: '手写一个赛博朋克风粒子星云引擎',
      category: '前端开发',
      tags: ['Canvas', '动画特效', '可视化'],
      author: '星核船长',
      publishDate: '2026-10-26',
      updateDate: '2026-11-02',
      baseLikes: 964,
      baseViews: 15320,
      baseFavs: 268,
      pinned: false,
      summary: '用 200 行原生 JavaScript 打造可交互的 3D 星云粒子系统：透视投影、鼠标引力场、色相漂移与性能优化全解析。',
      content: `
<h2>为什么是 Canvas</h2>
<p>在所有前端视觉方案里，Canvas 是<mark>自由度与性能的最佳平衡点</mark>：没有 DOM 的布局开销，也没有 WebGL 的上手门槛。一个星云引擎，200 行代码足矣。</p>
<h2>核心：三维坐标的透视投影</h2>
<p>星云本质是一群带 z 轴深度的点。把 3D 坐标投影到 2D 屏幕只需一个公式：</p>
<pre data-lang="javascript"><code>const FOV = 320; // 视场距离，决定透视强度

function project(p) {
  const scale = FOV / (FOV + p.z);
  return {
    x: p.x * scale + canvas.width / 2,
    y: p.y * scale + canvas.height / 2,
    scale,          // 同时决定粒子大小与亮度
    depth: p.z
  };
}</code></pre>
<h2>鼠标引力场：让星云「活」过来</h2>
<p>对每个粒子施加一个指向鼠标的弱引力，再叠加回弹力，就能得到迷人的「被吸引又挣脱」的动态：</p>
<pre data-lang="javascript"><code>particle.vx += (mouse.x - projected.x) * 0.0004 * strength;
particle.vy += (mouse.y - projected.y) * 0.0004 * strength;
particle.vx *= 0.96;  // 阻尼，防止能量无限累积
particle.vy *= 0.96;
particle.x += particle.vx;
particle.y += particle.vy;</code></pre>
${IMG('a002-1', '粒子在引力场中的轨迹')}
<h2>三个关键性能技巧</h2>
<ol>
  <li><strong>离屏渲染</strong>：光晕贴图预渲染到离屏 canvas，主循环只做 <code>drawImage</code>；</li>
  <li><strong>设备像素比上限</strong>：DPR 超过 2 时封顶，避免 4K 屏 4 倍填充压力；</li>
  <li><strong>动态降级</strong>：帧率低于 45 时自动削减 30% 粒子数。</li>
</ol>
<blockquote>性能优化的第一法则：先测量，再动手。requestAnimationFrame 的回调里塞一个简单计数器，就是最朴素的帧率计。</blockquote>
<h2>色相漂移：赛博感的灵魂</h2>
<p>让粒子色相随时间做 <code>sin</code> 漂移，并叠加拖尾残影（每帧用半透明矩形覆盖画布而非清屏），霓虹感立刻拉满：</p>
<pre data-lang="javascript"><code>ctx.fillStyle = 'rgba(4, 6, 15, 0.22)'; // 半透明覆盖形成拖尾
ctx.fillRect(0, 0, w, h);

const hue = baseHue + Math.sin(t * 0.0004 + particle.phase) * 40;
ctx.fillStyle = \`hsla(\${hue}, 100%, 65%, \${alpha})\`;</code></pre>
<h2>小结</h2>
<p>粒子系统的魅力在于：<strong>用最简单的规则，涌现出最复杂的美丽</strong>。完整的引擎代码已应用在本站背景中——按 F12，亲自看看它如何呼吸。</p>`
    },
    {
      id: 'a003',
      title: 'LocalStorage 深度指南：把数据库装进浏览器',
      category: '前端开发',
      tags: ['LocalStorage', '数据持久化', '离线应用'],
      author: '星核船长',
      publishDate: '2026-09-14',
      updateDate: '2026-09-20',
      baseLikes: 733,
      baseViews: 11290,
      baseFavs: 194,
      pinned: false,
      summary: '同步阻塞、5MB 限额、仅存字符串……绕开 LocalStorage 的所有坑，设计一套带版本管理、命名空间与变更订阅的迷你持久化框架。',
      content: `
<h2>一、先认清边界</h2>
<p>LocalStorage 常被滥用，也常被低估。它有三个必须刻在脑子里的特性：</p>
<ul>
  <li><strong>同步阻塞</strong>：主线程读写，大数据量会掉帧；</li>
  <li><strong>约 5MB 限额</strong>：存 JSON 前先做体积预算；</li>
  <li><strong>只存字符串</strong>：对象必须序列化，且要容错解析。</li>
</ul>
<h2>二、一个健壮的存储封装</h2>
<pre data-lang="javascript"><code>const NS = 'myapp:v1:'; // 命名空间 + 版本号

const store = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(NS + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback; // 数据损坏时静默降级
    }
  },
  set(key, value) {
    localStorage.setItem(NS + key, JSON.stringify(value));
  }
};</code></pre>
<h2>三、命名空间与数据迁移</h2>
<p>版本号是性价比最高的保险丝。结构升级时递增版本，旧数据平滑迁移或直接废弃：</p>
<pre data-lang="javascript"><code>function migrate() {
  const v2 = store.get('profile');
  const v1Raw = localStorage.getItem('myapp:profile');
  if (v1Raw && !v2) {
    store.set('profile', JSON.parse(v1Raw)); // v1 -> v2 搬迁
    localStorage.removeItem('myapp:profile');
  }
}</code></pre>
<h2>四、变更订阅：让 UI 自动响应</h2>
<p>借助 <code>storage</code> 事件可以监听<strong>其他标签页</strong>的数据变化，实现多标签状态同步：</p>
<pre data-lang="javascript"><code>window.addEventListener('storage', (e) => {
  if (e.key === NS + 'theme') {
    applyTheme(JSON.parse(e.newValue)); // 另一个标签页切换了主题
  }
});</code></pre>
${IMG('a003-1', '多标签页数据同步示意')}
<h2>五、什么时候不该用它</h2>
<ol>
  <li>单条数据超过几百 KB —— 考虑 IndexedDB；</li>
  <li>需要复杂查询与索引 —— IndexedDB 或 SQLite WASM；</li>
  <li>高頻写场景 —— 先内存合并，定时批量落盘。</li>
</ol>
<blockquote>本站全部交互数据（点赞、评论、收藏、主题、阅读进度）都基于这套路由方案持久化——你可以放心刷新、关机，明天回来它们还在。</blockquote>
<h2>六、总结</h2>
<p>LocalStorage 不是玩具，也不是数据库。它是<strong>用户侧的随身口袋</strong>——装得下偏好与足迹，装不下整个世界。认清边界，它就是纯前端应用的基石。</p>`
    },
    {
      id: 'a004',
      title: 'CSS 磨砂玻璃拟态完全手册（Glassmorphism）',
      category: '设计美学',
      tags: ['CSS', 'UI设计', '视觉特效'],
      author: '星核船长',
      publishDate: '2026-08-30',
      updateDate: '2026-09-05',
      baseLikes: 851,
      baseViews: 13477,
      baseFavs: 231,
      pinned: true,
      summary: 'backdrop-filter 的正确打开方式：从毛玻璃卡片、发光描边到全息渐变边框，一文掌握赛博 UI 的全部玻璃质感配方。',
      content: `
<h2>一、玻璃拟态三要素</h2>
<p>一个合格的磨砂玻璃卡片由三层视觉构成：<mark>半透明底色</mark>、<strong>背景虚化</strong>、<strong>微妙边框</strong>。缺一层就廉价，多一层就油腻。</p>
<pre data-lang="css"><code>.glass-card {
  background: rgba(15, 25, 50, 0.55);
  backdrop-filter: blur(14px) saturate(160%);
  -webkit-backdrop-filter: blur(14px) saturate(160%); /* Safari 兼容 */
  border: 1px solid rgba(120, 180, 255, 0.18);
  border-radius: 16px;
}</code></pre>
<h2>二、发光描边的两种流派</h2>
<h3>2.1 外发光（box-shadow 流）</h3>
<pre data-lang="css"><code>.glow {
  box-shadow:
    0 0 24px rgba(0, 229, 255, 0.28),
    inset 0 0 12px rgba(0, 229, 255, 0.08); /* 内外双光源 */
}</code></pre>
<h3>2.2 渐变边框（双背景流）</h3>
<p>利用 <code>padding-box</code> 与 <code>border-box</code> 两层背景，实现任意渐变描边：</p>
<pre data-lang="css"><code>.holo-border {
  border: 1.5px solid transparent;
  border-radius: 16px;
  background:
    linear-gradient(var(--bg), var(--bg)) padding-box,
    conic-gradient(from 0deg, #0ff, #b4d, #f84, #0ff) border-box;
}</code></pre>
${IMG('a004-1', '渐变全息边框效果')}
<h2>三、可旋转的全息边框</h2>
<p>配合 <code>@property</code> 注册自定义属性，让 conic-gradient 的角度真正动起来：</p>
<pre data-lang="css"><code>@property --angle {
  syntax: '&lt;angle&gt;';
  initial-value: 0deg;
  inherits: false;
}
.holo-spin {
  animation: spin-border 5s linear infinite;
}
@keyframes spin-border {
  to { --angle: 360deg; }
}</code></pre>
<blockquote>本站的置顶文章卡片使用的正是这套方案——注意看它边框上流动的光。</blockquote>
<h2>四、性能与兼容红线</h2>
<ul>
  <li><code>backdrop-filter</code> 每帧重新采样背景，同屏建议 <strong>不超过 8 个</strong>模糊层；</li>
  <li>低性能设备可用 <code>@supports not (backdrop-filter: blur(1px))</code> 降级为纯色；</li>
  <li>Safari 需要同时写 <code>-webkit-backdrop-filter</code>。</li>
</ul>
<h2>五、 checklist：玻璃卡片自检清单</h2>
<ol>
  <li>底色透明度是否在 0.4~0.7 之间？</li>
  <li>是否有至少 1px 的边框提供「玻璃厚度」？</li>
  <li>下方是否有足够对比度的内容可以透出？</li>
  <li>文字是否仍然满足 WCAG AA 对比度？</li>
</ol>
<p>满足四条，你的玻璃拟态就超过了 80% 的实现。</p>`
    },
    {
      id: 'a005',
      title: '我的第一次原地小行星登陆模拟',
      category: '星际科幻',
      tags: ['航天', '硬核科幻', '模拟器'],
      author: '星核船长',
      publishDate: '2026-07-21',
      updateDate: '2026-08-01',
      baseLikes: 642,
      baseViews: 9860,
      baseFavs: 143,
      pinned: false,
      summary: '写了一个小行星着陆物理模拟器：变推力引擎、燃料最优轨迹与皮球式弹跳着陆。本文记录三周踩坑全记录。',
      content: `
<h2>起点：一个看似简单的问题</h2>
<p>「把一个飞行器从 10km 高空软着陆到小行星表面」——这个问题迷住我的瞬间，我就知道接下来的三个周末没了。</p>
<h2>物理模型：比想象中难缠的低重力</h2>
<p>小行星表面重力只有地球的 <strong>0.0003 倍</strong>。这意味着逃逸速度可能只有 0.2 m/s——<mark>你跳一下就永远离开了</mark>。着陆窗口窄得令人发指。</p>
<pre data-lang="python"><code># 简化的一维着陆动力学
def step(state, thrust, dt=0.1):
    g = 0.0003 * 9.8          # 小行星表面重力
    mass = 1000                # kg
    fuel_flow = thrust / (3000 * 9.8)  # 比冲 3000s
    state.fuel -= fuel_flow * dt
    acc = thrust / mass - g
    state.v += acc * dt
    state.h += state.v * dt
    return state</code></pre>
<h2>三周踩坑记录</h2>
<h3>第一周：天真的 PID</h3>
<p>我用 PID 控制高度，结果飞行器在 200m 处开始<mark>优雅地上下弹跳</mark>，像一颗倔强的皮球。问题根源：低重力下积分项累积极慢，超调严重。</p>
<h3>第二周：燃料最优的凸优化</h3>
<p>换思路：把问题建模为<strong>最小燃料消耗</strong>的凸优化问题（Suicide Burn 的正统解法）。CVXPY 三行代码出解，效果拔群：</p>
<pre data-lang="python"><code>v = cp.Variable(T)
thrust = cp.Variable(T, nonneg=True)
constraints = [
    v[0] == v0, v[-1] == 0,
    cp.diff(h) == v * dt,
    thrust &lt;= max_thrust,
]
obj = cp.Minimize(cp.sum(thrust) * dt)  # 燃料 = 推力积分</code></pre>
${IMG('a005-1', '燃料最优着陆轨迹 vs PID 弹跳轨迹')}
<h3>第三周：真正麻烦的是姿态</h3>
<p>一维变三维后，四元数让我的头发又少了几根。最终用 <strong>PD 姿态控制器 + 分段制导</strong> 勉强及格。</p>
<h2>收获清单</h2>
<ul>
  <li>重新理解了「fuel-optimal」和「time-optimal」是两个世界；</li>
  <li>学会了数值积分的稳定性陷阱（RK4 永远好于显式欧拉）；</li>
  <li>对真实航天工程师多了一万分的敬意。</li>
</ol>
<blockquote>模拟器的尽头是敬畏——那些把几吨重的机器轻轻放在 4 亿公里外石头上的团队，值得全人类的掌声。</blockquote>`
    },
    {
      id: 'a006',
      title: '用 Web Audio API 合成科幻界面音效',
      category: '前端开发',
      tags: ['Web Audio', '音效', '交互设计'],
      author: '星核船长',
      publishDate: '2026-06-15',
      updateDate: '2026-06-28',
      baseLikes: 518,
      baseViews: 8214,
      baseFavs: 167,
      pinned: false,
      summary: '不加载任何音频文件，用振荡器与增益包络在浏览器里合成科幻感的点击音、点赞音与提示音，全站音效体积 0 KB。',
      content: `
<h2>为什么不用音频文件</h2>
<p>一套完整的 UI 音效包至少 200KB，还要处理预加载与解码时机。而 Web Audio API 可以<mark>用数学直接「算」出声音</mark>：零请求、零体积、毫秒级响应。</p>
<h2>核心概念：振荡器 + 包络</h2>
<p>声音三要素：频率（音高）、振幅（音量）、音色（波形）。科幻 UI 音的秘诀是<strong>快速衰减的包络</strong>：</p>
<pre data-lang="javascript"><code>function beep({ freq = 880, type = 'sine', dur = 0.12, vol = 0.4 }) {
  const ctx = getAudioContext();          // 惰性创建，规避自动播放限制
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;                        // sine/square/sawtooth/triangle
  osc.frequency.value = freq;

  // ADSR 包络：瞬间起音，指数衰减
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}</code></pre>
<h2>四种常用音效配方</h2>
<h3>点击音：短促上扬</h3>
<pre data-lang="javascript"><code>// 频率从 660 滑到 990，时长 80ms，清脆不烦人
const osc = ctx.createOscillator();
osc.frequency.setValueAtTime(660, ctx.currentTime);
osc.frequency.exponentialRampToValueAtTime(990, ctx.currentTime + 0.08);</code></pre>
<h3>点赞音：双音上行</h3>
<p>两个正弦波间隔 70ms 依次播放（523Hz → 784Hz），形成「叮-咚」的愉悦感。</p>
<h3>错误音：低频锯齿</h3>
<p>220Hz 锯齿波 + 150ms 衰减，天然带有「拒绝感」。</p>
<h3>成功音：琶音三连</h3>
${IMG('a006-1', '琶音音效的波形示意')}
<h2>工程要点</h2>
<ol>
  <li><strong>AudioContext 必须在用户手势后创建</strong>，否则被浏览器静音；</li>
  <li>所有音效走一个主 <code>GainNode</code>，音量全局可调；</li>
  <li>提供静音开关——用户永远有不喜欢声音的权利。</li>
</ol>
<blockquote>本站所有音效都由这套方案实时合成，你可以在右下角工具栏里调节音量或直接关闭。</blockquote>
<h2>结语</h2>
<p>当视觉的卷无可卷之后，声音是下一个体验高地。用 20 行代码给界面装上「声音的表情」，这笔投资永远划算。</p>`
    },
    {
      id: 'a007',
      title: '大语言模型微调实战：从 LoRA 到部署上线',
      category: '人工智能',
      tags: ['LLM', '微调', '实战项目'],
      author: '星核船长',
      publishDate: '2026-05-08',
      updateDate: '2026-05-30',
      baseLikes: 1097,
      baseViews: 18234,
      baseFavs: 402,
      pinned: false,
      summary: '用 24G 显存完成一个 7B 模型的领域微调：数据清洗、LoRA 超参、量化部署与效果评估的完整流水线复盘。',
      content: `
<h2>项目目标</h2>
<p>让开源 7B 模型学会「赛博科幻风文案」的写作风格，并能稳定输出结构化的博客大纲。</p>
<h2>第一步：数据比模型更重要</h2>
<p>清洗了 4200 条高质量样本，规则只有三条：</p>
<ul>
  <li>长度分布贴近真实使用场景（200~1500 字）；</li>
  <li>剔除任何可能引起版权争议的内容；</li>
  <li>用规则 + 小模型双重过滤低质样本，宁缺毋滥。</li>
</ul>
<blockquote>经验公式：1k 条高质量数据 &gt; 10k 条噪声数据。数据质量的边际收益永远高于数据数量。</blockquote>
<h2>第二步：LoRA 微调超参表</h2>
<pre data-lang="json"><code>{
  "lora_rank": 16,
  "lora_alpha": 32,
  "lora_dropout": 0.05,
  "target_modules": ["q_proj", "v_proj"],
  "learning_rate": 2e-4,
  "batch_size": 4,
  "gradient_accumulation": 8,
  "epochs": 3,
  "max_seq_len": 2048
}</code></pre>
<p>显存占用从全参微调的 ~80GB 降到 <strong>19.6GB</strong>，一张消费级显卡就能跑。</p>
${IMG('a007-1', '训练损失曲线')}
<h2>第三步：量化部署</h2>
<p>INT4 量化后模型体积从 13.5GB 压到 4.1GB，配合 vLLM 部署，单卡吞吐达到 <strong>47 tokens/s</strong>：</p>
<pre data-lang="bash"><code># 4-bit 量化 + vLLM 起服务
python -m vllm.entrypoints.openai.api_server \\
  --model ./merged-model \\
  --quantization awq \\
  --max-model-len 4096</code></pre>
<h2>第四步：评估不能只靠感觉</h2>
<ol>
  <li>构建 200 条盲测集，人工双盲打分；</li>
  <li>客观指标：风格相似度（嵌入余弦）提升 38%；</li>
  <li>主观指标：盲测偏好率从基线 21% 提升到 67%。</li>
</ol>
<h2>踩坑总结</h2>
<ul>
  <li>学习率超过 5e-4 几乎必然灾难性遗忘；</li>
  <li>epoch 超过 4 开始过拟合，输出出现复读机模式；</li>
  <li>合并 LoRA 后务必重新跑一遍评测，合并本身可能引入数值误差。</li>
</ul>`
    },
    {
      id: 'a008',
      title: 'Vim 十二年：肌肉记忆背后的效率哲学',
      category: '工具效率',
      tags: ['Vim', '效率', '开发工具'],
      author: '星核船长',
      publishDate: '2026-04-12',
      updateDate: '2026-04-15',
      baseLikes: 445,
      baseViews: 6713,
      baseFavs: 121,
      pinned: false,
      summary: '十二年 Vim 用户的真心话：它不是玄学，而是一门「编辑语言」。语法、组合与心流，才是效率的真正来源。',
      content: `
<h2>Vim 是一门语言</h2>
<p>Vim 的核心不是快捷键，而是<mark>一门可以组词的编辑语言</mark>：动词 + 名词。</p>
<pre data-lang="text"><code>动词（操作）  +  数词  +  名词（范围）
d            +  3    +  w    =  删除三个单词
ci"                            =  清空引号内内容并进入插入模式
y$                              =  复制到行尾</code></pre>
<p>学会语法后，你不再是「记住一千个快捷键」，而是「说出一句编辑的话」。</p>
<h2>每天省下的 40 分钟去了哪里</h2>
<p>普通编辑操作平均需要移动鼠标 1.2 秒，键盘组合 0.3 秒。一个每天编辑 2000 次的重度用户，<strong>一天净省约 30~40 分钟</strong>。但真正的收益不是时间，而是<strong>心流的连续性</strong>——手不必离开键盘，思绪就不必刹车。</p>
${IMG('a008-1', '鼠标流 vs 键盘流的心流对比')}
<h2>我的启蒙三步法</h2>
<ol>
  <li><strong>第一周</strong>：只用 hjkl、i、Esc，先戒掉方向键；</li>
  <li><strong>第一个月</strong>：掌握动词（d/c/y）× 名词（w/e/$/0）；</li>
  <li><strong>三个月</strong>：把 Vim 插件装进 IDE（IDEA/VSCode 都支持），在真实项目里浸泡。</li>
</ol>
<h2>诚实的建议</h2>
<ul>
  <li>如果你的工作以「读」为主、「写」为辅，收益有限，别神化它；</li>
  <li>团队协作规范比个人工具更重要，Vim 键位不影响你写好代码；</li>
  <li>任何时候，<strong>解决问题的思路</strong>都比输入速度值钱。</li>
</ol>
<blockquote>工具的目标是消失。当你感觉不到 Vim 的存在，只感觉到代码在流动，它就赢了。</blockquote>`
    },
    {
      id: 'a009',
      title: '三体问题与混沌：为什么宇宙不允许精确预言',
      category: '星际科幻',
      tags: ['物理', '混沌理论', '硬核科幻'],
      author: '星核船长',
      publishDate: '2026-03-19',
      updateDate: '2026-03-25',
      baseLikes: 776,
      baseViews: 12045,
      baseFavs: 209,
      pinned: false,
      summary: '三体人真的无法预测恒纪元吗？从庞加莱到洛伦兹，聊聊确定性混沌如何扼杀了拉普拉斯妖，以及《三体》里被忽略的数学彩蛋。',
      content: `
<h2>一个折磨了数学家三百年的问题</h2>
<p>两体问题有解析解——开普勒定律优雅地描述了行星椭圆轨道。但当第三颗恒星加入，方程瞬间从「可解」跌入「<strong>不可解析</strong>」的深渊。庞加莱在 1890 年证明了这一点，也顺手发明了混沌理论。</p>
<h2>确定性 ≠ 可预测性</h2>
<p>混沌系统最反直觉的地方在于：<mark>方程完全确定，未来却不可预测</mark>。原因是对初始条件的极端敏感——蝴蝶效应的数学名字叫「正李雅普诺夫指数」。</p>
<pre data-lang="python"><code># 洛伦兹吸引子：混沌最著名的画像
import numpy as np

sigma, rho, beta = 10, 28, 8/3
def lorenz(state):
    x, y, z = state
    return [sigma*(y-x), x*(rho-z)-y, x*y-beta*z]

# 初始误差 1e-9，30 个时间单位后两条轨迹完全分离
# 这就是「差之毫厘，谬以千里」的数学本体</code></pre>
${IMG('a009-1', '洛伦兹吸引子：蝴蝶形状的混沌轨迹')}
<h2>《三体》里的数学彩蛋</h2>
<p>刘慈欣设定三体人拥有高度文明却无法预测三颗恒星的运动，这个设定<strong>在数学上完全成立</strong>：</p>
<ul>
  <li>半人马座三星本身就是真实的三体系统；</li>
  <li>即使测量精度达到普朗克尺度，李雅普诺夫时间也会让预言在数百年内失效；</li>
  <li>书中「乱纪元」的不可计算性，正是混沌理论的文学化表达。</li>
</ul>
<h2>拉普拉斯妖之死</h2>
<p>拉普拉斯曾设想：若知晓宇宙中每个原子的状态，就能推算过去与未来。混沌理论宣判了这位妖精的死刑——<strong>你永远无法无限精确地测量，而混沌会无限放大误差</strong>。</p>
<h2>混沌之美的另一面</h2>
<ol>
  <li>天气不能长期预报，但气候可以统计预测；</li>
  <li>单条轨迹不可测，但吸引子（系统最终的去处）稳定存在；</li>
  <li>生命、市场、文明，或许都是漂浮在混沌之海上的秩序之岛。</li>
</ol>
<blockquote>我们无法预言风暴，但可以学会建造抗风的船——这是混沌留给工程学的礼物。</blockquote>`
    },
    {
      id: 'a010',
      title: '从零搭建家庭实验室：软路由与全屋覆盖',
      category: '工具效率',
      tags: ['家庭网络', '折腾', 'NAS'],
      author: '星核船长',
      publishDate: '2026-02-08',
      updateDate: '2026-02-14',
      baseLikes: 389,
      baseViews: 5988,
      baseFavs: 98,
      pinned: false,
      summary: '一台小主机、两个 AP、三条 VLAN：记录我把家里网络改造成「企业级」的全过程，含拓扑图与踩坑清单。',
      content: `
<h2>为什么要折腾家庭网络</h2>
<p>起因很简单：远程开发时 SSH 频繁掉线。排查后发现是运营商光猫的 NAT 表太小。既然要动手，索性一步到位。</p>
<h2>硬件清单（总预算 ~1200 元）</h2>
<ul>
  <li>N100 小主机 ×1（软路由，功耗 6W）</li>
  <li>Wi-Fi 6 AP ×2（客厅 + 书房，有线回程）</li>
  <li>2.5G 交换机 ×1</li>
  <li>二手 NAS 盘位机 ×1（后续扩展）</li>
</ul>
<h2>网络拓扑设计</h2>
<p>三条 VLAN 隔离是精髓：<strong>设备区、访客区、IoT 区</strong>互不可见，智能音箱再也无法嗅探我的开发机。</p>
<pre data-lang="text"><code>光猫(桥接) ── 软路由(N100)
              ├─ VLAN 10 管理区：开发机/NAS
              ├─ VLAN 20 日常区：手机/平板
              ├─ VLAN 30 IoT 区：音箱/摄像头（禁止出墙）
              └─ VLAN 40 访客区：限速 10Mbps</code></pre>
${IMG('a010-1', '全屋网络拓扑示意')}
<h2>踩坑清单（血泪版）</h2>
<ol>
  <li>光猫改桥接要打运营商电话报备，否则三天后被远程改回；</li>
  <li>AP 漫游设置 802.11k/v/r 三件套要同时开，不然手机「粘」在弱信号 AP 上；</li>
  <li>IoT 设备大多不支持 VLAN tag，必须在交换机上做端口 VLAN；</li>
  <li>PPPoE 拨号千万别开硬件加速的某些旧驱动，会莫名丢包。</li>
</ol>
<h2>成果验收</h2>
<p>全屋任意角落延迟 &lt; 3ms（到网关），SSH 三周零掉线，Speedtest 跑满千兆。最重要的是——<strong>折腾本身就很快乐</strong>。</p>
<blockquote>家庭实验室的本质不是设备，是对「我的数字生活我做主」的实践。</blockquote>`
    },
    {
      id: 'a011',
      title: '赛博朋克 2077 的 UI 设计语言拆解',
      category: '设计美学',
      tags: ['游戏设计', 'UI设计', '赛博朋克'],
      author: '星核船长',
      publishDate: '2026-01-16',
      updateDate: '2026-01-20',
      baseLikes: 692,
      baseViews: 10453,
      baseFavs: 178,
      pinned: false,
      summary: '故障艺术、错位扫描线、暴力红黄配色：为什么《赛博朋克 2077》的 UI 被誉为游戏界面设计的教科书？',
      content: `
<h2>一套有「世界观」的 UI</h2>
<p>大多数游戏的 UI 只是信息面板，而 2077 的 UI 是<mark>世界观的延伸</mark>：所有界面都模拟「义眼投射的 AR 层」，带有人工痕迹与信号噪声——设计先讲出了「科技失控」的故事。</p>
<h2>三大视觉签名</h2>
<h3>1. 故障艺术（Glitch）</h3>
<p>文字错位、色散残影、随机抖动——故障不是 bug，而是<strong>叙事语言</strong>：暗示这个世界的底层秩序并不稳定。</p>
<h3>2. 暴力配色</h3>
<p>高饱和青 + 洋红 + 警示黄的碰撞，在暗色底上形成强烈霓虹感。对照本站的主题系统，你会发现同一套色彩心理学。</p>
<h3>3. 非对称布局</h3>
<p>界面元素故意「不整齐」：倾斜的分割线、错落的模块、超出边界的字符。<strong>秩序中的失序</strong>正是赛博美学的核心。</p>
${IMG('a011-1', '赛博 UI 的三要素：故障、霓虹、失序')}
<h2>值得借鉴的交互细节</h2>
<ul>
  <li><strong>打字机音效反馈</strong>：菜单切换带轻微电流声，增强「硬件感」；</li>
  <li><strong>信息分层</strong>：重要信息大字号高对比，装饰性文字弱化到刚好可读；</li>
  <li><strong>动效克制</strong>：装饰动效集中在状态切换瞬间，避免持续闪烁干扰。</li>
</ol>
<pre data-lang="css"><code>/* 用纯 CSS 复刻文字故障效果 */
.glitch {
  position: relative;
}
.glitch::before,
.glitch::after {
  content: attr(data-text);
  position: absolute;
  inset: 0;
}
.glitch::before {
  color: #0ff;
  animation: glitch-l 2.1s infinite steps(2);
}
.glitch::after {
  color: #f0f;
  animation: glitch-r 1.7s infinite steps(2);
}
@keyframes glitch-l {
  0%, 92% { transform: none; opacity: 0; }
  93% { transform: translate(-3px, 1px); opacity: .8; }
  100% { transform: none; opacity: 0; }
}</code></pre>
<h2>写在最后</h2>
<p>好的主题化 UI 从不是「换个颜色」，而是<strong>用视觉讲一个完整的故事</strong>。这是 2077 教给所有界面设计师的一课。</p>`
    },
    {
      id: 'a012',
      title: 'Rust 入门三个月：所有权给我的思维重塑',
      category: '编程语言',
      tags: ['Rust', '编程语言', '学习笔记'],
      author: '星核船长',
      publishDate: '2025-12-22',
      updateDate: '2026-01-02',
      baseLikes: 823,
      baseViews: 12876,
      baseFavs: 245,
      pinned: false,
      summary: '与借用检查器搏斗 90 天后的复盘：所有权不是障碍，而是一套把「资源生命周期」显式化的思维框架。',
      content: `
<h2>开局：与编译器的战争</h2>
<p>前两周我在和 borrow checker 的争吵中度过。直到某天深夜我突然意识到：<strong>编译器不是在阻止我，而是在替我设计</strong>。</p>
<h2>所有权的三个定律</h2>
<ol>
  <li>每个值有唯一所有者；</li>
  <li>同一时刻要么一个可变借用，要么多个不可变借用；</li>
  <li>所有者离开作用域，值被释放。</li>
</ol>
<pre data-lang="rust"><code>fn main() {
    let s1 = String::from("星核");
    let s2 = s1;            // 所有权移动（move），s1 失效
    // println!("{}", s1);  // 编译错误：value borrowed after move

    let s3 = s2.clone();    // 深拷贝，两者都有效
    println!("{} {}", s2, s3);
}</code></pre>
<h2>思维重塑的三个瞬间</h2>
<h3>瞬间一：共享可变状态是万恶之源</h3>
<p>在 Rust 里共享可变需要 <code>RefCell</code> 或 <code>Mutex</code> 显式声明。这种「麻烦」逼我把数据流设计得更清晰。</p>
<h3>瞬间二：生命周期是文档</h3>
<p>标注生命周期时，我第一次真正想清楚了「这个引用活多久」。回到其他语言，我开始<mark>本能地追问每个指针的所有权</mark>。</p>
<h3>瞬间三：错误处理变成享受</h3>
<pre data-lang="rust"><code>let content = std::fs::read_to_string("config.toml")
    .map_err(|e| format!("读取配置失败: {e}"))?;   // 错误传播优雅如诗</code></pre>
${IMG('a012-1', '所有权转移示意图')}
<h2>给初学者的真心建议</h2>
<ul>
  <li>别用「聪明」的写法绕过检查器，那是在逃避学习；</li>
  <li>编译错误信息是最好的教材，逐字读完；</li>
  <li>先写「笨拙但正确」的代码，再逐步引入惯用法。</li>
</ul>
<blockquote>Rust 的陡峭学习曲线，本质是在偿还其他语言欠下的技术债——你迟早要懂这些，只是 Rust 让你现在就懂。</blockquote>`
    },
    {
      id: 'a013',
      title: '我的 2025 年度书单：十本重塑认知的书',
      category: '生活随笔',
      tags: ['阅读', '年度总结', '认知升级'],
      author: '星核船长',
      publishDate: '2025-12-05',
      updateDate: '2025-12-28',
      baseLikes: 356,
      baseViews: 5432,
      baseFavs: 87,
      pinned: false,
      summary: '一年读 47 本，留下 10 本值得重读的好书：从复杂系统到科幻美学，从 coding 哲学到城市观察。',
      content: `
<h2>选书标准</h2>
<p>能进入这份书单的书必须满足：一年后我依然记得它的核心论点，且至少改变过我一次具体决策。</p>
<h2>科幻与哲学</h2>
<h3>《光逝》—— 乔治·马丁</h3>
<p>「美的事物终将逝去」的极致书写。读完后我把「记录」这件事看得更重——这也是本站存在的私人理由之一。</p>
<h3>《规模》—— 杰弗里·韦斯特</h3>
<p>为什么城市越大越有活力，公司越大越脆弱？标度律贯穿生物、城市与公司，读完看世界的分辨率直接提升一档。</p>
<h2>技术与思维</h2>
<h3>《设计数据密集型应用》（DDIA）</h3>
<p>后端工程师的圣经，但前端读它同样受益——理解存储引擎，才能理解接口为什么这样设计。</p>
<h3>《程序员修炼之道》20 周年版</h3>
<p>重读最大的收获：「提供选项，别找借口」。DRY 原则的正交性章节，每次读都有新体会。</p>
<h2>杂食区</h2>
<ul>
  <li>《夜晚的潜水艇》—— 陈春成：中文写作的想象力新高度</li>
  <li>《ville rouge》城市观察笔记：空间如何塑造行为</li>
  <li>《纳瓦尔宝典》：财富与幸福的算法化思考</li>
</ul>
${IMG('a013-1', '年度阅读统计可视化')}
<h2>阅读方法年度迭代</h2>
<ol>
  <li><strong>主题式阅读</strong>：一次围绕一个主题读 3~4 本，形成观点对冲；</li>
  <li><strong>输出倒逼输入</strong>：每本书强制写一篇读后笔记，哪怕只有 300 字；</li>
  <li><strong>允许弃书</strong>：50 页内无法建立期待就放下，时间是最大成本。</li>
</ol>
<h2>2026 阅读计划</h2>
<p>方向锁定：<strong>复杂系统、认知科学、中文科幻史</strong>。数量目标从 47 本下调到 30 本——把重读比例提高到 40%。</p>`
    },
    {
      id: 'a014',
      title: '响应式设计防守指南：18 个经典布局翻车现场',
      category: '前端开发',
      tags: ['响应式', '移动端', 'CSS'],
      author: '星核船长',
      publishDate: '2025-11-10',
      updateDate: '2025-11-18',
      baseLikes: 567,
      baseViews: 9102,
      baseFavs: 156,
      pinned: false,
      summary: '从 iOS 安全区到安卓软键盘顶飞页面：18 个真实项目里出现过的响应式翻车案例，每一条都是生产环境的教训。',
      content: `
<h2>为什么「在我的电脑上没问题」</h2>
<p>响应式翻车的根源：开发者的测试环境永远比用户的真实环境<mark>干净一百万倍</mark>。本文案例来自近三年真实工单。</p>
<h2>视口类陷阱</h2>
<h3>案例 1：100vh 在 iOS 上「长高」</h3>
<p>Safari 的地址栏收起/展开会改变视口高度，导致 <code>100vh</code> 的全屏 Banner 露出一段空白。解法：</p>
<pre data-lang="css"><code>.fullscreen {
  height: 100vh;
  height: 100dvh;  /* 动态视口，现代浏览器兜底 */
}</code></pre>
<h3>案例 2：软键盘顶飞 fixed 元素</h3>
<p>Android 键盘弹起会压缩视口，fixed 定位的底部按钮被顶到键盘上方。改用 <code>VisualViewport</code> API 动态计算：</p>
<pre data-lang="javascript"><code>if (window.visualViewport) {
  visualViewport.addEventListener('resize', () => {
    const offset = window.innerHeight - visualViewport.height;
    bottomBar.style.transform = \`translateY(-\${offset}px)\`;
  });
}</code></pre>
<h2>样式类陷阱</h2>
<ul>
  <li><strong>案例 5</strong>：1px 边框在 DPR=3 屏上消失 → 用 <code>transform: scale(0.33)</code> 画真·细线；</li>
  <li><strong>案例 7</strong>：<code>gap</code> 在旧版 Safari flex 里不生效 → 兜底 margin 方案；</li>
  <li><strong>案例 9</strong>：横屏时 <code>orientation</code> 媒体查询与宽高比查询冲突 → 优先 <code>aspect-ratio</code>。</li>
</ul>
<h2>交互类陷阱</h2>
<ol>
  <li><strong>案例 12</strong>：300ms 点击延迟的幽灵仍在老款安卓 WebView 里游荡 → 全局 <code>touch-action: manipulation</code>；</li>
  <li><strong>案例 14</strong>：iOS 输入框聚焦自动放大 → 字号别小于 16px；</li>
  <li><strong>案例 16</strong>：hover 菜单在触屏上「粘住」→ 用 <code>@media (hover: hover)</code> 包裹悬停逻辑。</li>
</ol>
${IMG('a014-1', '多设备视口差异示意')}
<h2>防守 checklist</h2>
<ol>
  <li>真机测试至少覆盖：iOS Safari、Android Chrome、微信内置浏览器；</li>
  <li>所有 fixed 元素在软键盘弹起时验证一遍；</li>
  <li>字体统一用 rem，根字号随设备宽度分档；</li>
  <li>给每个断点拍快照，回归时 diff。</li>
</ol>
<blockquote>响应式的最高境界不是「不翻车」，而是「翻过所有车」——把每一种翻法都变成防御代码。</blockquote>`
    },
    {
      id: 'a015',
      title: '戴森球不是科幻：Kardashev 尺度下的能源狂想',
      category: '星际科幻',
      tags: ['科幻设定', '能源', '费米悖论'],
      author: '星核船长',
      publishDate: '2025-10-01',
      updateDate: '2025-10-12',
      baseLikes: 618,
      baseViews: 9765,
      baseFavs: 132,
      pinned: false,
      summary: '如果文明的上限是能源，戴森球就是必修课：拆解结构力学、轨道动力学与红外观测证据，重新审视这个最宏大的科幻工程。',
      content: `
<h2>从思想实验到严肃科学</h2>
<p>1960 年物理学家弗里曼·戴森提出：一个进入工业成熟期的文明，必然需要包裹恒星获取能量。这不是幻想，而是<mark>热力学第二定律的必然推论</mark>。</p>
<h2>工程硬核版拆解</h2>
<h3>结构方案：不是「球」，是「云」</h3>
<p>刚性球壳在力学上不可行（内部无引力，一碰就散）。现实方案是<strong>戴森云</strong>——数以万亿计的独立采集卫星，各自维持环绕轨道：</p>
<ul>
  <li>每颗卫星 = 薄膜光伏 + 质量投射器；</li>
  <li>材料来源：拆解水星（质量刚好、日照强、轨道合适）；</li>
  <li>能耗回报期：按现有理论约 40~100 年。</li>
</ul>
<h3>轨道动力学：开普勒的慷慨</h3>
<pre data-lang="text"><code>水星质量：3.3×10^23 kg（可拆质量的 ~50%）
太阳常数：1361 W/m²
戴森云半径：约 1 AU
理论输出：~3.8×10^26 W（太阳全功率）</code></pre>
<h2>寻找天上的对手：红外观测</h2>
<p>戴森云的废热会以红外形式泄露。天文学家在 2015 年确实发现了 <strong>Tabby 星（KIC 8462852）</strong>的诡异光变——一度是最佳候选，后续研究倾向于是尘埃，但搜索仍在继续。</p>
${IMG('a015-1', '戴森云结构概念图')}
<h2>费米悖论的一个冷酷答案</h2>
<ol>
  <li>大过滤器可能就在「行星文明 → 星际文明」之间；</li>
  <li>完成戴森工程的文明没有动机广播自己（黑暗森林式的沉默）；</li>
  <li>或者它们已经完成转型，只是我们认不出来——红外过量的恒星清单里，也许就有答案。</li>
</ol>
<blockquote>仰望星空时请记得：那些「缺失的光」，可能正是被更高阶的文明郑重收进了口袋。</blockquote>`
    },
    {
      id: 'a016',
      title: 'TypeScript 类型体操入门：从 Partial 到模板字面量',
      category: '编程语言',
      tags: ['TypeScript', '类型体操', '进阶'],
      author: '星核船长',
      publishDate: '2025-09-06',
      updateDate: '2025-09-10',
      baseLikes: 489,
      baseViews: 7788,
      baseFavs: 143,
      pinned: false,
      summary: '类型体操不是炫技，而是把运行时逻辑前移到编译时。用六个渐进式案例带你入门条件类型、映射类型与 infer。',
      content: `
<h2>心智模型：类型是一层虚拟机</h2>
<p>TS 的类型系统是<strong>图灵完备</strong>的。把泛型当成函数、条件类型当成 if、递归当成循环，体操的大门就打开了。</p>
<h2>案例渐进六连</h2>
<h3>1. Partial 的原理：映射类型</h3>
<pre data-lang="typescript"><code>type MyPartial&lt;T&gt; = {
  [K in keyof T]?: T[K];
};</code></pre>
<h3>2. 条件类型：类型的 if-else</h3>
<pre data-lang="typescript"><code>type IsString&lt;T&gt; = T extends string ? true : false;
type A = IsString&lt;'hello'&gt;;  // true
type B = IsString&lt;42&gt;;       // false</code></pre>
<h3>3. infer：在模式中捕获类型</h3>
<pre data-lang="typescript"><code>type ElementType&lt;T&gt; = T extends (infer E)[] ? E : never;
type C = ElementType&lt;string[]&gt;;  // string</code></pre>
<h3>4. 模板字面量类型</h3>
<pre data-lang="typescript"><code>type Route = \`/\${string}/\${string}\`;
const go = (path: Route) =&gt; {};
go('/user/profile');  // OK
// go('user-profile'); // 编译错误</code></pre>
<h3>5. 递归类型：DeepPartial</h3>
<pre data-lang="typescript"><code>type DeepPartial&lt;T&gt; = {
  [K in keyof T]?: T[K] extends object ? DeepPartial&lt;T[K]&gt; : T[K];
};</code></pre>
<h3>6. 实战：从联合类型生成查找表</h3>
<pre data-lang="typescript"><code>type Events = 'click' | 'hover' | 'scroll';
type Handlers = {
  [E in \`on\${Capitalize&lt;Events&gt;}\`]: (e: unknown) =&gt; void;
};
// { onClick: ...; onHover: ...; onScroll: ... }</code></pre>
${IMG('a016-1', '类型体操知识地图')}
<h2>何时该收手</h2>
<ul>
  <li>类型超过 5 行仍能被同事秒懂 → 可以；</li>
  <li>需要注释解释类型在做什么 → 警报；</li>
  <li>编译器卡顿、报错像天书 → 立刻拆解或回退到简单类型。</li>
</ol>
<blockquote>类型体操的正确姿势：先写清运行时逻辑，再让类型追上来描述它——永远不要反过来。</blockquote>`
    },
    {
      id: 'a017',
      title: '凌晨四点的服务器机房与人生的中场哨',
      category: '生活随笔',
      tags: ['随笔', '运维故事', '成长'],
      author: '星核船长',
      publishDate: '2025-08-15',
      updateDate: '2025-08-20',
      baseLikes: 741,
      baseViews: 11028,
      baseFavs: 165,
      pinned: false,
      summary: '一次凌晨的数据库主从切换事故，让我想明白了一些比技术更重要的事：关于冗余、敬畏，以及给自己的人生设计故障转移。',
      content: `
<h2>事故始末：凌晨 4:17</h2>
<p>监控群炸了。主库磁盘 IO 打满，写入延迟飙升，从库落后 47 秒。作为值班负责人，我的任务是在 30 分钟内完成主从切换。</p>
<h2>切换中的十七分钟</h2>
<ol>
  <li><strong>4:19</strong>：确认从库复制位点，评估数据损失窗口；</li>
  <li><strong>4:23</strong>：应用层切只读，防止脑裂；</li>
  <li><strong>4:28</strong>：提升从库为主，改写 VIP；</li>
  <li><strong>4:31</strong>：核心链路恢复，监控曲线回落。</li>
</ol>
<p>预案演练过 11 次，真正执行用了 14 分钟。写下这些数字，是因为<mark>慌乱时刻唯一能依靠的就是平时写下的每一个字</mark>。</p>
${IMG('a017-1', '监控曲线的凌晨尖峰')}
<h2>复盘会后的三个思考</h2>
<h3>一、冗余不是浪费，是文明的从容</h3>
<p>贵一倍的双活架构，换来的是故障时「优雅降级」的资格。人生也一样——存款、技能、人际关系，都是你的冗余节点。</p>
<h3>二、敬畏系统的复杂度</h3>
<p>任何「我完全理解这个系统」的念头出现时，就是危险开始的时候。复杂系统的行为永远超出个体认知， humbleness 是运维的第一美德。</p>
<h3>三、给自己设计故障转移</h3>
<ul>
  <li>健康检查：定期审视身体与情绪指标；</li>
  <li>自动扩容：让兴趣爱好在主业受挫时承接心理负载；</li>
  <li>异地容灾：把自己放进更大的世界，别让一座城市定义你的全部。</li>
</ul>
<h2>尾声</h2>
<p>走出机房时天边已泛白。凌晨的风有点凉，但我忽然觉得安心——系统恢复了，而我比事故前更强了一点。</p>
<blockquote>所谓成长，就是一次次把「意外」变成「预案」的过程。</blockquote>`
    },
    {
      id: 'a018',
      title: 'Git 底层探秘：原来只是一个内容寻址文件系统',
      category: '工具效率',
      tags: ['Git', '原理', '开发工具'],
      author: '星核船长',
      publishDate: '2025-07-03',
      updateDate: '2025-07-08',
      baseLikes: 421,
      baseViews: 6650,
      baseFavs: 112,
      pinned: false,
      summary: 'blob、tree、commit 三种对象撑起整个 Git 世界。亲手用底层命令拼出一个 commit，你会彻底告别「背命令」的学习方式。',
      content: `
<h2>颠覆认知的第一课</h2>
<p>Git 不存储「差异」，存储的是<strong>完整快照</strong>。每次提交都是项目目录的一张全景照片，差异只是比较时的副产品。</p>
<h2>三种对象构成的世界</h2>
<ul>
  <li><strong>blob</strong>：文件内容（不含文件名）；</li>
  <li><strong>tree</strong>：目录结构（文件名 → blob 的映射）；</li>
  <li><strong>commit</strong>：指向 tree + 父提交 + 元信息。</li>
</ul>
<pre data-lang="bash"><code># 查看任意对象的真身
$ git cat-file -p HEAD
tree 8f3c2a...
parent 71ba9e...
author captain &lt;me@nebula.dev&gt; 1730000000 +0800

    提交信息在这里</code></pre>
<h2>动手：不碰工作区，纯手工造一个提交</h2>
<pre data-lang="bash"><code># 1. 把内容写入对象库，得到 blob hash
$ echo "hello nebula" | git hash-object -w --stdin
d670460b4b4aece5915caf5c68d12f560a9fe3e4

# 2. 用 blob 组装一个 tree
$ git update-index --add --cacheinfo 100644 \\
  d67046 hello.txt
$ git write-tree</code></pre>
${IMG('a018-1', 'Git 对象模型关系图')}
<h2>分支与 HEAD 的真相</h2>
<p>分支只是一个 <strong>41 字节的文本文件</strong>（内容是 commit hash）。所谓「切分支」，不过是换个指针。理解这一点后，rebase、cherry-pick 都不再是黑魔法。</p>
<h2>reflog：后悔药中的后悔药</h2>
<pre data-lang="bash"><code># reset --hard 误删提交？它仍然活在对象库里
$ git reflog
a1b2c3d HEAD@{0}: reset: moving to a1b2c3
e4f5g6h HEAD@{1}: commit: 那个被"删掉"的提交

$ git reset --hard e4f5g6h   # 时光倒流</code></pre>
<h2>学习心得</h2>
<ol>
  <li>底层命令（plumbing）学一遍，高级命令（porcelain）全通透；</li>
  <li>画对象图是解决一切 Git 疑难杂症的万能钥匙；</li>
  <li>不要怕弄坏仓库——<code>reflog</code> 和对象库的不可变性兜底。</li>
</ol>`
    },
    {
      id: 'a019',
      title: 'Prompt 工程的十个反直觉原则',
      category: '人工智能',
      tags: ['Prompt', 'LLM', '方法论'],
      author: '星核船长',
      publishDate: '2025-06-11',
      updateDate: '2025-06-19',
      baseLikes: 878,
      baseViews: 13912,
      baseFavs: 287,
      pinned: false,
      summary: '写了一年生产级 Prompt 后的反思：更礼貌没用、更长的系统提示常常更糟、示例比指令有用……十个用血泪换来的反直觉结论。',
      content: `
<h2>反直觉之一：示例 &gt; 指令</h2>
<p>模型对「做给我看」的理解远好于「告诉我怎么做」。一个高质量示例的边际收益，通常超过三段修饰词堆砌的指令。</p>
<h2>反直觉之二：越长的系统提示越容易失控</h2>
<p>当系统提示超过一定长度，规则之间开始<mark>互相稀释</mark>。解法：规则分层，核心约束 &lt; 5 条，其余放进按需加载的参考文档。</p>
<h2>反直觉之三：「请」「谢谢」真的没用</h2>
<p>礼貌用词对输出质量没有可测量的影响。有影响的是<strong>结构</strong>：标题、分隔符、编号列表。</p>
<h2>反直觉之四：要求「一步步思考」要谨慎</h2>
<p>CoT 提升推理任务表现，但会让简单任务的输出变得冗长。按任务类型分流：</p>
<ul>
  <li>数学/逻辑/多步决策 → 开启思维链；</li>
  <li>翻译/摘要/改写 → 直接给输出格式约定。</li>
</ul>
<h2>反直觉之五到十（速览）</h2>
<ol>
  <li><strong>负面指令低效</strong>：「不要写得太长」不如「控制在 200 字内」；</li>
  <li><strong>角色扮演是双刃剑</strong>：人设提供知识聚焦，也注入刻板偏见；</li>
  <li><strong>温度参数比提示词更能控制发散</strong>；</li>
  <li><strong>few-shot 示例会泄露格式依赖</strong>，上线前要做无示例测试；</li>
  <li><strong>自我一致性投票</strong>（同一问题问 5 次取多数）对事实类任务提升显著；</li>
  <li><strong>最好的 Prompt 是没有 Prompt</strong>：当任务足够清晰，结构化数据 &gt; 自然语言描述。</li>
</ol>
${IMG('a019-1', '不同 Prompt 策略的效果对比')}
<h2>评估：Prompt 工程的命门</h2>
<pre data-lang="python"><code># 最简评估回路：没有评估的 Prompt 调优都是玄学
cases = load_cases("eval_set.jsonl")   # 50 条金标准
for version in prompt_versions:
    score = sum(judge(run(version, c), c) for c in cases) / len(cases)
    log(version, score)   # 每次改动必须过回归</code></pre>
<h2>结语</h2>
<p>Prompt 工程正在从「话术」走向「工程」：版本管理、回归测试、效果评估，一个都不能少。</p>`
    },
    {
      id: 'a020',
      title: '环日轨道上的婚礼：写给三十年后的我们',
      category: '星际科幻',
      tags: ['科幻随笔', '浪漫', '未来畅想'],
      author: '星核船长',
      publishDate: '2025-05-20',
      updateDate: '2025-05-20',
      baseLikes: 512,
      baseViews: 7890,
      baseFavs: 121,
      pinned: false,
      summary: '一篇投稿到《星海文学》的科幻短文：在环日轨道城邦，一对新人的婚礼誓词必须先通过恒星风暴概率评估。',
      content: `
<h2>楔子</h2>
<p>轨道历 147 年，环日第七城邦「曦和」。这里的婚礼有一个传统：誓词的最后一句，必须由气象 AI 从<strong>未来一百年的恒星风暴预报</strong>中选一个吉时来封缄。</p>
<h2>正文节选</h2>
<blockquote>「我把我的轨道偏心率交给你，从此我们的引力井互相重叠，再没有一条光滑的椭圆能把我们分开。」</blockquote>
<blockquote>「如果有一天太阳风暴抹去了我们的记忆备份，我会在恢复出厂设置后，第一万次重新爱上你——因为概率上，能被我在十亿人里选中两次的人，只可能是引力本身的形状。」</blockquote>
${IMG('a020-1', '环日城邦与恒星光帆')}
<h2>AI 见证词</h2>
<blockquote>经测算，二位轨道相交概率 P=1.0，引力捕获 complete。未来百年内，风暴间隙共有 47,203 个吉时可供封缄——但从统计学上说，<strong>你们共同度过的每一个普通时刻，都比吉时更稀有</strong>。</blockquote>
<h2>写在投稿之后</h2>
<p>这篇短文被编辑退稿过一次，理由是「不够硬核」。我不反驳——但科幻的内核从来不是参数表，而是<strong>把人类最古老的情感，放进最陌生的环境里，看它如何继续发光</strong>。</p>
<p>三十年后再读这篇文字的我们，无论身处哪条轨道，希望都能想起此刻键盘的敲击声。</p>`
    },
    {
      id: 'a021',
      title: 'Chrome DevTools 隐藏技巧二十式',
      category: '工具效率',
      tags: ['DevTools', '调试', '效率'],
      author: '星核船长',
      publishDate: '2025-04-09',
      updateDate: '2025-04-13',
      baseLikes: 398,
      baseViews: 6104,
      baseFavs: 104,
      pinned: false,
      summary: 'Command 菜单、覆盖度分析、动画检查器、条件断点……20 个连老手都未必知道的 DevTools 技巧，按实用度排序。',
      content: `
<h2>第一梯队：每天都会用到</h2>
<h3>1. Command 菜单：Ctrl+Shift+P</h3>
<p>DevTools 里的「Ctrl+Shift+P」，任何功能输入名字直达，包括隐藏面板。</p>
<h3>2. $0 引用上一次选中的 DOM</h3>
<p>在 Elements 面板选中节点后，Console 里用 <code>$0</code> 直接引用它：</p>
<pre data-lang="javascript"><code>// 先在 Elements 选中某个按钮，然后：
$0.addEventListener('click', () => console.log('调试点击'));   // 免写 querySelector
$$('.card').map(n => n.dataset.id);   // $$ 即 querySelectorAll</code></pre>
<h3>3. 条件断点 + 日志断点</h3>
<p>右键行号添加条件断点，循环 1000 次只停在 <code>i === 999</code>。日志断点更是<strong>免改代码打印变量</strong>的神器。</p>
<h2>第二梯队：每周救急一次</h2>
<ul>
  <li><strong>Coverage 面板</strong>：找出没被用到的 CSS/JS，按字节瘦身；</li>
  <li><strong>Animations 检查器</strong>：减速、回放、编辑任意 CSS 动画曲线；</li>
  <li><strong>Layers 面板</strong>：可视化合成层，诊断滚动卡顿（层爆炸）问题；</li>
  <li><strong>Local Overrides</strong>：不改服务器代码，本地永久覆盖线上 JS/CSS 调试。</li>
</ul>
${IMG('a021-1', 'Coverage 分析示意')}
<h2>第三梯队：惊掉下巴系列</h2>
<ol>
  <li><strong>console.table</strong>：数组对象秒变表格；</li>
  <li><strong>copy(response)</strong>：任何变量一键复制 JSON；</li>
  <li><strong>monitorEvents($0, 'click')</strong>：监听元素全部事件流；</li>
  <li><strong>debug(fn)</strong>：给函数动态打断点，比源码面板快十倍；</li>
  <li><strong>：hov 强制伪类</strong>：调试 hover 菜单不用再「人肉悬停」；</li>
  <li><strong>Sensors 面板</strong>：模拟地理定位、设备朝向，测试 LBS 功能不求真机；</li>
  <li><strong>grid/flex 徽章</strong>：点击元素旁的 badge，直接可视化容器轴线。</li>
</ol>
<h2>性能分析的正确姿势</h2>
<p>录制 Performance 前先开 <strong>CPU 4x slowdown</strong> 和网络限速，模拟中端真机；看火焰图先找<strong>长任务</strong>（&gt;50ms），再顺藤摸瓜。</p>
<blockquote>工具的深度决定调试的上限——你与 Bug 之间，往往只差一个没翻过的面板。</blockquote>`
    },
    {
      id: 'a022',
      title: '给博客加一个会呼吸的数字雨：SVG 与 Canvas 的性能对决',
      category: '前端开发',
      tags: ['Canvas', 'SVG', '性能优化', '动画特效'],
      author: '星核船长',
      publishDate: '2025-03-15',
      updateDate: '2025-03-21',
      baseLikes: 465,
      baseViews: 7218,
      baseFavs: 128,
      pinned: false,
      summary: '同样是实现《黑客帝国》数字雨，Canvas 与 SVG 的性能差距高达 8 倍。本文用两种方案完整实现，并给出选型决策树。',
      content: `
<h2>赛题设定</h2>
<p>屏幕上同时渲染 800 个下落字符，60fps 目标，低端 Android WebView 也要能跑。</p>
<h2>方案一：SVG（声明式路线）</h2>
<pre data-lang="javascript"><code>// 每个字符一个 &lt;text&gt; 节点，用 rAF 更新 y 属性
function frame(t) {
  drops.forEach(d => {
    d.node.setAttribute('y', d.y);
    d.y = d.y &gt; H ? 0 : d.y + d.speed;
  });
  requestAnimationFrame(frame);
}</code></pre>
<p>实测 M1 MacBook：<strong>~180 个字符时开始掉帧</strong>。原因：每个属性更新都触发样式计算与重排，SVG DOM 是「贵的」。</p>
<h2>方案二：Canvas（命令式路线）</h2>
<pre data-lang="javascript"><code>function frame() {
  // 半透明覆盖制造拖尾，一次绘制 800 个 fillText
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, 0, W, H);
  ctx.font = '16px monospace';
  drops.forEach(d => {
    ctx.fillStyle = \`hsl(140,100%,\${40 + Math.random()*30}%)\`;
    ctx.fillText(d.char, d.x, d.y);
    d.y += d.speed;
  });
  requestAnimationFrame(frame);
}</code></pre>
<p>同机实测：800 字符稳定 60fps，<strong>CPU 占用仅为 SVG 方案的 1/8</strong>。</p>
${IMG('a022-1', '两种方案的帧率对比曲线')}
<h2>选型决策树</h2>
<ol>
  <li>元素数量 &lt; 100 且需要事件交互 → <strong>SVG</strong>（可访问性好、可选中）；</li>
  <li>元素数量 &gt; 100 或每帧全量更新 → <strong>Canvas</strong>；</li>
  <li>需要 3D 或上千粒子 → <strong>WebGL/WebGPU</strong>；</li>
  <li>静态图标与插画 → <strong>永远 SVG</strong>。</li>
</ol>
<h2>两者通吃的优化技巧</h2>
<ul>
  <li>页面不可见时暂停渲染（<code>document.hidden</code>）；</li>
  <li>离屏内容剔除：视口外的字符直接跳过绘制；</li>
  <li>用 <code>will-change</code> / 分层把动画元素提升为合成层；</li>
  <li>把 <code>Math.random()</code> 换成预生成的随机数池，减少 GC 压力。</li>
</ul>
<h2>结论</h2>
<p>SVG 是「文档思维」，Canvas 是「游戏思维」。<strong>先问元素数量，再选技术</strong>，比任何信仰之争都靠谱。</p>`
    }
  ];

  /* ---------------- 组装：注入生成的封面 ---------------- */
  const articles = RAW.map(a => {
    const cover = U.genCover(a.id + a.title, a.title);
    const views = a.baseViews;
    const likes = a.baseLikes;
    const favs = a.baseFavs;
    const readMinutes = Math.max(3, Math.round(a.content.length / 480)); // 依据篇幅估算阅读时长
    return Object.assign({}, a, {
      cover, views, likes, favs, readMinutes,
      publishTS: U.dateTS(a.publishDate),
      updateTS: U.dateTS(a.updateDate),
      summary: a.summary || String(a.content).replace(/<[^>]+>/g, '').slice(0, 100) + '……'
    });
  });

  /* ---------------- 热门评论种子（每个 ID 对应一批展示样例） ---------------- */
  const seedComments = {
    common: [
      { name: '量子漫步者', text: '前排围观！这篇的思路清晰得像 4K 显示器，已收藏慢慢消化。' },
      { name: 'Oscar_Wu', text: '感谢分享，正好在项目里用得上，回去立刻试试。' },
      { name: '夜航星', text: '文中的配图和排版太舒服了，问下站长用的什么工具做的？' },
      { name: '星尘旅人', text: '看完收藏了，这个系列的更新频率能固定吗？蹲一个下篇~' },
      { name: 'Kaguya', text: '细节拉满，尤其是性能优化那部分，学到了。' },
      { name: '老猫', text: '作为同行表示写得很实在，没有废话，已推荐给团队。' }
    ]
  };

  /* ---------------- 对外 API ---------------- */
  window.CBData = {
    /** 全部文章（含本地追加互动数据的实时视图） */
    all() {
      return articles.slice();
    },
    /** 按 id 获取文章 */
    get(id) {
      return articles.find(a => a.id === id) || null;
    },
    /** 实时浏览量 = 基础浏览量 + 本地追加 */
    views(a) { return a.views + (window.CBStore.getViewAdds()[a.id] || 0); },
    /** 实时点赞数 = 基础点赞数 + （本地点赞过则 +1） */
    likes(a) { return a.likes + (window.CBStore.isLiked(a.id) ? 1 : 0); },
    /** 实时收藏数 = 基础收藏数 + （本地收藏过则 +1） */
    favs(a) { return a.favs + (window.CBStore.isFaved(a.id) ? 1 : 0); },
    /** 评论总数 = 种子评论 + 本地评论 */
    comments(a) {
      const seed = seedComments.common ? seedComments.common.length % 4 + (a.baseLikes % 3) : 0;
      return seed + window.CBStore.getComments(a.id).length;
    },
    /** 全站点赞总数（统计用） */
    totalLikes() {
      return articles.reduce((s, a) => s + this.likes(a), 0);
    },
    /** 全站收藏总数（统计用） */
    totalFavs() {
      return articles.reduce((s, a) => s + this.favs(a), 0);
    },
    /** 全部标签及热度统计 [{name, count}] */
    tagStats() {
      const map = {};
      articles.forEach(a => a.tags.forEach(t => { map[t] = (map[t] || 0) + 1; }));
      return Object.entries(map)
        .map(([name, count]) => ({ name, count }))
        .sort((x, y) => y.count - x.count);
    },
    /** 全部分类及数量 */
    categoryStats() {
      const map = {};
      articles.forEach(a => { map[a.category] = (map[a.category] || 0) + 1; });
      return Object.entries(map).map(([name, count]) => ({ name, count }));
    },
    /** 某标签下的文章 */
    byTag(tag) { return articles.filter(a => a.tags.includes(tag)); },
    /** 相关文章推荐：按标签重合度排序，取前 n */
    related(id, n) {
      const cur = this.get(id);
      if (!cur) return [];
      return articles
        .filter(a => a.id !== id)
        .map(a => ({ a, score: a.tags.filter(t => cur.tags.includes(t)).length + (a.category === cur.category ? 0.5 : 0) }))
        .sort((x, y) => y.score - x.score)
        .slice(0, n)
        .map(x => x.a);
    },
    /** 评论种子（供详情页展示） */
    seedCommentOf(article) {
      const pool = seedComments.common;
      const n = 2 + (parseInt(article.baseLikes, 10) % 3); // 每篇展示 2~4 条
      return pool.slice(0, n).map((c, i) => Object.assign({}, c, {
        id: 'seed_' + article.id + '_' + i,
        time: article.publishTS + (i + 1) * 3600 * 1000 * (i + 3),
        seed: true // 标记为演示数据（不可删除）
      }));
    }
  };
})();
