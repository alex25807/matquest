import type { CloudSyncResult } from './cloud';
import { CloudNetworkError, CloudStaleError } from './cloud';
import type { StoredData } from '../store';

export const CLOUD_PREF_KEY = 'matquest-cloud-pref';
export const CLOUD_PUSH_DEBOUNCE_MS = 800;
export type CloudChoice = 'off' | 'yandex';

export type YandexAccount = { id: string; login: string; name: string };

export type CloudSettingsProps = {
  yandexAvailable: boolean;
  choice: CloudChoice;
  onChoice: (choice: CloudChoice) => void;
  signedIn: boolean;
  accountName: string;
  accountLogin: string;
  status: string;
  error: string;
  busy: boolean;
  lastSyncAt: number | null;
  onLogin: () => void;
  onLogout: () => void;
  onSyncNow: () => void;
};

export function parseCloudChoice(raw: string | null | undefined): CloudChoice {
  return raw === 'yandex' ? 'yandex' : 'off';
}

export function loadCloudChoice(
  storage: Pick<Storage, 'getItem'> | null = typeof localStorage === 'undefined' ? null : localStorage,
): CloudChoice {
  if (!storage) return 'off';
  try {
    return parseCloudChoice(storage.getItem(CLOUD_PREF_KEY));
  } catch {
    return 'off';
  }
}

export function saveCloudChoice(
  choice: CloudChoice,
  storage: Pick<Storage, 'setItem'> | null = typeof localStorage === 'undefined' ? null : localStorage,
): void {
  if (!storage) return;
  try {
    storage.setItem(CLOUD_PREF_KEY, choice);
  } catch {
    /* quota */
  }
}

export function parseYandexAccount(raw: unknown): YandexAccount | null {
  if (!raw || typeof raw !== 'object') return null;
  const u = raw as { id?: unknown; login?: unknown; name?: unknown; display_name?: unknown };
  const id = String(u.id ?? '').trim();
  const login = String(u.login ?? '').trim();
  const name = String(u.name || u.display_name || login || '').trim();
  if (!id && !name && !login) return null;
  return { id: id || login || name, login, name: name || login || 'Яндекс' };
}

export function cloudErrorRu(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  const msg = error instanceof Error ? error.message : String(error ?? '');
  if (error instanceof CloudStaleError || name === 'CloudStaleError' || /stale/i.test(msg)) {
    return 'В облаке более новый прогресс. То, что в этом браузере, не стёрли.';
  }
  if (/popup blocked/i.test(msg)) {
    return 'Браузер закрыл окно входа. Разрешите всплывающие окна и нажмите ещё раз.';
  }
  if (/cancelled/i.test(msg)) {
    return 'Окно входа закрыли до конца. Нажмите «Войти через Яндекс» ещё раз.';
  }
  if (/timeout/i.test(msg)) {
    return 'Вход не завершился. Попробуйте ещё раз.';
  }
  if (/not signed in|unauthorized/i.test(msg)) {
    return 'Яндекс не узнал вход. Нажмите «Войти через Яндекс».';
  }
  if (
    error instanceof CloudNetworkError
    || name === 'CloudNetworkError'
    || /unreachable|network|offline|failed to fetch/i.test(msg)
  ) {
    return 'Нет связи с облаком. Прогресс в этом браузере на месте.';
  }
  return 'Облако сейчас не ответило. Прогресс в этом браузере на месте.';
}

export function formatSyncTime(at: number): string {
  try {
    return new Date(at).toLocaleString('ru-RU');
  } catch {
    return '';
  }
}

function clockLabel(at: number): string {
  return formatSyncTime(at);
}

export function cloudStatusRu(result: Pick<CloudSyncResult, 'action' | 'queued'>, at = Date.now()): string {
  const time = clockLabel(at);
  if (result.queued) return time ? `Нет сети — залью, когда появится · ${time}` : 'Нет сети — залью, когда появится.';
  if (result.action === 'push') return time ? `Сохранено в облако в ${time}` : 'Сохранено в облако.';
  if (result.action === 'adopt') return time ? `Загружен более новый прогресс из облака · ${time}` : 'Загружен более новый прогресс из облака.';
  if (result.action === 'stale') return 'В облаке более новый прогресс. Локальный не трогали.';
  if (result.action === 'none') return time ? `Облако без изменений · ${time}` : 'Облако без изменений.';
  return '';
}

export function planCloudAdopt(inQuest: boolean): 'apply' | 'defer' {
  return inQuest ? 'defer' : 'apply';
}

export type CloudApplyPlan =
  | { kind: 'keep' }
  | { kind: 'defer'; state: StoredData }
  | { kind: 'apply'; state: StoredData };

export function planCloudResult(result: CloudSyncResult, inQuest: boolean): CloudApplyPlan {
  if (result.action !== 'adopt') return { kind: 'keep' };
  if (planCloudAdopt(inQuest) === 'defer') return { kind: 'defer', state: result.state };
  return { kind: 'apply', state: result.state };
}

export function createDebouncedRunner(ms: number) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return {
    schedule(fn: () => void) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        fn();
      }, ms);
    },
    cancel() {
      if (timer) clearTimeout(timer);
      timer = null;
    },
  };
}
