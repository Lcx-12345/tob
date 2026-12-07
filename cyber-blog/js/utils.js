/* ============================================================
 * utils.js —— 通用工具函数库
 * 内容：DOM 简写、时间格式化、HTML 转义/高亮、防抖节流、
 *       简拼首字母匹配、SVG 封面生成器、代码语法高亮、
 *       数字滚动动画、剪贴板复制、图片懒加载、平滑滚动等
 * ============================================================ */
(function () {
  'use strict';

  /* ---------------- DOM 简写 ---------------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  /** 创建元素：el('div', {class:'x', html:'y', onclick:fn}) */
  function el(tag, props) {
    const node = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(k => {
        const v = props[k];
        if (k === 'html') node.innerHTML = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'dataset') Object.assign(node.dataset, v);
        else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v);
      });
    }
    return node;
  }

  /* ---------------- 时间格式化 ---------------- */
  /** 补零 */
  const pad = n => String(n).padStart(2, '0');
  /** 格式化为 YYYY-MM-DD HH:mm:ss */
  function fmtTime(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }
  /** 格式化为 YYYY-MM-DD */
  function fmtDate(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  /** 相对时间：刚刚 / N 分钟前 / N 小时前 / N 天前 / 具体日期 */
  function fmtRelative(ts) {
    const diff = Date.now() - new Date(ts).getTime();
    const m = 60 * 1000, h = 60 * m, d = 24 * h;
    if (diff < m) return '刚刚';
    if (diff < h) return Math.floor(diff / m) + ' 分钟前';
    if (diff < d) return Math.floor(diff / h) + ' 小时前';
    if (diff < 30 * d) return Math.floor(diff / d) + ' 天前';
    return fmtDate(ts);
  }
  /** 把 'YYYY-MM-DD' 日期字符串转为时间戳 */
  const dateTS = str => new Date(str + 'T12:00:00').getTime();
  /** 数字转中文月份 */
  const cnMonth = n => ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'][n - 1];
  /** 数字缩写：12000 -> 1.2w，用于展示浏览量等 */
  function fmtNum(n) {
    n = Number(n) || 0;
    if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + 'w';
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(n);
  }

  /* ---------------- 字符串处理 ---------------- */
  /** HTML 转义，防注入 */
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  /** 转义后做关键词高亮（标红） */
  function highlight(text, kw) {
    const safe = esc(text);
    if (!kw) return safe;
    try {
      const re = new RegExp('(' + kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
      return safe.replace(re, '<mark>$1</mark>');
    } catch (e) { return safe; }
  }
  /** 防抖 */
  function debounce(fn, wait) {
    let t = null;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }
  /** 节流 */
  function throttle(fn, wait) {
    let last = 0;
    return function (...args) {
      const now = Date.now();
      if (now - last >= wait) { last = now; fn.apply(this, args); }
    };
  }
  /** 随机 ID */
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /* ---------------- 简拼首字母匹配 ----------------
   * 内置常用汉字拼音首字母映射表（覆盖全站数据用字），
   * 未收录字符返回原字符参与匹配，保证英文可正常检索 */
  const PY_MAP = {
    '阿': 'a', '爱': 'a', '安': 'a', '案': 'a', '奥': 'a',
    '版': 'b', '板': 'b', '包': 'b', '保': 'b', '爆': 'b', '本': 'b', '比': 'b', '编': 'b', '变': 'b', '标': 'b',
    '表': 'b', '别': 'b', '并': 'b', '伯': 'b', '不': 'b', '布': 'b', '博': 'b', '备': 'b', '笔': 'b', '边': 'b',
    '才': 'c', '采': 'c', '参': 'c', '操': 'c', '侧': 'c', '层': 'c', '查': 'c', '产': 'c', '常': 'c', '场': 'c',
    '超': 'c', '车': 'c', '沉': 'c', '成': 'c', '城': 'c', '程': 'c', '持': 'c', '尺': 'c', '冲': 'c', '抽': 'c',
    '出': 'c', '初': 'c', '传': 'c', '船': 'c', '窗': 'c', '创': 'c', '纯': 'c', '词': 'c', '此': 'c', '从': 'c',
    '存': 'c', '错': 'c', '藏': 'c', '测': 'c', '策': 'c', '材': 'c', '彩': 'c', '裁': 'c',
    '打': 'd', '大': 'd', '代': 'd', '带': 'd', '待': 'd', '单': 'd', '但': 'd', '弹': 'd', '当': 'd', '刀': 'd',
    '导': 'd', '到': 'd', '道': 'd', '得': 'd', '灯': 'd', '等': 'd', '低': 'd', '地': 'd', '第': 'd', '点': 'd',
    '电': 'd', '调': 'd', '叠': 'd', '顶': 'd', '定': 'd', '动': 'd', '冻': 'd', '都': 'd', '读': 'd', '独': 'd',
    '度': 'd', '端': 'd', '短': 'd', '队': 'd', '对': 'd', '多': 'd', '断': 'd', '堆': 'd', '盾': 'd', '档': 'd',
    '发': 'f', '法': 'f', '反': 'f', '泛': 'f', '方': 'f', '防': 'f', '访': 'f', '仿': 'f', '飞': 'f', '非': 'f',
    '分': 'f', '风': 'f', '封': 'f', '疯': 'f', '服': 'f', '浮': 'f', '副': 'f', '复': 'f', '附': 'f', '赋': 'f',
    '改': 'g', '盖': 'g', '概': 'g', '干': 'g', '感': 'g', '刚': 'g', '钢': 'g', '高': 'g', '格': 'g', '个': 'g',
    '各': 'g', '给': 'g', '跟': 'g', '工': 'g', '攻': 'g', '共': 'g', '狗': 'g', '构': 'g', '购': 'g', '古': 'g',
    '故': 'g', '顾': 'g', '关': 'g', '观': 'g', '管': 'g', '光': 'g', '归': 'g', '规': 'g', '轨': 'g', '柜': 'g',
    '国': 'g', '过': 'g', '感': 'g', '构': 'g', '干': 'g', '功': 'g', '够': 'g', '挂': 'g',
    '海': 'h', '含': 'h', '函': 'h', '行': 'h', '航': 'h', '好': 'h', '号': 'h', '合': 'h', '和': 'h', '河': 'h',
    '核': 'h', '盒': 'h', '横': 'h', '红': 'h', '后': 'h', '厚': 'h', '乎': 'h', '湖': 'h', '互': 'h', '花': 'h',
    '华': 'h', '化': 'h', '画': 'h', '话': 'h', '怀': 'h', '坏': 'h', '欢': 'h', '环': 'h', '缓': 'h', '换': 'h',
    '黄': 'h', '回': 'h', '会': 'h', '汇': 'h', '婚': 'h', '混': 'h', '活': 'h', '火': 'h', '货': 'h', '护': 'h',
    '机': 'j', '积': 'j', '基': 'j', '极': 'j', '即': 'j', '集': 'j', '几': 'j', '计': 'j', '记': 'j', '纪': 'j',
    '技': 'j', '际': 'j', '济': 'j', '继': 'j', '寄': 'j', '加': 'j', '夹': 'j', '家': 'j', '佳': 'j', '价': 'j',
    '架': 'j', '假': 'j', '价': 'j', '间': 'j', '简': 'j', '见': 'j', '件': 'j', '建': 'j', '剑': 'j', '健': 'j',
    '渐': 'j', '践': 'j', '鉴': 'j', '将': 'j', '浆': 'j', '讲': 'j', '降': 'j', '交': 'j', '郊': 'j', '角': 'j',
    '脚': 'j', '叫': 'j', '接': 'j', '揭': 'j', '节': 'j', '结': 'j', '截': 'j', '解': 'j', '介': 'j', '界': 'j',
    '金': 'j', '进': 'j', '近': 'j', '精': 'j', '经': 'j', '惊': 'j', '晶': 'j', '景': 'j', '静': 'j', '境': 'j',
    '镜': 'j', '纠': 'j', '究': 'j', '久': 'j', '酒': 'j', '旧': 'j', '救': 'j', '就': 'j', '居': 'j', '局': 'j',
    '举': 'j', '句': 'j', '巨': 'j', '拒': 'j', '具': 'j', '俱': 'j', '剧': 'j', '卷': 'j', '决': 'j', '绝': 'j',
    '觉': 'j', '军': 'j', '均': 'j', '机': 'j', '纪': 'j', '键': 'j', '构': 'j', '辑': 'j', '交': 'j', '境': 'j',
    '开': 'k', '凯': 'k', '刊': 'k', '看': 'k', '康': 'k', '抗': 'k', '科': 'k', '可': 'k', '刻': 'k', '客': 'k',
    '课': 'k', '空': 'k', '孔': 'k', '控': 'k', '口': 'k', '酷': 'k', '跨': 'k', '块': 'k', '快': 'k', '宽': 'k',
    '框': 'k', '况': 'k', '困': 'k', '扩': 'k', '括': 'k',
    '来': 'l', '赖': 'l', '蓝': 'l', '篮': 'l', '览': 'l', '浪': 'l', '劳': 'l', '老': 'l', '乐': 'l', '类': 'l',
    '离': 'l', '里': 'l', '理': 'l', '力': 'l', '历': 'l', '立': 'l', '利': 'l', '例': 'l', '栗': 'l', '连': 'l',
    '联': 'l', '链': 'l', '良': 'l', '量': 'l', '疗': 'l', '列': 'l', '烈': 'l', '猎': 'l', '零': 'l', '灵': 'l',
    '玲': 'l', '领': 'l', '令': 'l', '流': 'l', '留': 'l', '六': 'l', '龙': 'l', '楼': 'l', '路': 'l', '绿': 'l',
    '录': 'l', '虑': 'l', '论': 'l', '罗': 'l', '络': 'l', '落': 'l', '律': 'l', '率': 'l', '蓝': 'l', '览': 'l',
    '码': 'm', '马': 'm', '埋': 'm', '买': 'm', '卖': 'm', '迈': 'm', '麦': 'm', '脉': 'm', '满': 'm', '慢': 'm',
    '忙': 'm', '猫': 'm', '毛': 'm', '矛': 'm', '茂': 'm', '么': 'm', '没': 'm', '门': 'm', '们': 'm', '秘': 'm',
    '密': 'm', '棉': 'm', '免': 'm', '面': 'm', '民': 'm', '敏': 'm', '名': 'm', '明': 'm', '命': 'm', '模': 'm',
    '膜': 'm', '魔': 'm', '默': 'm', '谋': 'm', '木': 'm', '目': 'm', '幕': 'm', '模': 'm', '梦': 'm',
    '拿': 'n', '内': 'n', '能': 'n', '你': 'n', '年': 'n', '念': 'n', '鸟': 'n', '宁': 'n', '牛': 'n', '扭': 'n',
    '农': 'n', '弄': 'n', '奴': 'n', '努': 'n', '女': 'n', '暖': 'n', '诺': 'n',
    '偶': 'o', '欧': 'o',
    '爬': 'p', '拍': 'p', '排': 'p', '派': 'p', '攀': 'p', '盘': 'p', '判': 'p', '庞': 'p', '跑': 'p', '泡': 'p',
    '培': 'p', '配': 'p', '朋': 'p', '批': 'p', '皮': 'p', '匹': 'p', '篇': 'p', '偏': 'p', '片': 'p', '骗': 'p',
    '票': 'p', '拼': 'p', '频': 'p', '品': 'p', '平': 'p', '评': 'p', '屏': 'p', '破': 'p', '铺': 'p', '普': 'p',
    '期': 'q', '奇': 'q', '歧': 'q', '旗': 'q', '企': 'q', '启': 'q', '起': 'q', '气': 'q', '弃': 'q', '器': 'q',
    '嵌': 'q', '强': 'q', '抢': 'q', '巧': 'q', '切': 'q', '且': 'q', '亲': 'q', '琴': 'q', '勤': 'q', '青': 'q',
    '轻': 'q', '倾': 'q', '清': 'q', '情': 'q', '晴': 'q', '请': 'q', '庆': 'q', '琼': 'q', '秋': 'q', '求': 'q',
    '球': 'q', '区': 'q', '曲': 'q', '驱': 'q', '屈': 'q', '趋': 'q', '取': 'q', '去': 'q', '趣': 'q', '圈': 'q',
    '全': 'q', '权': 'q', '泉': 'q', '缺': 'q', '确': 'q', '群': 'q', '前': 'q', '潜': 'q', '桥': 'q', '勤': 'q',
    '然': 'r', '燃': 'r', '染': 'r', '让': 'r', '扰': 'r', '热': 'r', '人': 'r', '仁': 'r', '忍': 'r', '认': 'r',
    '任': 'r', '日': 'r', '容': 'r', '融': 'r', '柔': 'r', '如': 'r', '儒': 'r', '入': 'r', '软': 'r', '锐': 'r',
    '瑞': 'r', '润': 'r', '若': 'r', '弱': 'r',
    '赛': 's', '三': 's', '散': 's', '色': 's', '僧': 's', '沙': 's', '筛': 's', '山': 's', '删': 's', '闪': 's',
    '善': 's', '扇': 's', '商': 's', '伤': 's', '赏': 's', '上': 's', '尚': 's', '烧': 's', '少': 's', '绍': 's',
    '设': 's', '社': 's', '射': 's', '涉': 's', '深': 's', '神': 's', '沈': 's', '审': 's', '肾': 's', '甚': 's',
    '生': 's', '声': 's', '升': 's', '绳': 's', '省': 's', '圣': 's', '盛': 's', '剩': 's', '尸': 's', '失': 's',
    '师': 's', '诗': 's', '施': 's', '十': 's', '什': 's', '石': 's', '时': 's', '识': 's', '实': 's', '拾': 's',
    '食': 's', '史': 's', '使': 's', '始': 's', '驶': 's', '士': 's', '氏': 's', '世': 's', '市': 's', '示': 's',
    '式': 's', '事': 's', '侍': 's', '势': 's', '视': 's', '试': 's', '室': 's', '是': 's', '适': 's', '恃': 's',
    '收': 's', '手': 's', '守': 's', '首': 's', '寿': 's', '受': 's', '售': 's', '兽': 's', '瘦': 's', '书': 's',
    '舒': 's', '疏': 's', '输': 's', '属': 's', '鼠': 's', '术': 's', '述': 's', '树': 's', '束': 's', '数': 's',
    '刷': 's', '耍': 's', '衰': 's', '摔': 's', '甩': 's', '率': 's', '双': 's', '水': 's', '顺': 's', '说': 's',
    '硕': 's', '丝': 's', '司': 's', '私': 's', '思': 's', '斯': 's', '死': 's', '四': 's', '寺': 's', '似': 's',
    '松': 's', '宋': 's', '送': 's', '颂': 's', '搜': 's', '苏': 's', '速': 's', '宿': 's', '塑': 's', '算': 's',
    '虽': 's', '随': 's', '岁': 's', '碎': 's', '孙': 's', '损': 's', '笋': 's', '缩': 's', '所': 's', '锁': 's',
    '索': 's', '数': 's', '属': 's', '术': 's', '树': 's', '设': 's', '实': 's', '始': 's', '手': 's', '受': 's',
    '态': 't', '泰': 't', '贪': 't', '谈': 't', '坛': 't', '潭': 't', '汤': 't', '唐': 't', '堂': 't', '糖': 't',
    '躺': 't', '趟': 't', '掏': 't', '涛': 't', '淘': 't', '讨': 't', '套': 't', '特': 't', '疼': 't', '腾': 't',
    '题': 't', '体': 't', '替': 't', '天': 't', '添': 't', '田': 't', '甜': 't', '填': 't', '条': 't', '跳': 't',
    '铁': 't', '贴': 't', '厅': 't', '听': 't', '亭': 't', '庭': 't', '停': 't', '通': 't', '同': 't', '桐': 't',
    '铜': 't', '统': 't', '头': 't', '投': 't', '透': 't', '突': 't', '图': 't', '途': 't', '徒': 't', '土': 't',
    '吐': 't', '兔': 't', '团': 't', '推': 't', '腿': 't', '退': 't', '吞': 't', '托': 't', '拖': 't', '脱': 't',
    '驼': 't', '拓': 't', '态': 't', '弹': 't', '调': 't', '跳': 't', '贴': 't', '通': 't',
    '挖': 'w', '娃': 'w', '瓦': 'w', '外': 'w', '弯': 'w', '湾': 'w', '丸': 'w', '完': 'w', '玩': 'w', '顽': 'w',
    '晚': 'w', '碗': 'w', '万': 'w', '汪': 'w', '王': 'w', '网': 'w', '往': 'w', '忘': 'w', '旺': 'w', '望': 'w',
    '危': 'w', '威': 'w', '微': 'w', '为': 'w', '围': 'w', '违': 'w', '维': 'w', '伟': 'w', '伪': 'w', '尾': 'w',
    '纬': 'w', '委': 'w', '卫': 'w', '未': 'w', '位': 'w', '味': 'w', '畏': 'w', '胃': 'w', '谓': 'w', '温': 'w',
    '文': 'w', '闻': 'w', '稳': 'w', '问': 'w', '翁': 'w', '涡': 'w', '窝': 'w', '我': 'w', '卧': 'w', '握': 'w',
    '乌': 'w', '无': 'w', '吴': 'w', '五': 'w', '午': 'w', '伍': 'w', '武': 'w', '舞': 'w', '务': 'w', '物': 'w',
    '误': 'w', '悟': 'w',
    '西': 'x', '吸': 'x', '希': 'x', '析': 'x', '息': 'x', '悉': 'x', '惜': 'x', '稀': 'x', '溪': 'x', '锡': 'x',
    '习': 'x', '席': 'x', '袭': 'x', '戏': 'x', '系': 'x', '细': 'x', '隙': 'x', '虾': 'x', '峡': 'x', '狭': 'x',
    '下': 'x', '夏': 'x', '先': 'x', '纤': 'x', '掀': 'x', '鲜': 'x', '闲': 'x', '贤': 'x', '弦': 'x', '咸': 'x',
    '显': 'x', '险': 'x', '现': 'x', '献': 'x', '县': 'x', '线': 'x', '限': 'x', '宪': 'x', '陷': 'x', '馅': 'x',
    '相': 'x', '香': 'x', '箱': 'x', '襄': 'x', '详': 'x', '想': 'x', '响': 'x', '享': 'x', '向': 'x', '巷': 'x',
    '项': 'x', '象': 'x', '像': 'x', '橡': 'x', '削': 'x', '消': 'x', '宵': 'x', '斜': 'x', '协': 'x', '邪': 'x',
    '写': 'x', '泄': 'x', '卸': 'x', '屑': 'x', '芯': 'x', '新': 'x', '心': 'x', '信': 'x', '兴': 'x', '星': 'x',
    '刑': 'x', '行': 'x', '形': 'x', '型': 'x', '醒': 'x', '幸': 'x', '性': 'x', '姓': 'x', '凶': 'x', '兄': 'x',
    '胸': 'x', '雄': 'x', '熊': 'x', '休': 'x', '修': 'x', '朽': 'x', '秀': 'x', '绣': 'x', '袖': 'x', '虚': 'x',
    '需': 'x', '徐': 'x', '许': 'x', '序': 'x', '叙': 'x', '绪': 'x', '续': 'x', '絮': 'x', '宣': 'x', '玄': 'x',
    '悬': 'x', '旋': 'x', '选': 'x', '学': 'x', '雪': 'x', '血': 'x', '寻': 'x', '巡': 'x', '询': 'x', '循': 'x',
    '训': 'x', '讯': 'x', '迅': 'x', '压': 'y', '呀': 'y', '押': 'y', '鸦': 'y', '鸭': 'y', '牙': 'y', '雅': 'y',
    '亚': 'y', '烟': 'y', '淹': 'y', '延': 'y', '严': 'y', '言': 'y', '岩': 'y', '沿': 'y', '研': 'y', '盐': 'y',
    '颜': 'y', '衍': 'y', '掩': 'y', '眼': 'y', '演': 'y', '厌': 'y', '宴': 'y', '艳': 'y', '验': 'y', '焰': 'y',
    '雁': 'y', '燕': 'y', '央': 'y', '殃': 'y', '羊': 'y', '阳': 'y', '杨': 'y', '洋': 'y', '仰': 'y', '养': 'y',
    '样': 'y', '妖': 'y', '腰': 'y', '邀': 'y', '窑': 'y', '摇': 'y', '遥': 'y', '咬': 'y', '药': 'y', '要': 'y',
    '耀': 'y', '爷': 'y', '也': 'y', '冶': 'y', '野': 'y', '业': 'y', '叶': 'y', '页': 'y', '夜': 'y', '液': 'y',
    '一': 'y', '衣': 'y', '医': 'y', '依': 'y', '仪': 'y', '宜': 'y', '姨': 'y', '移': 'y', '遗': 'y', '疑': 'y',
    '乙': 'y', '已': 'y', '以': 'y', '蚁': 'y', '义': 'y', '亿': 'y', '忆': 'y', '艺': 'y', '议': 'y', '亦': 'y',
    '异': 'y', '役': 'y', '译': 'y', '易': 'y', '疫': 'y', '益': 'y', '谊': 'y', '意': 'y', '毅': 'y', '翼': 'y',
    '因': 'y', '阴': 'y', '音': 'y', '银': 'y', '引': 'y', '饮': 'y', '隐': 'y', '印': 'y', '应': 'y', '英': 'y',
    '樱': 'y', '鹰': 'y', '迎': 'y', '盈': 'y', '营': 'y', '蝇': 'y', '赢': 'y', '影': 'y', '映': 'y', '硬': 'y',
    '拥': 'y', '庸': 'y', '永': 'y', '泳': 'y', '勇': 'y', '涌': 'y', '用': 'y', '优': 'y', '忧': 'y', '悠': 'y',
    '尤': 'y', '由': 'y', '邮': 'y', '油': 'y', '游': 'y', '友': 'y', '有': 'y', '又': 'y', '右': 'y', '幼': 'y',
    '于': 'y', '余': 'y', '鱼': 'y', '娱': 'y', '渔': 'y', '愉': 'y', '逾': 'y', '榆': 'y', '愚': 'y', '与': 'y',
    '宇': 'y', '羽': 'y', '雨': 'y', '语': 'y', '玉': 'y', '育': 'y', '狱': 'y', '浴': 'y', '预': 'y', '域': 'y',
    '欲': 'y', '遇': 'y', '御': 'y', '裕': 'y', '寓': 'y', '元': 'y', '员': 'y', '园': 'y', '原': 'y', '圆': 'y',
    '援': 'y', '缘': 'y', '源': 'y', '远': 'y', '苑': 'y', '院': 'y', '愿': 'y', '约': 'y', '月': 'y', '乐': 'y',
    '悦': 'y', '阅': 'y', '跃': 'y', '越': 'y', '云': 'y', '匀': 'y', '允': 'y', '孕': 'y', '运': 'y', '晕': 'y',
    '韵': 'y',
    '杂': 'z', '灾': 'z', '栽': 'z', '载': 'z', '再': 'z', '在': 'z', '咱': 'z', '暂': 'z', '赞': 'z', '赃': 'z',
    '脏': 'z', '葬': 'z', '遭': 'z', '糟': 'z', '早': 'z', '澡': 'z', '灶': 'z', '造': 'z', '燥': 'z', '躁': 'z',
    '则': 'z', '择': 'z', '泽': 'z', '责': 'z', '贼': 'z', '怎': 'z', '增': 'z', '扎': 'z', '喳': 'z', '渣': 'z',
    '札': 'z', '闸': 'z', '眨': 'z', '诈': 'z', '榨': 'z', '斋': 'z', '摘': 'z', '宅': 'z', '窄': 'z', '债': 'z',
    '寨': 'z', '沾': 'z', '瞻': 'z', '斩': 'z', '展': 'z', '盏': 'z', '崭': 'z', '占': 'z', '战': 'z', '站': 'z',
    '张': 'z', '章': 'z', '涨': 'z', '掌': 'z', '丈': 'z', '仗': 'z', '帐': 'z', '账': 'z', '障': 'z', '招': 'z',
    '着': 'z', '找': 'z', '召': 'z', '赵': 'z', '照': 'z', '罩': 'z', '兆': 'z', '肇': 'z', '遮': 'z', '折': 'z',
    '哲': 'z', '者': 'z', '锗': 'z', '这': 'z', '浙': 'z', '珍': 'z', '真': 'z', '诊': 'z', '枕': 'z', '阵': 'z',
    '振': 'z', '镇': 'z', '震': 'z', '争': 'z', '征': 'z', '挣': 'z', '睁': 'z', '蒸': 'z', '整': 'z', '正': 'z',
    '证': 'z', '郑': 'z', '政': 'z', '之': 'z', '支': 'z', '汁': 'z', '芝': 'z', '枝': 'z', '知': 'z', '织': 'z',
    '脂': 'z', '蜘': 'z', '执': 'z', '直': 'z', '侄': 'z', '值': 'z', '职': 'z', '植': 'z', '止': 'z', '只': 'z',
    '旨': 'z', '址': 'z', '纸': 'z', '指': 'z', '趾': 'z', '志': 'z', '制': 'z', '治': 'z', '质': 'z', '秩': 'z',
    '智': 'z', '置': 'z', '中': 'z', '终': 'z', '钟': 'z', '种': 'z', '众': 'z', '重': 'z', '州': 'z', '舟': 'z',
    '周': 'z', '洲': 'z', '粥': 'z', '轴': 'z', '肘': 'z', '皱': 'z', '骤': 'z', '朱': 'z', '珠': 'z', '株': 'z',
    '诸': 'z', '猪': 'z', '竹': 'z', '烛': 'z', '逐': 'z', '主': 'z', '煮': 'z', '住': 'z', '助': 'z', '注': 'z',
    '贮': 'z', '驻': 'z', '柱': 'z', '祝': 'z', '著': 'z', '蛙': 'z', '抓': 'z', '爪': 'z', '专': 'z', '砖': 'z',
    '转': 'z', '赚': 'z', '庄': 'z', '装': 'z', '壮': 'z', '状': 'z', '撞': 'z', '追': 'z', '准': 'z', '捉': 'z',
    '桌': 'z', '浊': 'z', '啄': 'z', '着': 'z', '姿': 'z', '资': 'z', '滋': 'z', '子': 'z', '紫': 'z', '字': 'z',
    '自': 'z', '宗': 'z', '综': 'z', '总': 'z', '纵': 'z', '走': 'z', '奏': 'z', '租': 'z', '足': 'z', '族': 'z',
    '阻': 'z', '组': 'z', '祖': 'z', '钻': 'z', '嘴': 'z', '醉': 'z', '最': 'z', '罪': 'z', '尊': 'z', '遵': 'z',
    '昨': 'z', '左': 'z', '作': 'z', '坐': 'z', '座': 'z', '做': 'z', '站': 'z', '张': 'z', '珠': 'z', '著': 'z',
    '自': 'z', '走': 'z', '钻': 'z', '最': 'z', '作': 'z'
  };

  /** 取字符串的简拼首字母串，如「星际穿越」-> xjcy */
  function pinyinInitials(str) {
    let out = '';
    for (const ch of String(str)) {
      if (PY_MAP[ch]) out += PY_MAP[ch];
      else if (/[a-zA-Z0-9]/.test(ch)) out += ch.toLowerCase();
      // 其他字符（标点/空格）跳过
    }
    return out;
  }

  /* ---------------- SVG 封面生成器 ----------------
   * 为每篇文章生成独特的赛博风矢量封面（data URI），
   * 无外部图片依赖，离线可用，且根据 seed 呈现不同图案 */
  const COVER_STYLES = ['circuit', 'hexgrid', 'waves', 'rings', 'cityscape', 'orbit'];
  function genCover(seedStr, title) {
    // 由字符串 seed 计算稳定伪随机数
    let seed = 0;
    for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const style = COVER_STYLES[Math.floor(rand() * COVER_STYLES.length)];
    const hue = 180 + Math.floor(rand() * 130);      // 冰蓝→紫的色相带
    const hue2 = (hue + 60 + Math.floor(rand() * 60)) % 360;
    const c1 = `hsl(${hue},100%,60%)`, c2 = `hsl(${hue2},95%,58%)`;
    const W = 640, H = 320;
    let shapes = '';

    if (style === 'circuit') {
      // 电路板纹路
      for (let i = 0; i < 9; i++) {
        const x = rand() * W, y = rand() * H, len = 60 + rand() * 160;
        const vert = rand() > 0.5;
        shapes += `<rect x="${x}" y="${y}" width="${vert ? 3 : len}" height="${vert ? len : 3}" fill="${rand() > .5 ? c1 : c2}" opacity="0.55"/>`;
        shapes += `<circle cx="${x + (vert ? 1.5 : len)}" cy="${y + (vert ? len : 1.5)}" r="5" fill="${c1}" opacity="0.8"/>`;
      }
    } else if (style === 'hexgrid') {
      // 六边形蜂窝
      for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
        if (rand() > 0.42) continue;
        const x = 40 + c * 68 + (r % 2 ? 34 : 0), y = 40 + r * 62;
        shapes += `<polygon points="${hexPoints(x, y, 26)}" fill="none" stroke="${rand() > .5 ? c1 : c2}" stroke-width="1.6" opacity="${0.3 + rand() * 0.5}"/>`;
      }
    } else if (style === 'waves') {
      // 声波线条
      for (let i = 0; i < 7; i++) {
        const y = 30 + i * 44, amp = 12 + rand() * 26, ph = rand() * 6;
        let d = `M0 ${y}`;
        for (let x = 0; x <= W; x += 16) d += ` L${x} ${y + Math.sin(x / 52 + ph) * amp}`;
        shapes += `<path d="${d}" fill="none" stroke="${i % 2 ? c1 : c2}" stroke-width="1.8" opacity="${0.25 + rand() * 0.45}"/>`;
      }
    } else if (style === 'rings') {
      // 同心轨道环
      const cx = 160 + rand() * 320, cy = 120 + rand() * 80;
      for (let i = 0; i < 6; i++) {
        const r = 22 + i * 34;
        shapes += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${i % 2 ? c1 : c2}" stroke-width="1.5" opacity="${0.55 - i * 0.06}"/>`;
      }
      shapes += `<circle cx="${cx + 34 * 3}" cy="${cy}" r="7" fill="${c2}"/>`;
      shapes += `<circle cx="${cx}" cy="${cy}" r="14" fill="${c1}" opacity="0.9"/>`;
    } else if (style === 'cityscape') {
      // 赛博城市剪影
      let x = 0;
      while (x < W) {
        const w = 26 + rand() * 46, h = 60 + rand() * 180;
        shapes += `<rect x="${x}" y="${H - h}" width="${w}" height="${h}" fill="hsl(${hue2},60%,${10 + rand() * 8}%)" stroke="${c1}" stroke-width="1" opacity="0.85"/>`;
        for (let wy = H - h + 12; wy < H - 14; wy += 22) {
          if (rand() > 0.55) shapes += `<rect x="${x + 7}" y="${wy}" width="6" height="9" fill="${rand() > .5 ? c1 : c2}" opacity="0.9"/>`;
        }
        x += w + 6;
      }
    } else {
      // 星球 + 光环
      const px = 200 + rand() * 240, py = 110 + rand() * 90;
      shapes += `<circle cx="${px}" cy="${py}" r="58" fill="url(#g2)"/>`;
      shapes += `<ellipse cx="${px}" cy="${py}" rx="108" ry="26" fill="none" stroke="${c1}" stroke-width="2.5" opacity="0.75" transform="rotate(-16 ${px} ${py})"/>`;
      for (let i = 0; i < 16; i++) shapes += `<circle cx="${rand() * W}" cy="${rand() * H}" r="${1 + rand() * 2.4}" fill="#fff" opacity="${0.4 + rand() * 0.6}"/>`;
    }
    // 星尘点缀
    for (let i = 0; i < 14; i++) shapes += `<circle cx="${rand() * W}" cy="${rand() * H}" r="${0.8 + rand() * 1.8}" fill="#fff" opacity="${0.25 + rand() * 0.5}"/>`;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
      `<defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0" stop-color="hsl(${hue},70%,10%)"/><stop offset="1" stop-color="hsl(${hue2},70%,14%)"/></linearGradient>` +
      `<radialGradient id="g2"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="hsl(${hue2},80%,30%)"/></radialGradient></defs>` +
      `<rect width="${W}" height="${H}" fill="url(#g1)"/>${shapes}` +
      `<rect width="${W}" height="${H}" fill="none" stroke="hsl(${hue},90%,60%)" stroke-opacity="0.35"/>` +
      `</svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  /** 计算六边形顶点坐标 */
  function hexPoints(cx, cy, r) {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 3 * i - Math.PI / 6;
      pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
    }
    return pts.join(' ');
  }

  /* ---------------- 代码语法高亮（轻量实现） ----------------
   * 支持 js/ts/css/html/json 常见 token：关键字/字符串/数字/注释/函数调用 */
  function hlCode(code) {
    let s = esc(code);
    // 逐段处理：先把字符串与注释抽出占位，避免内部被二次替换
    const store = [];
    const stash = html => { store.push(html); return `\u0000${store.length - 1}\u0000`; };
    s = s.replace(/(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|&lt;!--[\s\S]*?--&gt;)/g, m => stash(`<span class="tk-cm">${m}</span>`));
    s = s.replace(/("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)/g, m => stash(`<span class="tk-str">${m}</span>`));
    s = s.replace(/\b(const|let|var|function|return|if|else|for|while|new|class|extends|import|export|from|async|await|try|catch|finally|throw|switch|case|break|continue|typeof|instanceof|this|null|undefined|true|false|def|print|lambda|pass|elif|in|is|not|and|or|self|public|private|static|void|int|string|boolean)\b/g, '<span class="tk-kw">$1</span>');
    s = s.replace(/\b(\d+\.?\d*)\b/g, '<span class="tk-num">$1</span>');
    s = s.replace(/([A-Za-z_$][\w$]*)(\s*\()/g, '<span class="tk-fn">$1</span>$2');
    // 还原占位内容
    s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => store[+i]);
    return s;
  }

  /* ---------------- 剪贴板复制 ---------------- */
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      throw new Error('fallback');
    } catch (e) {
      // 兼容 file:// 等非安全上下文：降级 execCommand
      try {
        const ta = el('textarea', { style: 'position:fixed;opacity:0;top:-999px' });
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch (e2) { return false; }
    }
  }

  /* ---------------- 数字滚动动画 ---------------- */
  /** 从元素当前值滚动到 target，duration 毫秒 */
  function countUp(node, target, duration = 900) {
    const start = parseInt(node.dataset.val || '0', 10);
    const t0 = performance.now();
    function frame(t) {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
      node.textContent = Math.round(start + (target - start) * eased).toLocaleString();
      if (p < 1) requestAnimationFrame(frame);
      else node.dataset.val = target;
    }
    requestAnimationFrame(frame);
  }

  /* ---------------- 图片懒加载 ---------------- */
  let lazyObserver = null;
  function initLazy(root) {
    if (!('IntersectionObserver' in window)) {
      $$('img[data-src]', root).forEach(img => { img.src = img.dataset.src; img.classList.add('loaded'); });
      return;
    }
    if (!lazyObserver) {
      lazyObserver = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (en.isIntersecting) {
            const img = en.target;
            img.src = img.dataset.src;
            img.addEventListener('load', () => img.classList.add('loaded'), { once: true });
            lazyObserver.unobserve(img);
          }
        });
      }, { rootMargin: '200px' });
    }
    $$('img[data-src]:not(.loaded)', root).forEach(img => lazyObserver.observe(img));
  }

  /* ---------------- 滚动渐入 ---------------- */
  let revealObserver = null;
  function bindReveal(root) {
    if (!('IntersectionObserver' in window)) {
      $$('.cb-reveal', root).forEach(n => n.classList.add('visible'));
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (en.isIntersecting) {
            en.target.classList.add('visible');
            revealObserver.unobserve(en.target);
          }
        });
      }, { threshold: 0.08 });
    }
    $$('.cb-reveal:not(.visible)', root).forEach(n => revealObserver.observe(n));
  }

  /* ---------------- 平滑滚动到指定位置 ---------------- */
  function scrollTo(y, behavior) {
    window.scrollTo({ top: y, behavior: behavior || 'smooth' });
  }

  /* ---------------- 根据 ID 安全获取文章 ---------------- */
  function getArticle(id) {
    return (window.CBData && window.CBData.get(id)) || null;
  }

  /* 导出 */
  window.CBUtil = {
    $, $$, el, pad, fmtTime, fmtDate, fmtRelative, dateTS, cnMonth, fmtNum,
    esc, highlight, debounce, throttle, uid,
    pinyinInitials, genCover, hlCode, copyText, countUp,
    initLazy, bindReveal, scrollTo, getArticle
  };
})();
