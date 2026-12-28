import { Smartphone } from 'lucide-react';

interface RotateOverlayProps {
  onExit?: () => void;
}

export function RotateOverlay({ onExit }: RotateOverlayProps) {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label="Rotate your phone to landscape"
      className="fixed inset-0 z-50 flex h-[100dvh] w-[100vw] flex-col items-center justify-center bg-slate-950/95 px-6 text-center backdrop-blur-md select-none touch-none"
    >
      <div className="mb-8 flex h-28 w-28 items-center justify-center rounded-3xl bg-white/10 ring-1 ring-white/20">
        <Smartphone className="h-14 w-14 text-amber-400 animate-rotate-phone" />
      </div>

      <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
        Rotate your phone to landscape!
      </h2>

      <p className="mt-3 max-w-xs text-base text-slate-300">
        Turn your device sideways and hold it up to your forehead to play. Your timer is safely paused.
      </p>

      {onExit && (
        <button
          type="button"
          onClick={onExit}
          className="mt-8 min-h-[48px] rounded-2xl bg-white/10 px-6 py-3 text-sm font-semibold text-white ring-1 ring-white/20 transition-colors hover:bg-white/20 active:scale-95"
        >
          Back to Decks
        </button>
      )}
    </div>
  );
}
