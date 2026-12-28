import { useEffect, useRef } from 'react';
import { Pause, Play, Volume2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useMusicStore } from '@/store/musicStore';

export function PlayerBar() {
  const { currentTrack, isPlaying, volume, playTrack, pauseTrack, stopTrack, setVolume } = useMusicStore();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    if (!isPlaying) {
      audio.pause();
      return;
    }

    void audio.play().catch(() => {
      toast.error(`无法播放《${currentTrack.title}》，请检查音源是否可用`);
      pauseTrack();
    });
  }, [currentTrack, isPlaying, pauseTrack]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume, currentTrack]);

  if (!currentTrack) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-gray-900">
      <audio
        ref={audioRef}
        src={currentTrack.url}
        onEnded={pauseTrack}
        onError={() => {
          toast.error(`无法播放《${currentTrack.title}》，请检查音源是否可用`);
          pauseTrack();
        }}
      />
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
        <img
          src={currentTrack.artwork}
          alt={currentTrack.title}
          className="h-12 w-12 rounded-md object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">{currentTrack.title}</p>
          <p className="truncate text-xs text-neutral-400">{currentTrack.artist}</p>
        </div>

        <button
          onClick={() => (isPlaying ? pauseTrack() : playTrack(currentTrack))}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-green-500 text-black transition-colors hover:bg-green-600"
        >
          {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
        </button>

        <div className="hidden items-center gap-2 sm:flex">
          <Volume2 className="h-4 w-4 text-neutral-400" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="Volume"
            className="w-24 accent-green-500"
          />
        </div>

        <button
          onClick={stopTrack}
          aria-label="Close player"
          className="rounded-full p-2 text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}