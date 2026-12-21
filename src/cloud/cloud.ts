import { asSaveRev, emptyStored, type StoredData } from '../store';

export const CLOUD_PROVIDER_IDS = ['yandex'] as const;
export type CloudProviderKind = (typeof CLOUD_PROVIDER_IDS)[number];

export type CloudSnapshot = {
  state: StoredData;
  saveRev: number;
};

export type CloudPushOpts = { force?: boolean };

export interface CloudProvider {
  readonly id: string;
  readonly name: string;
  pull(): Promise<CloudSnapshot | null>;
  push(state: StoredData, saveRev: number, opts?: CloudPushOpts): Promise<void>;
}

export class CloudNetworkError extends Error {
  constructor(message = 'cloud network') {
    super(message);
    this.name = 'CloudNetworkError';
  }
}

export class CloudStaleError extends Error {
  constructor(message = 'cloud save is newer') {
    super(message);
    this.name = 'CloudStaleError';
  }
}

export type CloudRevPick = 'local' | 'cloud' | 'equal';

export function pickNewerRev(localRev: number, cloudRev: number): CloudRevPick {
  if (cloudRev > localRev) return 'cloud';
  if (localRev > cloudRev) return 'local';
  return 'equal';
}

export type CloudAction = 'none' | 'adopt' | 'push' | 'queued' | 'stale';

export type CloudSyncResult = {
  state: StoredData;
  action: CloudAction;
  queued: boolean;
};

function cloneStored(data: StoredData): StoredData {
  return JSON.parse(JSON.stringify(data)) as StoredData;
}

function asNetworkError(error: unknown): boolean {
  return error instanceof CloudNetworkError || (error instanceof Error && error.name === 'CloudNetworkError');
}

function asStaleError(error: unknown): boolean {
  return error instanceof CloudStaleError || (error instanceof Error && error.name === 'CloudStaleError');
}

export function snapshotRev(snap: CloudSnapshot | null): number {
  if (!snap) return 0;
  const fromField = asSaveRev(snap.saveRev);
  const fromState = asSaveRev(snap.state?.saveRev);
  return Math.max(fromField, fromState);
}

export function adoptSnapshot(snap: CloudSnapshot): StoredData {
  const state = snap.state && typeof snap.state === 'object' ? snap.state : emptyStored();
  const saveRev = snapshotRev({ state, saveRev: snap.saveRev });
  return {
    profile: state.profile ?? null,
    testResults: Array.isArray(state.testResults) ? state.testResults : [],
    saveRev,
  };
}

export type MemoryCloudBox = {
  snap: CloudSnapshot | null;
  online: boolean;
};

export function createMemoryCloudBox(snap: CloudSnapshot | null = null): MemoryCloudBox {
  return { snap, online: true };
}

export function createMemoryCloudProvider(opts: {
  id?: string;
  name?: string;
  box?: MemoryCloudBox;
} = {}): CloudProvider & { box: MemoryCloudBox } {
  const box = opts.box ?? createMemoryCloudBox();
  const id = opts.id ?? 'memory';
  const name = opts.name ?? 'Memory';
  const guardOnline = (): void => {
    if (!box.online) throw new CloudNetworkError();
  };
  return {
    id,
    name,
    box,
    async pull() {
      guardOnline();
      return box.snap ? { state: cloneStored(box.snap.state), saveRev: box.snap.saveRev } : null;
    },
    async push(state, saveRev, pushOpts) {
      guardOnline();
      const nextRev = asSaveRev(saveRev);
      const diskRev = snapshotRev(box.snap);
      if (!pushOpts?.force && diskRev > nextRev) throw new CloudStaleError();
      const cloned = cloneStored({ ...state, saveRev: nextRev });
      box.snap = { state: cloned, saveRev: nextRev };
    },
  };
}

/**
 * Синхронизация одного сейва. Без провайдера все методы — no-op.
 * localStorage не трогает: запись на диск остаётся за вызывающим.
 */
export class CloudSync {
  private provider: CloudProvider | null;
  private pending: StoredData | null = null;

  constructor(provider: CloudProvider | null = null) {
    this.provider = provider;
  }

  getProvider(): CloudProvider | null {
    return this.provider;
  }

  hasPending(): boolean {
    return this.pending !== null;
  }

  async notifyLocalSave(state: StoredData, opts?: CloudPushOpts): Promise<CloudSyncResult> {
    if (!this.provider) return { state, action: 'none', queued: false };
    this.pending = cloneStored(state);
    return this.pushPending(opts);
  }

  async forcePush(state: StoredData): Promise<CloudSyncResult> {
    return this.notifyLocalSave(state, { force: true });
  }

  async reconcile(local: StoredData): Promise<CloudSyncResult> {
    if (!this.provider) return { state: local, action: 'none', queued: false };
    let remote: CloudSnapshot | null;
    try {
      remote = await this.provider.pull();
    } catch (error) {
      if (asNetworkError(error) || asStaleError(error)) {
        return { state: local, action: 'none', queued: this.pending !== null };
      }
      return { state: local, action: 'none', queued: this.pending !== null };
    }
    if (!remote) {
      this.pending = cloneStored(local);
      return this.pushPending();
    }
    const remoteState = adoptSnapshot(remote);
    const pick = pickNewerRev(asSaveRev(local.saveRev), remoteState.saveRev);
    if (pick === 'cloud') {
      this.pending = null;
      return { state: remoteState, action: 'adopt', queued: false };
    }
    if (pick === 'local') {
      this.pending = cloneStored(local);
      return this.pushPending();
    }
    return { state: local, action: 'none', queued: this.pending !== null };
  }

  async switchProvider(next: CloudProvider | null, local: StoredData): Promise<CloudSyncResult> {
    this.pending = null;
    this.provider = next;
    if (!next) return { state: local, action: 'none', queued: false };
    return this.reconcile(local);
  }

  async flush(opts?: CloudPushOpts): Promise<CloudSyncResult> {
    if (!this.pending) return { state: emptyStored(), action: 'none', queued: false };
    return this.pushPending(opts);
  }

  private async pushPending(opts?: CloudPushOpts): Promise<CloudSyncResult> {
    if (!this.provider || !this.pending) {
      return { state: this.pending ?? emptyStored(), action: 'none', queued: false };
    }
    const pending = this.pending;
    try {
      await this.provider.push(pending, pending.saveRev, opts);
      this.pending = null;
      return { state: pending, action: 'push', queued: false };
    } catch (error) {
      if (asStaleError(error) && !opts?.force) {
        try {
          const remote = await this.provider.pull();
          if (remote) {
            const remoteState = adoptSnapshot(remote);
            this.pending = null;
            if (pickNewerRev(asSaveRev(pending.saveRev), remoteState.saveRev) === 'cloud') {
              return { state: remoteState, action: 'adopt', queued: false };
            }
            return { state: pending, action: 'stale', queued: false };
          }
        } catch (retryError) {
          if (asNetworkError(retryError) || asStaleError(retryError)) {
            return { state: pending, action: 'queued', queued: asNetworkError(retryError) };
          }
          return { state: pending, action: 'queued', queued: true };
        }
        this.pending = null;
        return { state: pending, action: 'stale', queued: false };
      }
      if (asStaleError(error)) {
        this.pending = null;
        return { state: pending, action: 'stale', queued: false };
      }
      return { state: pending, action: 'queued', queued: true };
    }
  }
}

export function createCloudSync(provider: CloudProvider | null = null): CloudSync {
  return new CloudSync(provider);
}
