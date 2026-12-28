import { CustomDeckData, DeckId, SoundPack, TeamScoreState } from '../types';

const SEEN_CARDS_KEY = 'tiltup_seen_cards_v1';
const TEAM_STATE_KEY = 'tiltup_team_scores_v1';
const CUSTOM_DECK_KEY = 'tiltup_custom_deck_v1';
const MUTE_KEY = 'tiltup_muted_v1';

// --- Fisher-Yates Shuffle ---
export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// --- Seen Cards Tracking (sessionStorage) ---
type SeenCardsMap = Partial<Record<DeckId, string[]>>;

function readSeenMap(): SeenCardsMap {
  try {
    const raw = sessionStorage.getItem(SEEN_CARDS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeSeenMap(map: SeenCardsMap): void {
  try {
    sessionStorage.setItem(SEEN_CARDS_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors
  }
}

export function getSeenCount(deckId: DeckId): number {
  const map = readSeenMap();
  return map[deckId]?.length ?? 0;
}

export function markCardSeen(deckId: DeckId, prompt: string): void {
  const map = readSeenMap();
  const existing = new Set(map[deckId] ?? []);
  existing.add(prompt);
  map[deckId] = Array.from(existing);
  writeSeenMap(map);
}

export function resetSeenCards(deckId: DeckId): void {
  const map = readSeenMap();
  map[deckId] = [];
  writeSeenMap(map);
}

/**
 * Returns a shuffled queue of unseen prompts first, followed by reshuffled seen prompts
 * if needed (resetting seen cards once exhausted) so Play Again never repeats until exhausted.
 */
export function buildDeckQueue(deckId: DeckId, allPrompts: string[]): string[] {
  const uniquePrompts = Array.from(
    new Set(allPrompts.map((p) => p.trim()).filter(Boolean))
  );
  if (uniquePrompts.length === 0) return [];

  const map = readSeenMap();
  const seenSet = new Set(map[deckId] ?? []);

  const unseen = uniquePrompts.filter((p) => !seenSet.has(p));

  if (unseen.length === 0) {
    // Deck exhausted — reset seen history for this category and deal fresh shuffled deck
    resetSeenCards(deckId);
    return shuffleArray(uniquePrompts);
  }

  return shuffleArray(unseen);
}

// --- 2 Teams Scoreboard (sessionStorage) ---
const DEFAULT_TEAM_STATE: TeamScoreState = {
  team1: 0,
  team2: 0,
  activeTeam: 1,
};

export function loadTeamState(): TeamScoreState {
  try {
    const raw = sessionStorage.getItem(TEAM_STATE_KEY);
    if (!raw) return { ...DEFAULT_TEAM_STATE };
    const parsed = JSON.parse(raw);
    return {
      team1: typeof parsed.team1 === 'number' ? parsed.team1 : 0,
      team2: typeof parsed.team2 === 'number' ? parsed.team2 : 0,
      activeTeam: parsed.activeTeam === 2 ? 2 : 1,
    };
  } catch {
    return { ...DEFAULT_TEAM_STATE };
  }
}

export function saveTeamState(state: TeamScoreState): void {
  try {
    sessionStorage.setItem(TEAM_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

// --- Custom Deck (localStorage) ---
export function parsePromptsInput(raw: string): string[] {
  const parts = raw
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  // Deduplicate while preserving order
  return Array.from(new Set(parts));
}

export function loadCustomDeck(): CustomDeckData {
  try {
    const raw = localStorage.getItem(CUSTOM_DECK_KEY);
    if (!raw) return { title: 'Custom Deck', prompts: [] };
    const parsed = JSON.parse(raw);
    return {
      title:
        typeof parsed.title === 'string' && parsed.title.trim()
          ? parsed.title.trim()
          : 'Custom Deck',
      prompts: Array.isArray(parsed.prompts)
        ? parsed.prompts
            .filter((p: unknown): p is string => typeof p === 'string')
            .map((p: string) => p.trim())
            .filter(Boolean)
        : [],
    };
  } catch {
    return { title: 'Custom Deck', prompts: [] };
  }
}

export function saveCustomDeck(data: CustomDeckData): void {
  try {
    localStorage.setItem(CUSTOM_DECK_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

// --- URL Share Link Encoding (?deck=) ---
function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(encoded.length + ((4 - (encoded.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function buildCustomDeckShareUrl(deck: CustomDeckData): string {
  const payload = JSON.stringify({
    t: deck.title.trim() || 'Custom Deck',
    p: deck.prompts,
  });
  const encoded = toBase64Url(payload);
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('deck', encoded);
  return url.toString();
}

export function parseSharedDeckFromUrl(): CustomDeckData | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const rawParam = params.get('deck');
    if (!rawParam) return null;

    // First try Base64Url JSON payload
    try {
      const jsonStr = fromBase64Url(rawParam);
      const parsed = JSON.parse(jsonStr);
      if (parsed && Array.isArray(parsed.p)) {
        const prompts = parsed.p
          .filter((x: unknown): x is string => typeof x === 'string')
          .map((x: string) => x.trim())
          .filter(Boolean);
        if (prompts.length > 0) {
          return {
            title:
              typeof parsed.t === 'string' && parsed.t.trim()
                ? parsed.t.trim()
                : 'Shared Deck',
            prompts: Array.from(new Set(prompts)),
          };
        }
      }
    } catch {
      // Fallback: treat as plain comma-separated list (e.g. ?deck=Cat,Dog,Bird)
      const fallbackPrompts = parsePromptsInput(decodeURIComponent(rawParam));
      if (fallbackPrompts.length > 0) {
        return {
          title: 'Shared Deck',
          prompts: fallbackPrompts,
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

// --- Mute & Sound Pack Preferences (localStorage) ---
const SOUND_PACK_KEY = 'tiltup_sound_pack_v1';

export function loadMutedPref(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMutedPref(isMuted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, isMuted ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export function loadSoundPackPref(): SoundPack {
  try {
    const val = localStorage.getItem(SOUND_PACK_KEY);
    if (val === 'party' || val === 'arcade' || val === 'retro') {
      return val;
    }
    return 'party';
  } catch {
    return 'party';
  }
}

export function saveSoundPackPref(pack: SoundPack): void {
  try {
    localStorage.setItem(SOUND_PACK_KEY, pack);
  } catch {
    // Ignore storage errors
  }
}
