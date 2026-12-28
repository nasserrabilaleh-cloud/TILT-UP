import { useState, useMemo, useEffect } from 'react';
import { X, Link2, Check, Play, Trash2, Wand2 } from 'lucide-react';
import { CustomDeckData } from '../types';
import { SAMPLE_CUSTOM_PROMPTS } from '../data/decks';
import {
  buildCustomDeckShareUrl,
  parsePromptsInput,
} from '../utils/storage';

interface CustomDeckModalProps {
  isOpen: boolean;
  initialDeck: CustomDeckData;
  onClose: () => void;
  onSave: (deck: CustomDeckData) => void;
  onSaveAndPlay: (deck: CustomDeckData) => void;
}

export function CustomDeckModal({
  isOpen,
  initialDeck,
  onClose,
  onSave,
  onSaveAndPlay,
}: CustomDeckModalProps) {
  const [title, setTitle] = useState(initialDeck.title || 'Custom Deck');
  const [rawText, setRawText] = useState(initialDeck.prompts.join('\n'));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTitle(initialDeck.title || 'Custom Deck');
      setRawText(initialDeck.prompts.join('\n'));
      setCopied(false);
    }
  }, [isOpen, initialDeck]);

  const parsedPrompts = useMemo(() => parsePromptsInput(rawText), [rawText]);

  if (!isOpen) return null;

  const currentDeck: CustomDeckData = {
    title: title.trim() || 'Custom Deck',
    prompts: parsedPrompts,
  };

  const handleCopyShareLink = async () => {
    if (parsedPrompts.length === 0) return;
    onSave(currentDeck);
    const shareUrl = buildCustomDeckShareUrl(currentDeck);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const tempInput = document.createElement('textarea');
        tempInput.value = shareUrl;
        tempInput.style.position = 'fixed';
        tempInput.style.opacity = '0';
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {
      // Fallback: update address bar so user can copy directly
      window.history.replaceState({}, '', shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    }
  };

  const handleFillSample = () => {
    setRawText(SAMPLE_CUSTOM_PROMPTS.join('\n'));
    if (!title.trim() || title === 'Custom Deck') {
      setTitle('Party Night Mix');
    }
  };

  const handleClear = () => {
    setRawText('');
    setCopied(false);
  };

  const handleSaveOnly = () => {
    onSave(currentDeck);
    onClose();
  };

  const handlePlay = () => {
    if (parsedPrompts.length === 0) return;
    onSaveAndPlay(currentDeck);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-deck-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
    >
      <div className="relative flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-slate-900 text-white shadow-2xl ring-1 ring-white/15 animate-pop-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h2
              id="custom-deck-title"
              className="font-display text-2xl font-bold tracking-tight"
            >
              Custom Deck
            </h2>
            <p className="text-sm text-slate-400">
              Type or paste prompts separated by lines or commas
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-slate-200 transition-colors hover:bg-white/20 active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <div>
            <label
              htmlFor="deck-name-input"
              className="mb-1.5 block text-sm font-semibold text-slate-300"
            >
              Deck Name
            </label>
            <input
              id="deck-name-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={40}
              placeholder="e.g. Road Trip Chaos"
              className="w-full rounded-2xl bg-slate-800/90 px-4 py-3 text-base font-medium text-white placeholder-slate-500 ring-1 ring-white/10 transition focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="deck-prompts-input"
                className="text-sm font-semibold text-slate-300"
              >
                Prompts
              </label>
              <span className="text-xs font-semibold tabular-nums text-slate-400">
                {parsedPrompts.length}{' '}
                {parsedPrompts.length === 1 ? 'prompt' : 'prompts'} ready
              </span>
            </div>
            <textarea
              id="deck-prompts-input"
              rows={7}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={
                'Penguin Accountant\nKaraoke Night\nLost in IKEA\n(or separate with commas: Pizza, Disco, Ninja)'
              }
              className="w-full resize-none rounded-2xl bg-slate-800/90 p-4 text-base leading-relaxed text-white placeholder-slate-500 ring-1 ring-white/10 transition focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleFillSample}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/5 px-3 py-1.5 text-xs font-semibold text-pink-300 transition hover:bg-white/10 whitespace-nowrap"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Fill Sample Prompts
              </button>
              {rawText.trim().length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-400 transition hover:bg-white/10 hover:text-rose-300 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col gap-3 border-t border-white/10 bg-slate-900/95 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            disabled={parsedPrompts.length === 0}
            onClick={handleCopyShareLink}
            className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition active:scale-95 whitespace-nowrap ${
              parsedPrompts.length === 0
                ? 'cursor-not-allowed bg-white/5 text-slate-500'
                : copied
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                  : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Share Link Copied!
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4" />
                Copy Share Link
              </>
            )}
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleSaveOnly}
              className="min-h-[48px] flex-1 rounded-2xl bg-white/10 px-4 py-2.5 text-sm font-bold text-slate-200 transition hover:bg-white/15 active:scale-95 sm:flex-none whitespace-nowrap"
            >
              Save
            </button>
            <button
              type="button"
              disabled={parsedPrompts.length === 0}
              onClick={handlePlay}
              className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold transition active:scale-95 sm:flex-none whitespace-nowrap ${
                parsedPrompts.length === 0
                  ? 'cursor-not-allowed bg-slate-700 text-slate-400'
                  : 'bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow-lg shadow-pink-500/25 hover:brightness-110'
              }`}
            >
              <Play className="h-4 w-4 fill-current" />
              Play Deck
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
