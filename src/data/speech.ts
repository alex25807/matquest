const STORAGE_KEY = 'matquest_speech';

export type SpeechEngine = 'auto' | 'browser' | 'yandex';

export interface SpeechSettings {
  enabled: boolean;
  rate: number;
  pitch: number;
  engine: SpeechEngine;
  voiceURI: string;
  yandexVoice: string;
}

const DEFAULT_SETTINGS: SpeechSettings = {
  enabled: true,
  rate: 0.92,
  pitch: 1,
  engine: 'auto',
  voiceURI: '',
  yandexVoice: 'alena',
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
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<SpeechSettings>;
    const engine: SpeechEngine =
      parsed.engine === 'browser' || parsed.engine === 'yandex' || parsed.engine === 'auto'
        ? parsed.engine
        : 'auto';
    return {
      enabled: parsed.enabled !== false,
      rate: typeof parsed.rate === 'number' ? clampRate(parsed.rate) : DEFAULT_SETTINGS.rate,
      pitch: typeof parsed.pitch === 'number' ? clampPitch(parsed.pitch) : DEFAULT_SETTINGS.pitch,
      engine,
      voiceURI: typeof parsed.voiceURI === 'string' ? parsed.voiceURI : '',
      yandexVoice: typeof parsed.yandexVoice === 'string' && parsed.yandexVoice ? parsed.yandexVoice : 'alena',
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
      pitch: clampPitch(settings.pitch),
      engine: settings.engine,
      voiceURI: settings.voiceURI,
      yandexVoice: settings.yandexVoice || 'alena',
    })
  );
}
