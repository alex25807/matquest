import { BrowserVoiceInfo, pickBestRussianVoice } from './voices';

export const SPEECH_CANCEL_GAP_MS = 50;
export const RU_VOICE_HINT_KEY = 'matquest_ru_voice_hint';
export const MISSING_RU_VOICE_HINT =
  'На этом устройстве нет русского голоса. Озвучка выключена, слова на экране те же.';

export function canSpeakRussian(voices: BrowserVoiceInfo[]): boolean {
  return pickBestRussianVoice(voices) !== null;
}

export function waitAfterCancel(gapMs = SPEECH_CANCEL_GAP_MS): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, gapMs);
  });
}

/** true — показать подсказку сейчас (один раз). */
export function noteMissingRussianVoice(): boolean {
  try {
    if (typeof localStorage === 'undefined') return true;
    if (localStorage.getItem(RU_VOICE_HINT_KEY) === '1') return false;
    localStorage.setItem(RU_VOICE_HINT_KEY, '1');
    return true;
  } catch {
    return true;
  }
}
