import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CloudSync, createCloudSync } from './cloud';
import {
  CLOUD_PUSH_DEBOUNCE_MS,
  cloudErrorRu,
  cloudStatusRu,
  createDebouncedRunner,
  loadCloudChoice,
  planCloudResult,
  saveCloudChoice,
  type CloudChoice,
  type CloudSettingsProps,
} from './cloudSession';
import type { StoredData } from '../store';
import {
  createWebTokenStore,
  isYandexCloudConfigured,
  readYandexCloudConfig,
  tryCreateYandexCloudProvider,
  type YandexCloudProvider,
} from './yandexCloud';

export function useCloudSync(opts: {
  getLocal: () => StoredData;
  inQuest: () => boolean;
  applyAdopt: (incoming: StoredData) => void;
  corrupt: boolean;
}): {
  cloud: CloudSettingsProps;
  notifySaved: (state: StoredData) => void;
  forcePushNow: (state: StoredData) => void;
  syncNow: () => void;
} {
  const yandexAvailable = isYandexCloudConfigured();
  const yandexRef = useRef<YandexCloudProvider | null>(null);
  const syncRef = useRef<CloudSync>(createCloudSync(null));
  const debounceRef = useRef(createDebouncedRunner(CLOUD_PUSH_DEBOUNCE_MS));
  const latestSavedRef = useRef<StoredData | null>(null);
  const optsRef = useRef(opts);
  optsRef.current = opts;

  const [choice, setChoice] = useState<CloudChoice>(() => (yandexAvailable ? loadCloudChoice() : 'off'));
  const [signedIn, setSignedIn] = useState(false);
  const [accountName, setAccountName] = useState('');
  const [accountLogin, setAccountLogin] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);

  const refreshAccount = () => {
    const account = yandexRef.current?.getAccount();
    if (account?.name) setAccountName(account.name);
    if (account?.login) setAccountLogin(account.login);
  };

  const handleResult = useCallback((result: { state: StoredData; action: 'none' | 'adopt' | 'push' | 'queued' | 'stale'; queued: boolean }) => {
    const at = Date.now();
    setError('');
    setStatus(cloudStatusRu(result, at));
    setLastSyncAt(at);
    refreshAccount();
    const plan = planCloudResult(result, optsRef.current.inQuest());
    if (plan.kind === 'apply' || plan.kind === 'defer') optsRef.current.applyAdopt(plan.state);
  }, []);

  const attachIfReady = useCallback(async (nextChoice: CloudChoice) => {
    const yandex = yandexRef.current;
    if (nextChoice !== 'yandex' || !yandex?.isSignedIn()) {
      await syncRef.current.switchProvider(null, optsRef.current.getLocal());
      return;
    }
    const result = await syncRef.current.switchProvider(yandex, optsRef.current.getLocal());
    setSignedIn(true);
    handleResult(result);
  }, [handleResult]);

  useEffect(() => {
    if (!yandexAvailable) {
      yandexRef.current = null;
      return;
    }
    yandexRef.current = tryCreateYandexCloudProvider(readYandexCloudConfig(), {
      tokenStore: createWebTokenStore(localStorage),
    });
    const signed = Boolean(yandexRef.current?.isSignedIn());
    setSignedIn(signed);
    if (choice === 'yandex' && signed) {
      void attachIfReady('yandex');
    }
    const debounce = debounceRef.current;
    return () => debounce.cancel();
    // Boot once: attach if a previous visit already chose Yandex and kept a token.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onChoice = useCallback((next: CloudChoice) => {
    if (next === 'yandex' && !yandexAvailable) return;
    saveCloudChoice(next);
    setChoice(next);
    setError('');
    if (next === 'off') {
      debounceRef.current.cancel();
      void syncRef.current.switchProvider(null, optsRef.current.getLocal());
      setStatus('Облако выключено. Прогресс только в этом браузере.');
      return;
    }
    if (yandexRef.current?.isSignedIn()) {
      setSignedIn(true);
      void attachIfReady('yandex');
    } else {
      void syncRef.current.switchProvider(null, optsRef.current.getLocal());
      setSignedIn(false);
      setStatus('Войдите в Яндекс, чтобы копировать прогресс.');
    }
  }, [attachIfReady, yandexAvailable]);

  const onLogin = useCallback(async () => {
    const yandex = yandexRef.current;
    if (!yandex) {
      setError('Яндекс на этом сайте ещё не подключён.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      saveCloudChoice('yandex');
      setChoice('yandex');
      await yandex.login();
      setSignedIn(true);
      const result = await syncRef.current.switchProvider(yandex, optsRef.current.getLocal());
      handleResult(result);
      refreshAccount();
      if (!yandex.getAccount()?.name) setAccountName('Яндекс');
    } catch (err) {
      setError(cloudErrorRu(err));
      setSignedIn(Boolean(yandex.isSignedIn()));
    } finally {
      setBusy(false);
    }
  }, [handleResult]);

  const onLogout = useCallback(() => {
    debounceRef.current.cancel();
    yandexRef.current?.logout();
    void syncRef.current.switchProvider(null, optsRef.current.getLocal());
    setSignedIn(false);
    setAccountName('');
    setAccountLogin('');
    setError('');
    setStatus('Вышли из Яндекса. Прогресс в этом браузере на месте.');
  }, []);

  const notifySaved = useCallback((state: StoredData) => {
    if (optsRef.current.corrupt) return;
    if (choice !== 'yandex' || !yandexRef.current?.isSignedIn()) return;
    latestSavedRef.current = state;
    debounceRef.current.schedule(() => {
      const snap = latestSavedRef.current;
      if (!snap) return;
      void syncRef.current.notifyLocalSave(snap).then(handleResult).catch((err) => {
        setError(cloudErrorRu(err));
      });
    });
  }, [choice, handleResult]);

  const forcePushNow = useCallback((state: StoredData) => {
    if (choice !== 'yandex' || !yandexRef.current?.isSignedIn()) return;
    debounceRef.current.cancel();
    void syncRef.current.forcePush(state).then(handleResult).catch((err) => {
      setError(cloudErrorRu(err));
    });
  }, [choice, handleResult]);

  const syncNow = useCallback(() => {
    if (optsRef.current.corrupt) return;
    if (choice !== 'yandex' || !yandexRef.current?.isSignedIn()) return;
    debounceRef.current.cancel();
    setBusy(true);
    void syncRef.current.reconcile(optsRef.current.getLocal())
      .then((result) => {
        if (result.queued) {
          void syncRef.current.flush().then(handleResult);
          return;
        }
        handleResult(result);
      })
      .catch((err) => {
        setError(cloudErrorRu(err));
      })
      .finally(() => setBusy(false));
  }, [choice, handleResult]);

  useEffect(() => {
    const onVisible = () => {
      if (optsRef.current.corrupt) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (choice !== 'yandex' || !yandexRef.current?.isSignedIn()) return;
      void syncRef.current.reconcile(optsRef.current.getLocal()).then(handleResult).catch((err) => {
        setError(cloudErrorRu(err));
      });
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [choice, handleResult]);

  const cloud = useMemo<CloudSettingsProps>(() => ({
    yandexAvailable,
    choice,
    onChoice,
    signedIn,
    accountName,
    accountLogin,
    status,
    error,
    busy,
    lastSyncAt,
    onLogin: () => { void onLogin(); },
    onLogout,
    onSyncNow: syncNow,
  }), [accountLogin, accountName, busy, choice, error, lastSyncAt, onChoice, onLogin, onLogout, signedIn, status, syncNow, yandexAvailable]);

  return { cloud, notifySaved, forcePushNow, syncNow };
}
