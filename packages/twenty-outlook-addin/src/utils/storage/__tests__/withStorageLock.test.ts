import { afterEach, describe, expect, it, vi } from 'vitest';

import { withStorageLock } from '../withStorageLock';

describe('withStorageLock', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('runs the update under the lock named after the storage key', async () => {
    const request = vi.fn((_name: string, callback: () => Promise<void>) =>
      callback(),
    );
    const update = vi.fn().mockResolvedValue(undefined);

    vi.stubGlobal('navigator', { locks: { request } });

    await withStorageLock({ storageKey: 'clients', update });

    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith('clients', update);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('runs the update directly where Web Locks are missing', async () => {
    const update = vi.fn().mockResolvedValue(undefined);

    vi.stubGlobal('navigator', {});

    await withStorageLock({ storageKey: 'clients', update });

    expect(update).toHaveBeenCalledTimes(1);
  });
});
