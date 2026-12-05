import { canReachYandexFromHere, hasYandexConfig, loadYandexConfig } from './yandex';

export const YANDEX_TTS_VOICES = [
  { id: 'alena', label: 'Алёна' },
  { id: 'filipp', label: 'Филипп' },
  { id: 'marina', label: 'Марина' },
  { id: 'jane', label: 'Джейн' },
  { id: 'zahar', label: 'Захар' },
  { id: 'ermil', label: 'Эрмил' },
] as const;

export function yandexTtsAvailableHere(): boolean {
  return canReachYandexFromHere() && hasYandexConfig();
}

function endpoint(): string {
  return '/yandex-tts/speech/v1/tts:synthesize';
}

function speechKitSpeed(rate: number): string {
  const mapped = Math.min(3, Math.max(0.1, rate));
  return mapped.toFixed(1);
}

export async function synthesizeYandexSpeech(
  text: string,
  options: { voice: string; rate: number }
): Promise<Blob> {
  if (!canReachYandexFromHere()) {
    throw new Error(
      'На опубликованной странице браузер не пускает запрос к SpeechKit. Живой голос Яндекса работает, когда МатКвест запущен на этом компьютере.'
    );
  }
  const config = loadYandexConfig();
  if (!hasYandexConfig(config)) {
    throw new Error('Впишите API-ключ и ID каталога в настройках.');
  }

  const body = new URLSearchParams({
    text: text.slice(0, 4500),
    lang: 'ru-RU',
    voice: options.voice || 'alena',
    emotion: 'good',
    speed: speechKitSpeed(options.rate),
    format: 'mp3',
    folderId: config.folderId.trim(),
  });

  const response = await fetch(endpoint(), {
    method: 'POST',
    headers: {
      Authorization: `Api-Key ${config.apiKey.trim()}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  }).catch(() => {
    throw new Error(
      'Браузер не пустил запрос к SpeechKit. Локально нужен запуск через npm run dev.'
    );
  });

  if (!response.ok) {
    const message = await response.text().catch(() => '');
    throw new Error(message.slice(0, 180) || `SpeechKit ответил ошибкой ${response.status}.`);
  }

  return response.blob();
}
