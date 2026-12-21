import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CloudSync,
  createCloudSync,
  createMemoryCloudBox,
  createMemoryCloudProvider,
  pickNewerRev,
} from './cloud';
import { STORAGE_KEY, createProfile, emptyStored, loadData, saveProfile, type StoredData } from '../store';

function hero(over: Partial<StoredData> = {}): StoredData {
  const profile = over.profile === undefined
    ? { ...createProfile('Вася', 10, 'minecraft', 4), xp: 12 }
    : over.profile;
  return {
    profile,
    testResults: over.testResults ?? [],
    saveRev: over.saveRev ?? 0,
  };
}

function memoryStorage(init: Record<string, string> = {}) {
  const data: Record<string, string> = { ...init };
  return {
    getItem: vi.fn((key: string) => (Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null)),
    setItem: vi.fn((key: string, value: string) => { data[key] = String(value); }),
    removeItem: vi.fn((key: string) => { delete data[key]; }),
    get data() { return data; },
  };
}

describe('pickNewerRev', () => {
  it('picks the greater saveRev and treats a tie as equal', () => {
    expect(pickNewerRev(3, 5)).toBe('cloud');
    expect(pickNewerRev(5, 3)).toBe('local');
    expect(pickNewerRev(4, 4)).toBe('equal');
    expect(pickNewerRev(0, 0)).toBe('equal');
  });
});

describe('CloudSync with no provider', () => {
  it('does nothing: local state is unchanged and nothing is queued', async () => {
    const sync = createCloudSync(null);
    const local = hero({ saveRev: 2 });
    const afterSave = await sync.notifyLocalSave(local);
    const afterPull = await sync.reconcile(local);
    const afterFlush = await sync.flush();
    expect(afterSave.action).toBe('none');
    expect(afterSave.state.profile?.xp).toBe(12);
    expect(afterPull.action).toBe('none');
    expect(afterFlush.action).toBe('none');
    expect(sync.getProvider()).toBeNull();
    expect(sync.hasPending()).toBe(false);
  });
});

describe('two devices on one memory cloud', () => {
  it('adopts a newer cloud save onto the stale device', async () => {
    const box = createMemoryCloudBox();
    const phone = new CloudSync(createMemoryCloudProvider({ box }));
    const tablet = new CloudSync(createMemoryCloudProvider({ box }));

    const fromPhone = await phone.notifyLocalSave(hero({
      profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 40 },
      saveRev: 4,
    }));
    expect(fromPhone.action).toBe('push');
    expect(fromPhone.queued).toBe(false);

    const onTablet = await tablet.reconcile(hero({
      profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 0 },
      saveRev: 1,
    }));
    expect(onTablet.action).toBe('adopt');
    expect(onTablet.state.profile?.xp).toBe(40);
    expect(onTablet.state.saveRev).toBe(4);
  });

  it('pushes a newer local save over an older cloud', async () => {
    const box = createMemoryCloudBox();
    const cloud = createMemoryCloudProvider({ box });
    await cloud.push(hero({ profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 10 }, saveRev: 2 }), 2);
    const sync = new CloudSync(cloud);
    const result = await sync.reconcile(hero({
      profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 99 },
      saveRev: 5,
    }));
    expect(result.action).toBe('push');
    const pulled = await cloud.pull();
    expect(pulled?.saveRev).toBe(5);
    expect(pulled?.state.profile?.xp).toBe(99);
  });

  it('leaves local as-is when saveRev matches', async () => {
    const box = createMemoryCloudBox();
    const cloud = createMemoryCloudProvider({ box });
    const same = hero({ profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 7 }, saveRev: 3 });
    await cloud.push(same, 3);
    const sync = new CloudSync(cloud);
    const result = await sync.reconcile(hero({
      profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 7, streak: 9 },
      saveRev: 3,
    }));
    expect(result.action).toBe('none');
    expect(result.state.profile?.streak).toBe(9);
    const pulled = await cloud.pull();
    expect(pulled?.state.profile?.xp).toBe(7);
    expect(pulled?.state.profile?.streak).toBe(0);
  });
});

describe('offline queue', () => {
  it('queues the latest snapshot and uploads it when the network returns', async () => {
    const box = createMemoryCloudBox();
    const cloud = createMemoryCloudProvider({ box });
    const sync = new CloudSync(cloud);
    box.online = false;

    const first = await sync.notifyLocalSave(hero({ saveRev: 1, profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 1 } }));
    const second = await sync.notifyLocalSave(hero({ saveRev: 2, profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 8 } }));
    expect(first.queued).toBe(true);
    expect(second.queued).toBe(true);
    expect(first.action).toBe('queued');
    expect(await cloud.pull().catch(() => 'down')).toBe('down');

    box.online = true;
    const flushed = await sync.flush();
    expect(flushed.action).toBe('push');
    expect(sync.hasPending()).toBe(false);
    const pulled = await cloud.pull();
    expect(pulled?.saveRev).toBe(2);
    expect(pulled?.state.profile?.xp).toBe(8);
  });
});

describe('network error does not break local save', () => {
  let store: ReturnType<typeof memoryStorage>;

  beforeEach(() => {
    store = memoryStorage();
    vi.stubGlobal('localStorage', store);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps the disk write when the cloud push fails', async () => {
    const box = createMemoryCloudBox();
    const cloud = createMemoryCloudProvider({ box });
    const sync = new CloudSync(cloud);
    expect(saveProfile({ ...createProfile('Вася', 10, 'minecraft', 4), xp: 33 })).toBe(true);
    box.online = false;
    const local = loadData();
    const clouded = await sync.notifyLocalSave(local);
    expect(clouded.queued).toBe(true);
    expect(JSON.parse(store.getItem(STORAGE_KEY)!).profile.xp).toBe(33);
    expect(JSON.parse(store.getItem(STORAGE_KEY)!).saveRev).toBe(local.saveRev);
  });
});

describe('force push', () => {
  it('overwrites a newer cloud on reset or restore', async () => {
    const box = createMemoryCloudBox();
    const cloud = createMemoryCloudProvider({ box });
    await cloud.push(hero({ profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 80 }, saveRev: 9 }), 9);
    const sync = new CloudSync(cloud);
    const reset = emptyStored();
    const ordinary = await sync.notifyLocalSave({ ...reset, saveRev: 0 });
    expect(ordinary.action).toBe('adopt');
    const pulledAfterStale = await cloud.pull();
    expect(pulledAfterStale?.state.profile?.xp).toBe(80);

    const forced = await sync.forcePush({ ...reset, saveRev: 0 });
    expect(forced.action).toBe('push');
    const pulled = await cloud.pull();
    expect(pulled?.state.profile).toBeNull();
    expect(pulled?.saveRev).toBe(0);
  });
});

describe('409 conflict is reconciled, not overwritten', () => {
  it('adopts the cloud snapshot when push reports stale', async () => {
    const box = createMemoryCloudBox();
    const cloud = createMemoryCloudProvider({ box });
    await cloud.push(hero({ profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 50 }, saveRev: 8 }), 8);
    const sync = new CloudSync(cloud);
    const result = await sync.notifyLocalSave(hero({
      profile: { ...createProfile('Вася', 10, 'minecraft', 4), xp: 3 },
      saveRev: 2,
    }));
    expect(result.action).toBe('adopt');
    expect(result.state.profile?.xp).toBe(50);
    expect(result.state.saveRev).toBe(8);
    const pulled = await cloud.pull();
    expect(pulled?.state.profile?.xp).toBe(50);
  });
});
