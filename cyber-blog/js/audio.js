/* ============================================================
 * audio.js —— 音效交互系统（Web Audio API 实时合成）
 * 特点：零音频文件，纯振荡器+包络合成，离线可用、体积为 0
 * 能力：点击音 / 点赞音 / 提交音 / 错误音 / 成功音，
 *       总开关与音量调节（与全局设置联动持久化）
 * ============================================================ */
(function () {
  'use strict';

  let ctx = null;          // AudioContext 单例（用户首次手势时创建，规避自动播放限制）
  let master = null;       // 主增益节点（统一控制音量）

  /** 惰性初始化音频上下文 */
  function ensureCtx() {
    if (!window.CBStore.getSettings().soundOn) return null;
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain();
        master.connect(ctx.destination);
        applyVolume();
      } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /** 音量同步自设置 */
  function applyVolume() {
    if (master) master.gain.value = window.CBStore.getSettings().volume;
  }

  /**
   * 基础发声函数：单个振荡器 + 包络
   * @param {Object} o {freq, endFreq, type, dur, vol, delay}
   */
  function tone(o) {
    const c = ensureCtx();
    if (!c) return;
    const {
      freq = 660, endFreq = null, type = 'sine',
      dur = 0.12, vol = 0.5, delay = 0
    } = o || {};
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
    // 包络：瞬时起音 → 指数衰减，声音短促干净
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  /* ---------------- 对外音效 API ---------------- */
  window.CBAudio = {
    /** 通用点击音：短促上扬 */
    click() { tone({ freq: 620, endFreq: 940, type: 'sine', dur: 0.08, vol: 0.35 }); },
    /** 点赞音：欢快双音上行 */
    like() {
      tone({ freq: 523, type: 'triangle', dur: 0.1, vol: 0.4 });
      tone({ freq: 784, type: 'triangle', dur: 0.16, vol: 0.4, delay: 0.08 });
    },
    /** 取消点赞音：下行 */
    unlike() {
      tone({ freq: 520, type: 'triangle', dur: 0.1, vol: 0.3 });
      tone({ freq: 340, type: 'triangle', dur: 0.14, vol: 0.3, delay: 0.07 });
    },
    /** 提交音：琶音三连（留言/评论成功） */
    submit() {
      tone({ freq: 523, type: 'sine', dur: 0.1, vol: 0.4 });
      tone({ freq: 659, type: 'sine', dur: 0.1, vol: 0.4, delay: 0.09 });
      tone({ freq: 988, type: 'sine', dur: 0.2, vol: 0.4, delay: 0.18 });
    },
    /** 错误音：低频锯齿，带拒绝感 */
    error() { tone({ freq: 210, type: 'sawtooth', dur: 0.18, vol: 0.35 }); },
    /** 切换音（主题/开关） */
    toggle() { tone({ freq: 880, endFreq: 660, type: 'square', dur: 0.06, vol: 0.18 }); },
    /** 设置音量 0~1 并持久化 */
    setVolume(v) {
      window.CBStore.patchSettings({ volume: Math.max(0, Math.min(1, v)) });
      applyVolume();
      tone({ freq: 700, dur: 0.08, vol: 0.3 }); // 试听反馈
    },
    /** 开关音效并持久化 */
    setEnabled(on) {
      window.CBStore.patchSettings({ soundOn: !!on });
      if (on) { ensureCtx(); tone({ freq: 660, endFreq: 990, dur: 0.1, vol: 0.4 }); }
    },
    /** 全局事件委托：为带 data-sound 属性的元素自动配音效 */
    bindGlobal() {
      document.addEventListener('click', e => {
        const t = e.target.closest('[data-sound]');
        if (!t) return;
        const kind = t.dataset.sound;
        if (kind === 'like') this.like();
        else if (kind === 'unlike') this.unlike();
        else if (kind === 'submit') this.submit();
        else if (kind === 'error') this.error();
        else if (kind === 'toggle') this.toggle();
        else this.click();
      });
    }
  };
})();
