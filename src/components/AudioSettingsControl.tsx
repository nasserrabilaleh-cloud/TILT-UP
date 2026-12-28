import { useState, useRef, useEffect } from 'react';
import { Volume2, VolumeX, Music, Check } from 'lucide-react';
import { SoundPack } from '../types';
import { playPackPreview } from '../utils/audio';

interface AudioSettingsControlProps {
  soundPack: SoundPack;
  onChangeSoundPack: (pack: SoundPack) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  variant?: 'dark' | 'translucent';
}

const SOUND_PACKS: {
  id: SoundPack;
  label: string;
  description: string;
  emoji: string;
}[] = [
  {
    id: 'party',
    label: 'Party',
    description: 'Warm chimes & game-show buzzer',
    emoji: '🎉',
  },
  {
    id: 'arcade',
    label: 'Arcade',
    description: 'Neon synth arpeggios & laser zaps',
    emoji: '🕹️',
  },
  {
    id: 'retro',
    label: 'Retro',
    description: 'Crisp 8-bit chiptune square waves',
    emoji: '👾',
  },
];

export function AudioSettingsControl({
  soundPack,
  onChangeSoundPack,
  isMuted,
  onToggleMute,
  variant = 'dark',
}: AudioSettingsControlProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const activePackMeta =
    SOUND_PACKS.find((p) => p.id === soundPack) ?? SOUND_PACKS[0];

  const triggerBg =
    variant === 'translucent'
      ? 'bg-black/25 text-white backdrop-blur-sm ring-1 ring-white/20 hover:bg-black/35'
      : 'bg-slate-800/90 text-slate-200 ring-1 ring-white/10 hover:bg-slate-700 hover:text-white';

  const handleSelectPack = (pack: SoundPack) => {
    onChangeSoundPack(pack);
    playPackPreview(pack);
  };

  return (
    <div ref={containerRef} className="relative flex items-center gap-2">
      {/* Sound Pack Selector Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Sound effects: ${activePackMeta.label}`}
        title="Sound effect settings"
        className={`inline-flex h-11 items-center gap-1.5 rounded-2xl px-3 text-sm font-bold transition active:scale-95 whitespace-nowrap shrink-0 ${triggerBg}`}
      >
        <Music className="h-4 w-4 text-amber-300 shrink-0" />
        <span className="hidden sm:inline">{activePackMeta.label}</span>
      </button>

      {/* Mute / Unmute Quick Button */}
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={isMuted ? 'Unmute sounds' : 'Mute sounds'}
        title={isMuted ? 'Unmute sounds' : 'Mute sounds'}
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition active:scale-95 ${triggerBg}`}
      >
        {isMuted ? (
          <VolumeX className="h-5 w-5 text-rose-400" />
        ) : (
          <Volume2 className="h-5 w-5 text-emerald-400" />
        )}
      </button>

      {/* Audio Settings Popover */}
      {open && (
        <div
          role="menu"
          aria-label="Audio settings"
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-72 overflow-hidden rounded-3xl bg-slate-900 p-3 text-left text-white shadow-2xl ring-1 ring-white/15 animate-pop-in"
        >
          <div className="mb-2 flex items-center justify-between px-2 pt-1">
            <span className="font-display text-base font-bold text-white">
              Sound Pack
            </span>
            <button
              type="button"
              onClick={onToggleMute}
              className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-bold transition whitespace-nowrap ${
                isMuted
                  ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/30'
                  : 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30'
              }`}
            >
              {isMuted ? (
                <>
                  <VolumeX className="h-3.5 w-3.5" />
                  Muted
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5" />
                  Sound On
                </>
              )}
            </button>
          </div>

          <div className="space-y-1.5">
            {SOUND_PACKS.map((pack) => {
              const selected = pack.id === soundPack;
              return (
                <button
                  key={pack.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => handleSelectPack(pack.id)}
                  className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-left transition active:scale-[0.98] ${
                    selected
                      ? 'bg-white/15 ring-1 ring-amber-400/70'
                      : 'bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/30 text-lg"
                    >
                      {pack.emoji}
                    </span>
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold text-white">
                        {pack.label}
                      </div>
                      <div className="truncate text-xs text-slate-400">
                        {pack.description}
                      </div>
                    </div>
                  </div>
                  {selected && (
                    <Check className="h-4 w-4 shrink-0 text-amber-300 stroke-[3]" />
                  )}
                </button>
              );
            })}
          </div>

          <p className="mt-2.5 px-2 pb-0.5 text-[11px] font-medium text-slate-400">
            {isMuted
              ? 'Unmute to preview sound packs'
              : 'Tap any pack to hear a preview'}
          </p>
        </div>
      )}
    </div>
  );
}
