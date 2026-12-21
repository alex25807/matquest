import { afterEach, describe, expect, it, vi } from 'vitest';
import { CloudNetworkError, CloudStaleError, CloudSync } from './cloud';
import { createProfile, type StoredData } from '../store';
import {
  DEFAULT_YANDEX_CLIENT_ID,
  YANDEX_OAUTH_EVENT_KEY,
  YANDEX_OAUTH_HEADER,
  YANDEX_OAUTH_MESSAGE,
  YANDEX_TOKEN_KEY,
  captureYandexOAuthRedirect,
  createMemoryTokenStore,
  createYandexCloudProvider,
  createYandexImplicitLogin,
  isYandexCloudConfigured,
  parseYandexOAuthHash,
  persistYandexOAuthHandshake,
  readYandexCloudConfig,
  readYandexOAuthHandshake,
  tryCreateYandexCloudProvider,
  yandexAuthorizeUrl,
} from './yandexCloud';

function hero(over: Partial<StoredData> = {}): StoredData {
  return {
    profile: over.profile === undefined ? { ...createProfile('Вася', 10, 'minecraft', 4), xp: 9 } : over.profile,
    testResults: over.testResults ?? [],
    saveRev: over.saveRev ?? 0,
  };
}

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('yandex config', () => {
  it('is unavailable until the function URL is set', () => {
    const empty = readYandexCloudConfig({
      VITE_YANDEX_CLIENT_ID: '',
      VITE_YANDEX_FUNCTION_URL: '',
    });
    expect(empty.clientId).toBe(DEFAULT_YANDEX_CLIENT_ID);
    expect(isYandexCloudConfigured(empty)).toBe(false);
    expect(tryCreateYandexCloudProvider(empty)).toBeNull();
  });

  it('builds a provider when the function URL is present', () => {
    const config = readYandexCloudConfig({
      VITE_YANDEX_FUNCTION_URL: 'https://functions.yandexcloud.net/fn123',
      VITE_YANDEX_CLIENT_ID: 'abc',
    });
    expect(isYandexCloudConfigured(config)).toBe(true);
    const provider = tryCreateYandexCloudProvider(config, {
      tokenStore: createMemoryTokenStore({ accessToken: 't', expiresAt: Date.now() + 1000 }),
      fetchImpl: vi.fn(),
    });
    expect(provider?.id).toBe('yandex');
    expect(provider?.name).toBe('Yandex Cloud');
  });
});

function memoryBag(init: Record<string, string> = {}) {
  const data: Record<string, string> = { ...init };
  return {
    data,
    getItem: (key: string) => (Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null),
    setItem: (key: string, value: string) => {
      data[key] = String(value);
    },
  };
}

describe('Yandex OAuth implicit login', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('parses the token from the redirect hash', () => {
    expect(parseYandexOAuthHash('#')).toBeNull();
    expect(parseYandexOAuthHash('#access_token=tok&expires_in=3600')).toEqual({
      accessToken: 'tok',
      expiresIn: 3600,
    });
  });

  it('posts the token to the opener, writes localStorage, and closes even after a retry', () => {
    const opener = { postMessage: vi.fn(), closed: false };
    const local = memoryBag();
    const later: Array<() => void> = [];
    const win = {
      location: {
        hash: '#access_token=abc&token_type=bearer&expires_in=10',
        origin: 'https://alex25807.github.io',
        pathname: '/matquest/',
        search: '',
      },
      history: { replaceState: vi.fn() },
      opener,
      localStorage: local,
      sessionStorage: { setItem: vi.fn() },
      close: vi.fn(),
      setTimeout: (fn: () => void) => {
        later.push(fn);
        return 1;
      },
    };
    expect(captureYandexOAuthRedirect(win, () => 1_000)).toBe(true);
    expect(opener.postMessage).toHaveBeenCalledWith(
      { type: YANDEX_OAUTH_MESSAGE, accessToken: 'abc', expiresIn: 10 },
      'https://alex25807.github.io',
    );
    expect(win.history.replaceState).toHaveBeenCalledWith(null, '', '/matquest/');
    expect(win.close).toHaveBeenCalledTimes(1);
    expect(readYandexOAuthHandshake(local.data[YANDEX_OAUTH_EVENT_KEY])?.accessToken).toBe('abc');
    expect(JSON.parse(local.data[YANDEX_TOKEN_KEY]).accessToken).toBe('abc');
    later.forEach((fn) => fn());
    expect(win.close.mock.calls.length).toBeGreaterThan(1);
  });

  it('still hands the token over and tries to close when opener is gone', () => {
    const local = memoryBag();
    const win = {
      location: {
        hash: '#access_token=lost-opener&expires_in=5',
        origin: 'https://alex25807.github.io',
        pathname: '/matquest/',
        search: '',
      },
      history: { replaceState: vi.fn() },
      opener: null,
      localStorage: local,
      sessionStorage: { setItem: vi.fn() },
      close: vi.fn(),
    };
    expect(captureYandexOAuthRedirect(win, () => 2_000)).toBe(true);
    expect(win.close).toHaveBeenCalled();
    expect(win.history.replaceState).toHaveBeenCalledWith(null, '', '/matquest/');
    expect(readYandexOAuthHandshake(local.data[YANDEX_OAUTH_EVENT_KEY])).toEqual({
      type: YANDEX_OAUTH_MESSAGE,
      accessToken: 'lost-opener',
      expiresIn: 5,
    });
  });

  it('opens the authorize URL and resolves with the posted token', async () => {
    const url = yandexAuthorizeUrl('cid', 'https://alex25807.github.io/matquest/');
    expect(url).toContain('response_type=token');
    expect(url).toContain('client_id=cid');
    expect(url).toContain('scope=login%3Ainfo');

    let listener: ((event: MessageEvent) => void) | undefined;
    const login = createYandexImplicitLogin({
      clientId: 'cid',
      redirectUri: 'https://alex25807.github.io/matquest/',
      openWindow: vi.fn(() => ({ closed: false })),
      addListener: (_type, fn) => {
        listener = fn;
      },
      removeListener: vi.fn(),
      addStorageListener: vi.fn(),
      removeStorageListener: vi.fn(),
      storage: memoryBag(),
      createChannel: () => null,
      pollMs: 60_000,
    });
    const pending = login();
    listener?.({
      origin: 'https://alex25807.github.io',
      data: { type: YANDEX_OAUTH_MESSAGE, accessToken: 'from-popup' },
    } as MessageEvent);
    await expect(pending).resolves.toBe('from-popup');
  });

  it('ignores a postMessage from another origin', async () => {
    vi.useFakeTimers();
    let listener: ((event: MessageEvent) => void) | undefined;
    const login = createYandexImplicitLogin({
      clientId: 'cid',
      redirectUri: 'https://alex25807.github.io/matquest/',
      origin: 'https://alex25807.github.io',
      openWindow: vi.fn(() => ({ closed: false })),
      addListener: (_type, fn) => {
        listener = fn;
      },
      removeListener: vi.fn(),
      addStorageListener: vi.fn(),
      removeStorageListener: vi.fn(),
      storage: memoryBag(),
      createChannel: () => null,
      timeoutMs: 20,
      pollMs: 60_000,
    });
    const pending = login();
    listener?.({
      origin: 'https://evil.example',
      data: { type: YANDEX_OAUTH_MESSAGE, accessToken: 'stolen' },
    } as MessageEvent);
    const rejected = expect(pending).rejects.toThrow(/timeout/);
    await vi.advanceTimersByTimeAsync(20);
    await rejected;
  });

  it('resolves from a storage handshake when opener is lost', async () => {
    let onStorage: ((event: { key: string | null; newValue: string | null }) => void) | undefined;
    const login = createYandexImplicitLogin({
      clientId: 'cid',
      redirectUri: 'https://alex25807.github.io/matquest/',
      openWindow: vi.fn(() => ({ closed: false })),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addStorageListener: (fn) => {
        onStorage = fn;
      },
      removeStorageListener: vi.fn(),
      storage: memoryBag(),
      createChannel: () => null,
      pollMs: 60_000,
    });
    const pending = login();
    const payload = { type: YANDEX_OAUTH_MESSAGE, accessToken: 'via-storage', expiresIn: 9 };
    onStorage?.({ key: YANDEX_OAUTH_EVENT_KEY, newValue: JSON.stringify(payload) });
    await expect(pending).resolves.toBe('via-storage');
  });

  it('picks up a handshake written while the popup is still open', async () => {
    vi.useFakeTimers();
    const store = memoryBag();
    const login = createYandexImplicitLogin({
      clientId: 'cid',
      redirectUri: 'https://alex25807.github.io/matquest/',
      openWindow: vi.fn(() => ({ closed: false })),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addStorageListener: vi.fn(),
      removeStorageListener: vi.fn(),
      storage: store,
      createChannel: () => null,
      pollMs: 50,
    });
    const pending = login();
    const resolved = expect(pending).resolves.toBe('polled');
    persistYandexOAuthHandshake(store, {
      type: YANDEX_OAUTH_MESSAGE,
      accessToken: 'polled',
      expiresIn: 3,
    }, () => 5_000);
    await vi.advanceTimersByTimeAsync(50);
    await resolved;
  });

  it('falls back to the same tab when the popup is blocked', () => {
    const assignLocation = vi.fn();
    const login = createYandexImplicitLogin({
      clientId: 'cid',
      redirectUri: 'https://alex25807.github.io/matquest/',
      openWindow: () => null,
      assignLocation,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addStorageListener: vi.fn(),
      removeStorageListener: vi.fn(),
      createChannel: () => null,
    });
    const pending = login();
    expect(assignLocation).toHaveBeenCalledWith(
      yandexAuthorizeUrl('cid', 'https://alex25807.github.io/matquest/'),
    );
    void pending;
  });

  it('treats a closed popup without a new handshake as cancelled', async () => {
    vi.useFakeTimers();
    const popup = { closed: false };
    const login = createYandexImplicitLogin({
      clientId: 'cid',
      redirectUri: 'https://alex25807.github.io/matquest/',
      openWindow: () => popup,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addStorageListener: vi.fn(),
      removeStorageListener: vi.fn(),
      storage: memoryBag(),
      createChannel: () => null,
      pollMs: 50,
    });
    const pending = login();
    const rejected = expect(pending).rejects.toThrow(/cancelled/);
    popup.closed = true;
    await vi.advanceTimersByTimeAsync(50);
    await rejected;
  });
});

describe('YandexCloudProvider', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('pulls a snapshot with the OAuth token', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(200, { state: hero({ saveRev: 4 }), saveRev: 4 }));
    const provider = createYandexCloudProvider({
      functionUrl: 'https://fn.example/save',
      fetchImpl: fetchImpl as unknown as typeof fetch,
      tokenStore: createMemoryTokenStore({ accessToken: 'tok', expiresAt: Date.now() + 9999 }),
    });
    const snap = await provider.pull();
    expect(snap?.saveRev).toBe(4);
    expect(snap?.state.profile?.xp).toBe(9);
    expect(fetchImpl).toHaveBeenCalledOnce();
    const init = (fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(init.method).toBe('GET');
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('OAuth tok');
    expect(headers[YANDEX_OAUTH_HEADER]).toBe('tok');
  });

  it('reads the Yandex account name from a 404 (empty save) response', async () => {
    const provider = createYandexCloudProvider({
      functionUrl: 'https://fn.example/save',
      fetchImpl: (async () => jsonResponse(404, { error: 'empty', user: { id: '7', login: 'mira', name: 'Мира' } })) as unknown as typeof fetch,
      tokenStore: createMemoryTokenStore({ accessToken: 'tok', expiresAt: Date.now() + 9999 }),
    });
    await expect(provider.pull()).resolves.toBeNull();
    expect(provider.getAccount()).toEqual({ id: '7', login: 'mira', name: 'Мира' });
  });

  it('returns null when the cloud has no save yet', async () => {
    const provider = createYandexCloudProvider({
      functionUrl: 'https://fn.example/save',
      fetchImpl: (async () => jsonResponse(404, { error: 'empty' })) as unknown as typeof fetch,
      tokenStore: createMemoryTokenStore({ accessToken: 'tok', expiresAt: Date.now() + 9999 }),
    });
    await expect(provider.pull()).resolves.toBeNull();
  });

  it('pushes state and maps 409 to CloudStaleError', async () => {
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === 'PUT') return jsonResponse(409, { error: 'stale', saveRev: 8 });
      return jsonResponse(200, { state: hero(), saveRev: 1 });
    });
    const provider = createYandexCloudProvider({
      functionUrl: 'https://fn.example/save',
      fetchImpl: fetchImpl as unknown as typeof fetch,
      tokenStore: createMemoryTokenStore({ accessToken: 'tok', expiresAt: Date.now() + 9999 }),
    });
    await expect(provider.push(hero({ profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 1 } }), 1)).rejects.toBeInstanceOf(CloudStaleError);
    const body = JSON.parse(String((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(body.force).toBe(false);
    expect(body.state.profile.xp).toBe(1);

    fetchImpl.mockImplementationOnce(async () => jsonResponse(200, { ok: true, saveRev: 0 }));
    await expect(provider.push(hero(), 0, { force: true })).resolves.toBeUndefined();
    const forced = JSON.parse(String((fetchImpl.mock.calls[1] as unknown as [string, RequestInit])[1].body));
    expect(forced.force).toBe(true);
  });

  it('does not break when fetch fails: CloudNetworkError, local CloudSync still works', async () => {
    const provider = createYandexCloudProvider({
      functionUrl: 'https://fn.example/save',
      fetchImpl: (async () => {
        throw new Error('offline');
      }) as unknown as typeof fetch,
      tokenStore: createMemoryTokenStore({ accessToken: 'tok', expiresAt: Date.now() + 9999 }),
    });
    await expect(provider.pull()).rejects.toBeInstanceOf(CloudNetworkError);

    const sync = new CloudSync(provider);
    const local = hero({ saveRev: 3 });
    const result = await sync.notifyLocalSave(local);
    expect(result.queued).toBe(true);
    expect(result.state.profile?.xp).toBe(9);
  });

  it('stores the token from login() and then pulls', async () => {
    const login = vi.fn(async () => 'fresh');
    const fetchImpl = vi.fn(async () => jsonResponse(200, { state: hero({ saveRev: 1, profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 2 } }), saveRev: 1 }));
    const store = createMemoryTokenStore();
    const provider = createYandexCloudProvider({
      functionUrl: 'https://fn.example/save',
      fetchImpl: fetchImpl as unknown as typeof fetch,
      tokenStore: store,
      login,
    });
    expect(provider.isSignedIn()).toBe(false);
    await expect(provider.pull()).rejects.toBeInstanceOf(CloudNetworkError);
    await provider.login();
    expect(login).toHaveBeenCalledOnce();
    expect(provider.isSignedIn()).toBe(true);
    const snap = await provider.pull();
    expect(snap?.state.profile?.xp).toBe(2);
    const headers = ((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1]).headers as Record<string, string>;
    expect(headers.Authorization).toBe('OAuth fresh');
  });

  it('throws CloudNetworkError without a token and without login', async () => {
    const provider = createYandexCloudProvider({
      functionUrl: 'https://fn.example/save',
      fetchImpl: vi.fn() as unknown as typeof fetch,
      tokenStore: createMemoryTokenStore(),
    });
    await expect(provider.pull()).rejects.toBeInstanceOf(CloudNetworkError);
  });
});
