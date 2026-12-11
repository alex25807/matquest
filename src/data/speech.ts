export const SPEECH_STORAGE_KEY = 'matquest_speech';

export interface SpeechSettings {
  enabled: boolean;
  rate: number;
  pitch: number;
  voiceURI: string;
}

const DEFAULT_SETTINGS: SpeechSettings = {
  enabled: true,
  rate: 0.92,
  pitch: 1,
  voiceURI: '',
};

function clampRate(rate: number): number {
  if (!Number.isFinite(rate)) return DEFAULT_SETTINGS.rate;
  return Math.min(1.5, Math.max(0.5, rate));
}

function clampPitch(pitch: number): number {
  if (!Number.isFinite(pitch)) return DEFAULT_SETTINGS.pitch;
  return Math.min(1.2, Math.max(0.8, pitch));
}

export function loadSpeechSettings(): SpeechSettings {
  try {
    const raw = localStorage.getItem(SPEECH_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<SpeechSettings>;
    return {
      enabled: parsed.enabled !== false,
      rate: typeof parsed.rate === 'number' ? clampRate(parsed.rate) : DEFAULT_SETTINGS.rate,
      pitch: typeof parsed.pitch === 'number' ? clampPitch(parsed.pitch) : DEFAULT_SETTINGS.pitch,
      voiceURI: typeof parsed.voiceURI === 'string' ? parsed.voiceURI : '',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSpeechSettings(settings: SpeechSettings): void {
  localStorage.setItem(
    SPEECH_STORAGE_KEY,
    JSON.stringify({
      enabled: settings.enabled,
      rate: clampRate(settings.rate),
      pitch: clampPitch(settings.pitch),
      voiceURI: settings.voiceURI,
    })
  );
}
