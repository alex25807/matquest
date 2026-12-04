const STORAGE_KEY = 'matquest_speech';

export interface SpeechSettings {
  enabled: boolean;
  rate: number;
}

const DEFAULT_SETTINGS: SpeechSettings = { enabled: true, rate: 0.9 };

function clampRate(rate: number): number {
  if (!Number.isFinite(rate)) return DEFAULT_SETTINGS.rate;
  return Math.min(1.5, Math.max(0.5, rate));
}

export function loadSpeechSettings(): SpeechSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<SpeechSettings>;
    return {
      enabled: parsed.enabled !== false,
      rate: typeof parsed.rate === 'number' ? clampRate(parsed.rate) : DEFAULT_SETTINGS.rate,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSpeechSettings(settings: SpeechSettings): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      enabled: settings.enabled,
      rate: clampRate(settings.rate),
    })
  );
}
