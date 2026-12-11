/** Ключи Яндекса, которые больше не используются. Прогресс и прочие настройки сюда не входят. */
export const YANDEX_STORAGE_KEYS = ['matquest_yandex'] as const;

/**
 * Разово убирает из браузера сохранённые ключи API Яндекса.
 * Не трогает matquest_data, matquest_data_backup, настройки речи и прочие ключи.
 */
export function removeStoredYandexKeys(): void {
  if (typeof localStorage === 'undefined') return;
  for (const key of YANDEX_STORAGE_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {
      // доступ к хранилищу может быть запрещён
    }
  }
}
