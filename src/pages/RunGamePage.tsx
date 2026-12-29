import { useRef } from "react";
import type { ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  Coins,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Route,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { DIFFICULTIES, DIFFICULTY_ORDER } from "@/game/runGame";
import type { DifficultyId } from "@/game/runGame";
import { useRunGame } from "@/hooks/useRunGame";
import { useRunGameStore } from "@/store/runGameStore";
import { cn } from "@/lib/utils";

const DIFFICULTY_STYLE: Record<DifficultyId, string> = {
  easy: "border-emerald-400/50 bg-gradient-to-br from-emerald-400/20 to-cyan-400/5 text-emerald-200",
  normal: "border-cyan-400/50 bg-gradient-to-br from-cyan-400/20 to-violet-500/10 text-cyan-200",
  hard: "border-pink-500/50 bg-gradient-to-br from-pink-500/20 to-rose-500/5 text-pink-200",
};

export default function RunGamePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { snapshot, result, start, restart, togglePause, jump, slide, backToMenu } = useRunGame(canvasRef);

  const bestScore = useRunGameStore((state) => state.bestScore);
  const bestDistance = useRunGameStore((state) => state.bestDistance);
  const runs = useRunGameStore((state) => state.runs);
  const muted = useRunGameStore((state) => state.muted);
  const toggleMuted = useRunGameStore((state) => state.toggleMuted);
  const difficulty = useRunGameStore((state) => state.difficulty);
  const setDifficulty = useRunGameStore((state) => state.setDifficulty);

  const activeConfig = DIFFICULTIES[difficulty];
  const isPlaying = snapshot.status === "running" || snapshot.status === "paused";

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#05070f] text-white">
      <div className="pointer-events-none absolute -top-40 left-1/3 h-80 w-80 rounded-full bg-cyan-500/20 blur-[130px]" />
      <div className="pointer-events-none absolute right-0 top-24 h-80 w-80 rounded-full bg-fuchsia-500/20 blur-[130px]" />

      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-[11px] font-semibold tracking-[0.2em] text-cyan-300">
              <Zap className="h-3.5 w-3.5" />
              ARCADE · 快跑模式
            </span>
            <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">
              霓虹
              <span className="bg-gradient-to-r from-cyan-300 via-violet-300 to-pink-400 bg-clip-text text-transparent">
                夜跑
              </span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
              自动向前狂奔，跃过路障、滑过无人机、收集金币。速度会一路飙升，看看你能跑多远。
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <StatChip icon={Trophy} label="最高分" value={bestScore.toLocaleString("en-US")} tone="bg-amber-400/15 text-amber-300" />
            <StatChip icon={Route} label="最远" value={`${bestDistance}m`} tone="bg-cyan-400/15 text-cyan-300" />
            <StatChip icon={Gauge} label="场次" value={`${runs}`} tone="bg-violet-400/15 text-violet-300" />
          </div>
        </div>

        <div className="mt-8 overflow-hidden rounded-[28px] border border-white/10 bg-[#070c1a] shadow-[0_30px_120px_-40px_rgba(56,232,255,0.55)]">
          <div className="relative">
            <canvas
              ref={canvasRef}
              onPointerDown={jump}
              className="block w-full touch-none select-none"
            />

            {snapshot.status === "idle" && (
              <div className="flex items-center justify-center border-t border-white/10 bg-[#03060f]/70 px-4 py-6 backdrop-blur-[2px] sm:absolute sm:inset-0 sm:border-0 sm:bg-[#03060f]/55 sm:py-0">
                <div className="w-full max-w-xl text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.4em] text-cyan-300/80">
                    Ready to run
                  </p>
                  <h2 className="mt-2 text-2xl font-black sm:text-3xl">准备好了吗？</h2>
                  <p className="mt-1.5 text-xs text-slate-300 sm:text-sm">先选一个节奏，再按下开始</p>

                  <div className="mt-4 grid gap-2 sm:grid-cols-3">
                    {DIFFICULTY_ORDER.map((id) => {
                      const item = DIFFICULTIES[id];
                      const selected = id === difficulty;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setDifficulty(id)}
                          className={cn(
                            "rounded-2xl border px-3 py-2.5 text-left transition-all",
                            selected
                              ? `${DIFFICULTY_STYLE[id]} shadow-[0_10px_30px_-18px_rgba(56,232,255,0.9)]`
                              : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:bg-white/10"
                          )}
                        >
                          <span className="flex items-center justify-between text-sm font-bold">
                            {item.label}
                            {selected && <Sparkles className="h-3.5 w-3.5" />}
                          </span>
                          <span className="mt-0.5 block text-[11px] leading-snug text-slate-400">{item.tagline}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => start(difficulty)}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 px-8 py-3 text-sm font-bold text-[#04101a] transition-transform hover:scale-[1.03]"
                  >
                    <Play className="h-5 w-5" />
                    开始快跑
                  </button>

                  <div className="mt-4 hidden flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-slate-400 sm:flex">
                    <span className="inline-flex items-center gap-1.5">
                      <KeyCap>Space</KeyCap> 跳跃 / 二段跳
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <KeyCap>↓</KeyCap> 滑铲
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <KeyCap>P</KeyCap> 暂停
                    </span>
                  </div>
                </div>
              </div>
            )}

            {snapshot.status === "paused" && (
              <div className="flex flex-col items-center justify-center gap-4 border-t border-white/10 bg-[#03060f]/70 px-4 py-8 backdrop-blur-sm sm:absolute sm:inset-0 sm:border-0 sm:py-0">
                <p className="text-[10px] uppercase tracking-[0.4em] text-cyan-300/70">Paused</p>
                <h2 className="text-3xl font-black">先喘口气</h2>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={togglePause}
                    className="inline-flex items-center gap-2 rounded-full bg-cyan-400 px-6 py-2.5 text-sm font-bold text-[#04101a] transition-colors hover:bg-cyan-300"
                  >
                    <Play className="h-4 w-4" />
                    继续奔跑
                  </button>
                  <button
                    type="button"
                    onClick={backToMenu}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10"
                  >
                    回到起点
                  </button>
                </div>
              </div>
            )}

            {snapshot.status === "gameover" && (
              <div className="flex items-center justify-center border-t border-white/10 bg-[#0a0410]/80 px-4 py-6 backdrop-blur-sm sm:absolute sm:inset-0 sm:border-0 sm:bg-[#0a0410]/75 sm:py-0">
                <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#0b1020]/90 p-5 text-center shadow-2xl sm:p-6">
                  <p className="text-[10px] uppercase tracking-[0.35em] text-rose-300/80">Run over</p>
                  <h2 className="mt-2 text-2xl font-black sm:text-3xl">撞上了！</h2>
                  {result?.isRecord && (
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-300">
                      <Trophy className="h-3.5 w-3.5" />
                      新纪录
                    </div>
                  )}
                  <p className="mt-4 font-mono text-5xl font-black text-cyan-300">{snapshot.score}</p>
                  <p className="text-[11px] text-slate-400">本局得分</p>

                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <ResultValue label="距离" value={`${snapshot.distance}m`} />
                    <ResultValue label="金币" value={`${snapshot.coins}`} />
                    <ResultValue label="最高分" value={bestScore.toLocaleString("en-US")} />
                  </div>

                  <div className="mt-5 flex items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={restart}
                      className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 px-6 py-2.5 text-sm font-bold text-[#04101a] transition-transform hover:scale-[1.03]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      再跑一次
                    </button>
                    <button
                      type="button"
                      onClick={backToMenu}
                      className="rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10"
                    >
                      换个难度
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex aspect-video flex-col justify-between p-3 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-stretch gap-3 rounded-2xl border border-white/10 bg-black/40 px-3 py-2 backdrop-blur-md sm:gap-5 sm:px-4">
                  <HudValue label="分数" value={snapshot.score.toLocaleString("en-US")} accent="text-cyan-300" />
                  <span className="my-1 w-px bg-white/15" />
                  <HudValue label="距离" value={`${snapshot.distance}m`} />
                  <span className="my-1 w-px bg-white/15" />
                  <HudValue label="金币" value={`${snapshot.coins}`} accent="text-amber-300" />
                </div>

                <div className="pointer-events-auto flex items-center gap-2">
                  <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-3 py-1.5 text-xs font-bold text-violet-200 backdrop-blur-md sm:inline-flex">
                    <Gauge className="h-3.5 w-3.5" />
                    速度 x{snapshot.level}
                  </span>
                  <button
                    type="button"
                    onClick={toggleMuted}
                    aria-label={muted ? "开启音效" : "关闭音效"}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/40 text-slate-200 backdrop-blur-md transition-colors hover:bg-white/15"
                  >
                    {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={togglePause}
                    disabled={!isPlaying}
                    aria-label="暂停或继续"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/40 text-slate-200 backdrop-blur-md transition-colors hover:bg-white/15 disabled:opacity-40"
                  >
                    {snapshot.status === "paused" ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-end justify-between gap-3">
                <span className="rounded-full border border-white/10 bg-black/40 px-3 py-1 text-[10px] font-semibold tracking-wider text-slate-300 backdrop-blur-md">
                  {activeConfig.label} · 系数 x{activeConfig.scoreRate}
                </span>
                <span className="hidden rounded-full border border-white/10 bg-black/40 px-3 py-1 font-mono text-[10px] text-slate-400 backdrop-blur-md sm:inline">
                  {snapshot.speed} px/s
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-white/10 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex gap-2 sm:hidden">
              <button
                type="button"
                onClick={jump}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-400/90 px-4 py-3 text-sm font-bold text-[#04101a] active:scale-[0.98]"
              >
                <ArrowUp className="h-4 w-4" />
                跳跃
              </button>
              <button
                type="button"
                onClick={slide}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-bold text-white active:scale-[0.98]"
              >
                <ArrowDown className="h-4 w-4" />
                滑铲
              </button>
            </div>
            <p className="hidden text-xs leading-relaxed text-slate-500 sm:block">
              键盘：<span className="text-slate-300">Space / ↑</span> 跳跃（空中再按一次二段跳），
              <span className="text-slate-300"> ↓</span> 滑铲，<span className="text-slate-300">P</span> 暂停 ·
              点击画面也可以跳跃
            </p>
            <p className="text-xs leading-relaxed text-slate-500 sm:hidden">
              点击画面或「跳跃」键起跳，空中再点一次可二段跳 · 横屏体验更佳
            </p>
            <span className="hidden items-center gap-1.5 text-[11px] font-semibold text-emerald-300/80 sm:inline-flex">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              本机记录自动保存
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <TipCard
            icon={ArrowUp}
            title="二段跳"
            description="起跳后在空中再按一次，可越过叠在一起的路障。落地后跳跃次数自动重置。"
            tone="text-cyan-300"
          />
          <TipCard
            icon={ArrowDown}
            title="滑铲穿行"
            description="低空无人机只能滑铲通过，滑铲持续约 0.55 秒；在空中按下会急速落地。"
            tone="text-fuchsia-300"
          />
          <TipCard
            icon={Coins}
            title="金币加分"
            description="每枚金币 +15 分，分数还会乘以当前难度系数，跑得越远基础分越高。"
            tone="text-amber-300"
          />
        </div>
      </div>
    </div>
  );
}

function StatChip({ icon: Icon, label, value, tone }: { icon: LucideIcon; label: string; value: string; tone: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2">
      <span className={cn("flex h-8 w-8 items-center justify-center rounded-xl", tone)}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-[9px] uppercase tracking-[0.16em] text-slate-500">{label}</span>
        <span className="block truncate font-mono text-sm font-bold text-white">{value}</span>
      </span>
    </div>
  );
}

function HudValue({ label, value, accent = "text-white" }: { label: string; value: string; accent?: string }) {
  return (
    <div className="min-w-[52px]">
      <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400">{label}</p>
      <p className={cn("font-mono text-lg font-bold leading-tight sm:text-xl", accent)}>{value}</p>
    </div>
  );
}

function ResultValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-2 py-2">
      <p className="text-[9px] uppercase tracking-[0.16em] text-slate-500">{label}</p>
      <p className="font-mono text-sm font-bold text-white">{value}</p>
    </div>
  );
}

function KeyCap({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
      {children}
    </kbd>
  );
}

function TipCard({
  icon: Icon,
  title,
  description,
  tone,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  tone: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center gap-2">
        <Icon className={cn("h-4 w-4", tone)} />
        <h3 className="text-sm font-bold text-white">{title}</h3>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-400">{description}</p>
    </div>
  );
}
