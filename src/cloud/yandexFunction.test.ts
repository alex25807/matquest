import { createRequire } from 'node:module';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createProfile, emptyStored } from '../store';

function nodeEnv(): Record<string, string | undefined> {
  return (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
}

const nodeRequire = createRequire(import.meta.url);
const { tableName, DEFAULT_TABLE } = nodeRequire('../../cloud/yandex-function/ydbStore.js') as {
  tableName: () => string;
  DEFAULT_TABLE: string;
};
const { createHandler, decideWrite, extractToken, MAX_BODY_BYTES } = nodeRequire('../../cloud/yandex-function/handler.js') as {
  createHandler: (deps: {
    fetchLoginInfo: (token: string) => Promise<{ id: string; login?: string; name?: string } | null>;
    store: {
      get: (userId: string) => Promise<{ state: unknown; saveRev: number; updatedAt?: string | null } | null>;
      put: (userId: string, saveRev: number, state: unknown) => Promise<void>;
    };
    allowedOrigin?: string;
  }) => (event: Record<string, unknown>) => Promise<{ statusCode: number; headers: Record<string, string>; body: string }>;
  decideWrite: (diskRev: number, nextRev: number, force: boolean) => 'write' | 'stale';
  extractToken: (event: { headers?: Record<string, string> }) => string;
  MAX_BODY_BYTES: number;
};

function event(over: Record<string, unknown> = {}) {
  return {
    httpMethod: 'GET',
    headers: { Origin: 'https://alex25807.github.io', 'X-Yandex-OAuth': 'tok' },
    body: '',
    isBase64Encoded: false,
    ...over,
  };
}

function memoryStore(initial: Record<string, { state: unknown; saveRev: number; updatedAt?: string | null }> = {}) {
  const data = { ...initial };
  return {
    data,
    async get(userId: string) {
      return data[userId] ?? null;
    },
    async put(userId: string, saveRev: number, state: unknown) {
      data[userId] = { state, saveRev, updatedAt: new Date().toISOString() };
    },
  };
}

describe('yandex function protocol', () => {
  const previousTable = nodeEnv().YDB_TABLE;
  afterEach(() => {
    if (previousTable === undefined) delete nodeEnv().YDB_TABLE;
    else nodeEnv().YDB_TABLE = previousTable;
  });

  it('uses matquest_saves unless YDB_TABLE overrides it', () => {
    delete nodeEnv().YDB_TABLE;
    expect(DEFAULT_TABLE).toBe('matquest_saves');
    expect(tableName()).toBe('matquest_saves');
    nodeEnv().YDB_TABLE = 'custom_saves';
    expect(tableName()).toBe('custom_saves');
    nodeEnv().YDB_TABLE = 'drops; table';
    expect(() => tableName()).toThrow(/identifier/);
  });

  it('prefers X-Yandex-OAuth because Cloud Functions strips Authorization', () => {
    expect(extractToken({ headers: { Authorization: 'OAuth a', 'X-Yandex-OAuth': 'b' } })).toBe('b');
    expect(extractToken({ headers: { authorization: 'Bearer z' } })).toBe('z');
  });

  it('lets equal or greater saveRev write, and force overwrite a newer cloud', () => {
    expect(decideWrite(5, 3, false)).toBe('stale');
    expect(decideWrite(5, 5, false)).toBe('write');
    expect(decideWrite(5, 6, false)).toBe('write');
    expect(decideWrite(9, 0, true)).toBe('write');
  });

  it('answers CORS preflight only for the GitHub Pages origin', async () => {
    const handler = createHandler({
      fetchLoginInfo: vi.fn(),
      store: memoryStore(),
    });
    const ok = await handler(event({ httpMethod: 'OPTIONS' }));
    expect(ok.statusCode).toBe(204);
    expect(ok.headers['Access-Control-Allow-Origin']).toBe('https://alex25807.github.io');

    const denied = await handler(event({
      httpMethod: 'OPTIONS',
      headers: { Origin: 'https://evil.example' },
    }));
    expect(denied.statusCode).toBe(403);
    expect(denied.headers['Access-Control-Allow-Origin']).toBeUndefined();
  });

  it('rejects a missing or invalid OAuth token', async () => {
    const handler = createHandler({
      fetchLoginInfo: async () => null,
      store: memoryStore(),
    });
    const missing = await handler(event({ headers: { Origin: 'https://alex25807.github.io' } }));
    expect(missing.statusCode).toBe(401);
    const bad = await handler(event());
    expect(bad.statusCode).toBe(401);
  });

  it('loads and stores one document per Yandex user id', async () => {
    const store = memoryStore();
    const handler = createHandler({
      fetchLoginInfo: async (token) => (token === 'tok' ? { id: '42', login: 'mira', name: 'Мира' } : null),
      store,
    });
    const empty = await handler(event());
    expect(empty.statusCode).toBe(404);
    expect(JSON.parse(empty.body).user).toEqual({ id: '42', login: 'mira', name: 'Мира' });

    const state = { ...emptyStored(), profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 20 }, saveRev: 3 };
    const put = await handler(event({
      httpMethod: 'PUT',
      body: JSON.stringify({ state, saveRev: 3 }),
    }));
    expect(put.statusCode).toBe(200);
    expect(store.data['42'].saveRev).toBe(3);
    expect(JSON.parse(put.body).user.login).toBe('mira');
    expect(JSON.parse(put.body).updatedAt).toBeTruthy();

    const got = await handler(event());
    expect(got.statusCode).toBe(200);
    expect(JSON.parse(got.body).state.profile.xp).toBe(20);
    expect(JSON.parse(got.body).saveRev).toBe(3);
    expect(JSON.parse(got.body).updatedAt).toBeTruthy();
  });

  it('returns 409 when the cloud saveRev is greater, unless force', async () => {
    const store = memoryStore({
      '42': { state: { ...emptyStored(), profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 80 } }, saveRev: 9 },
    });
    const handler = createHandler({
      fetchLoginInfo: async () => ({ id: '42' }),
      store,
    });
    const stale = await handler(event({
      httpMethod: 'PUT',
      body: JSON.stringify({ state: { ...emptyStored(), profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 1 } }, saveRev: 2 }),
    }));
    expect(stale.statusCode).toBe(409);
    expect(JSON.parse(stale.body).saveRev).toBe(9);
    expect(store.data['42'].saveRev).toBe(9);

    const forced = await handler(event({
      httpMethod: 'PUT',
      body: JSON.stringify({ state: emptyStored(), saveRev: 0, force: true }),
    }));
    expect(forced.statusCode).toBe(200);
    expect(store.data['42'].saveRev).toBe(0);
  });

  it('rejects a foreign origin with 403 and a body that is too large with 413', async () => {
    const handler = createHandler({
      fetchLoginInfo: async () => ({ id: '42' }),
      store: memoryStore(),
    });
    const foreign = await handler(event({
      httpMethod: 'GET',
      headers: { Origin: 'https://evil.example', 'X-Yandex-OAuth': 'tok' },
    }));
    expect(foreign.statusCode).toBe(403);

    const huge = 'x'.repeat(MAX_BODY_BYTES + 1);
    const tooBig = await handler(event({
      httpMethod: 'PUT',
      body: huge,
    }));
    expect(tooBig.statusCode).toBe(413);
  });
});
