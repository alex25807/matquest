export interface BrowserVoiceInfo {
  name: string;
  lang: string;
  voiceURI: string;
  localService: boolean;
}

export function isRussianVoice(voice: { lang: string }): boolean {
  return voice.lang.toLowerCase().replace('_', '-').startsWith('ru');
}

export function scoreRussianVoice(voice: BrowserVoiceInfo): number {
  if (!isRussianVoice(voice)) return -1000;
  const name = voice.name.toLowerCase();
  let score = 10;
  if (/google/.test(name)) score += 55;
  if (/microsoft/.test(name)) score += 42;
  if (/yandex/.test(name)) score += 38;
  if (/natural|neural|online|premium|wavenet|studio|enhanced/.test(name)) score += 35;
  if (/alena|irina|milena|elena|tatiana|tatyana|dasha|marina|svetlana/.test(name)) score += 18;
  if (!voice.localService) score += 12;
  if (/espeak|compact|robot|dummy|silent|android speech/.test(name)) score -= 90;
  return score;
}

export function pickBestRussianVoice(
  voices: BrowserVoiceInfo[],
  preferredURI?: string
): BrowserVoiceInfo | null {
  const russian = voices.filter(isRussianVoice);
  if (preferredURI) {
    const preferred = russian.find((voice) => voice.voiceURI === preferredURI);
    if (preferred) return preferred;
  }
  if (russian.length === 0) return null;
  return [...russian].sort((a, b) => scoreRussianVoice(b) - scoreRussianVoice(a))[0];
}

export function fromSpeechSynthesisVoice(voice: SpeechSynthesisVoice): BrowserVoiceInfo {
  return {
    name: voice.name,
    lang: voice.lang,
    voiceURI: voice.voiceURI,
    localService: voice.localService,
  };
}
