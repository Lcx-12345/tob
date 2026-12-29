type Wave = OscillatorType;

let audioContext: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!audioContext) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      audioContext = new Ctor();
    }
    if (audioContext.state === "suspended") void audioContext.resume();
    return audioContext;
  } catch {
    return null;
  }
}

interface ToneOptions {
  freq: number;
  to?: number;
  duration?: number;
  type?: Wave;
  volume?: number;
  delay?: number;
}

function tone({ freq, to, duration = 0.12, type = "triangle", volume = 0.09, delay = 0 }: ToneOptions) {
  const ctx = getContext();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (to && to !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, to), start + duration);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export const sfx = {
  jump() {
    tone({ freq: 480, to: 780, duration: 0.16, type: "triangle", volume: 0.07 });
  },
  doubleJump() {
    tone({ freq: 660, to: 1060, duration: 0.16, type: "sine", volume: 0.07 });
  },
  slide() {
    tone({ freq: 300, to: 140, duration: 0.18, type: "sawtooth", volume: 0.04 });
  },
  coin() {
    tone({ freq: 1046, duration: 0.08, type: "square", volume: 0.035 });
    tone({ freq: 1568, duration: 0.12, type: "square", volume: 0.03, delay: 0.06 });
  },
  hit() {
    tone({ freq: 220, to: 60, duration: 0.42, type: "sawtooth", volume: 0.1 });
    tone({ freq: 120, to: 45, duration: 0.5, type: "square", volume: 0.07, delay: 0.02 });
  },
  start() {
    tone({ freq: 392, duration: 0.1, type: "triangle", volume: 0.06 });
    tone({ freq: 523, duration: 0.1, type: "triangle", volume: 0.06, delay: 0.09 });
    tone({ freq: 784, duration: 0.18, type: "triangle", volume: 0.06, delay: 0.18 });
  },
};
