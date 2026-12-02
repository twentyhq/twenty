import { afterEach, describe, expect, it, vi } from 'vitest';

import { STORAGE_KEY_DATABASE } from '../../../constants/STORAGE_KEY_DATABASE';
import { createFakeIndexedDb } from '../../../testing/createFakeIndexedDb';
import type * as LoadStorageKeyModule from '../loadStorageKey';

// The test setup replaces this module everywhere else
const { loadStorageKey } =
  await vi.importActual<typeof LoadStorageKeyModule>('../loadStorageKey');

const generateKey = () =>
  crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);

describe('loadStorageKey', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('creates a key that cannot be exported, then reuses it', async () => {
    const { indexedDb } = createFakeIndexedDb();

    vi.stubGlobal('indexedDB', indexedDb);

    const firstKey = await loadStorageKey();

    expect(firstKey.extractable).toBe(false);
    await expect(loadStorageKey()).resolves.toBe(firstKey);
  });

  it('keeps the key another pane stored first', async () => {
    const { indexedDb, stores } = createFakeIndexedDb();
    const winningKey = await generateKey();

    vi.stubGlobal('indexedDB', indexedDb);

    const originalGenerateKey = crypto.subtle.generateKey.bind(crypto.subtle);

    vi.spyOn(crypto.subtle, 'generateKey').mockImplementation(
      async (...args: Parameters<typeof originalGenerateKey>) => {
        stores
          .get(STORAGE_KEY_DATABASE.storeName)
          ?.set(STORAGE_KEY_DATABASE.keyName, winningKey);

        return originalGenerateKey(...args);
      },
    );

    await expect(loadStorageKey()).resolves.toBe(winningKey);
  });

  it('fails instead of using a key whose storage did not commit', async () => {
    vi.stubGlobal(
      'indexedDB',
      createFakeIndexedDb({ isCommitAborted: true }).indexedDb,
    );

    await expect(loadStorageKey()).rejects.toThrow('Commit failed');
  });
});
