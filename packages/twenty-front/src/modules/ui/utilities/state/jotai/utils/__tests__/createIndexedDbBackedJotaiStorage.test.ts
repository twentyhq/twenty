import { clear, createStore, del, entries, set } from 'idb-keyval';
import { BroadcastChannel as NodeBroadcastChannel } from 'worker_threads';

import { createIndexedDbBackedJotaiStorage } from '@/ui/utilities/state/jotai/utils/createIndexedDbBackedJotaiStorage';
import { isIndexedDbAvailable } from '@/ui/utilities/state/jotai/utils/isIndexedDbAvailable';
import { logError } from '~/utils/logError';

jest.mock('idb-keyval', () => ({
  createStore: jest.fn(() => ({ store: 'mock' })),
  set: jest.fn(() => Promise.resolve()),
  del: jest.fn(() => Promise.resolve()),
  clear: jest.fn(() => Promise.resolve()),
  entries: jest.fn(() => Promise.resolve([])),
}));
jest.mock('@/ui/utilities/state/jotai/utils/isIndexedDbAvailable');
jest.mock('~/utils/logError');

const mockedSet = jest.mocked(set);
const mockedDel = jest.mocked(del);
const mockedClear = jest.mocked(clear);
const mockedEntries = jest.mocked(entries);
const mockedCreateStore = jest.mocked(createStore);
const mockedIsIndexedDbAvailable = jest.mocked(isIndexedDbAvailable);
const mockedLogError = jest.mocked(logError);

const flushMicrotasks = () => new Promise((resolve) => setTimeout(resolve, 0));

type Item = { value: number };

const INITIAL: Item = { value: 0 };

describe('createIndexedDbBackedJotaiStorage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    mockedIsIndexedDbAvailable.mockReturnValue(true);
    mockedEntries.mockResolvedValue([]);
  });

  it('should use a database namespaced to the cache name', () => {
    createIndexedDbBackedJotaiStorage<Item>('metadata-store');

    expect(mockedCreateStore).toHaveBeenCalledWith(
      'twenty-front-metadata-store',
      'keyval',
    );
  });

  it('should read synchronously from the in-memory map', () => {
    const { storage } = createIndexedDbBackedJotaiStorage<Item>('test');

    expect(storage.getItem('k', INITIAL)).toBe(INITIAL);

    storage.setItem('k', { value: 1 });

    expect(storage.getItem('k', INITIAL)).toEqual({ value: 1 });
  });

  it('should distinguish a stored undefined value from a missing key', () => {
    const { storage } = createIndexedDbBackedJotaiStorage<number | undefined>(
      'test',
    );

    expect(storage.getItem('k', 0)).toBe(0);

    storage.setItem('k', undefined);

    expect(storage.getItem('k', 0)).toBeUndefined();
  });

  it('should write through to IndexedDB on set', () => {
    const { storage } = createIndexedDbBackedJotaiStorage<Item>('test');

    storage.setItem('k', { value: 2 });

    expect(mockedSet).toHaveBeenCalledWith(
      'k',
      { value: 2 },
      expect.anything(),
    );
  });

  it('should hydrate the in-memory map from IndexedDB', async () => {
    mockedEntries.mockResolvedValue([['k', { value: 7 }]]);

    const { storage, hydrate } =
      createIndexedDbBackedJotaiStorage<Item>('test');

    await hydrate();

    expect(storage.getItem('k', INITIAL)).toEqual({ value: 7 });
  });

  it('should read and write under the mapped storage key and drop persisted keys it no longer maps to', async () => {
    mockedEntries.mockResolvedValue([
      ['k__v1', { value: 1 }],
      ['k__v2', { value: 2 }],
    ]);

    const { storage, hydrate } = createIndexedDbBackedJotaiStorage<Item>(
      'test',
      { getStorageKey: (key) => (key.endsWith('__v2') ? key : `${key}__v2`) },
    );

    await hydrate();

    expect(storage.getItem('k', INITIAL)).toEqual({ value: 2 });
    expect(mockedDel).toHaveBeenCalledWith('k__v1', expect.anything());

    storage.setItem('k', { value: 3 });

    expect(mockedSet).toHaveBeenCalledWith(
      'k__v2',
      { value: 3 },
      expect.anything(),
    );
  });

  it('should delete from the map and IndexedDB on removeItem', () => {
    const { storage } = createIndexedDbBackedJotaiStorage<Item>('test');

    storage.setItem('k', { value: 1 });
    storage.removeItem('k');

    expect(storage.getItem('k', INITIAL)).toBe(INITIAL);
    expect(mockedDel).toHaveBeenCalledWith('k', expect.anything());
  });

  it('should clear the map and IndexedDB', async () => {
    const { storage, clear: clearStorage } =
      createIndexedDbBackedJotaiStorage<Item>('test');

    storage.setItem('k', { value: 1 });
    await clearStorage();

    expect(storage.getItem('k', INITIAL)).toBe(INITIAL);
    expect(mockedClear).toHaveBeenCalled();
  });

  it('should register and unregister cross-tab subscribers cleanly', () => {
    const { storage } = createIndexedDbBackedJotaiStorage<Item>('test');

    const callback = jest.fn();
    const unsubscribe = storage.subscribe?.('k', callback, INITIAL);

    expect(typeof unsubscribe).toBe('function');
    expect(() => unsubscribe?.()).not.toThrow();
  });

  it('should keep the value in memory and log when a persist fails', async () => {
    mockedSet.mockRejectedValueOnce(new Error('write failed'));

    const { storage } = createIndexedDbBackedJotaiStorage<Item>('test');

    expect(() => storage.setItem('k', { value: 1 })).not.toThrow();
    expect(storage.getItem('k', INITIAL)).toEqual({ value: 1 });

    await flushMicrotasks();

    expect(mockedLogError).toHaveBeenCalled();
  });

  describe('across tabs', () => {
    class UnrefBroadcastChannel extends NodeBroadcastChannel {
      constructor(name: string) {
        super(name);
        this.unref();
      }
    }

    beforeAll(() => {
      Object.defineProperty(globalThis, 'BroadcastChannel', {
        value: UnrefBroadcastChannel,
        configurable: true,
        writable: true,
      });
    });

    afterAll(() => {
      Reflect.deleteProperty(globalThis, 'BroadcastChannel');
    });

    it('should deliver the writes of one synchronous run to other tabs together', async () => {
      const { storage: senderStorage } =
        createIndexedDbBackedJotaiStorage<Item>('cross-tab');
      const { storage: receiverStorage } =
        createIndexedDbBackedJotaiStorage<Item>('cross-tab');

      const secondValueSeenByFirstSubscriber = new Promise<Item>((resolve) => {
        receiverStorage.subscribe?.(
          'first',
          () => resolve(receiverStorage.getItem('second', INITIAL)),
          INITIAL,
        );
      });

      senderStorage.setItem('first', { value: 1 });
      senderStorage.setItem('second', { value: 2 });

      await expect(secondValueSeenByFirstSubscriber).resolves.toEqual({
        value: 2,
      });
    });
  });

  describe('when IndexedDB is unavailable', () => {
    beforeEach(() => {
      mockedIsIndexedDbAvailable.mockReturnValue(false);
    });

    it('should keep values in memory only, without persisting anywhere', () => {
      const { storage } = createIndexedDbBackedJotaiStorage<Item>('test');

      storage.setItem('k', { value: 5 });

      expect(storage.getItem('k', INITIAL)).toEqual({ value: 5 });
      expect(mockedCreateStore).not.toHaveBeenCalled();
      expect(mockedSet).not.toHaveBeenCalled();
      expect(localStorage.getItem('k')).toBeNull();
    });
  });
});
