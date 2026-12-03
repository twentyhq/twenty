import * as idb from 'idb-keyval';
import { isDefined } from 'twenty-shared/utils';

import { type JotaiSyncStorage } from '@/ui/utilities/state/jotai/types/JotaiSyncStorage';
import { isIndexedDbAvailable } from '@/ui/utilities/state/jotai/utils/isIndexedDbAvailable';
import { logError } from '~/utils/logError';

const INDEXED_DB_STORE_NAME = 'keyval';

type CrossTabMessage<ValueType> =
  | { type: 'set'; key: string; value: ValueType }
  | { type: 'remove'; key: string };

type CrossTabSubscriber<ValueType> = {
  callback: (value: ValueType) => void;
  initialValue: ValueType;
};

type IndexedDbBackedJotaiStorage<ValueType> = {
  storage: JotaiSyncStorage<ValueType>;
  hydrate: () => Promise<void>;
  clear: () => Promise<void>;
};

const createIndexedDbStore = (cacheName: string): idb.UseStore | undefined => {
  if (!isIndexedDbAvailable()) {
    return undefined;
  }

  return idb.createStore(`twenty-front-${cacheName}`, INDEXED_DB_STORE_NAME);
};

const createCrossTabChannel = (cacheName: string): BroadcastChannel | null => {
  if (typeof BroadcastChannel === 'undefined') {
    return null;
  }

  try {
    return new BroadcastChannel(`twenty-front-${cacheName}-sync`);
  } catch (error) {
    logError(error);
    return null;
  }
};

export const createIndexedDbBackedJotaiStorage = <ValueType>(
  cacheName: string,
  {
    getStorageKey = (key) => key,
  }: { getStorageKey?: (key: string) => string } = {},
): IndexedDbBackedJotaiStorage<ValueType> => {
  const memoryMap = new Map<string, ValueType>();
  const idbStore = createIndexedDbStore(cacheName);
  const broadcastChannel = createCrossTabChannel(cacheName);
  const subscribers = new Map<string, Set<CrossTabSubscriber<ValueType>>>();
  let isHydrated = false;

  const persist = (operation: Promise<unknown>): void => {
    void operation.catch(logError);
  };

  if (broadcastChannel !== null) {
    broadcastChannel.onmessage = (
      event: MessageEvent<
        CrossTabMessage<ValueType>[] | CrossTabMessage<ValueType>
      >,
    ) => {
      const messages = Array.isArray(event.data) ? event.data : [event.data];

      for (const message of messages) {
        if (message.type === 'set') {
          memoryMap.set(message.key, message.value);
        } else {
          memoryMap.delete(message.key);
        }
      }

      for (const message of messages) {
        const keySubscribers = subscribers.get(message.key);

        if (!isDefined(keySubscribers)) {
          continue;
        }

        for (const subscriber of keySubscribers) {
          subscriber.callback(
            message.type === 'set' ? message.value : subscriber.initialValue,
          );
        }
      }
    };
  }

  let pendingMessages: CrossTabMessage<ValueType>[] = [];

  const flushPendingMessages = (): void => {
    const messages = pendingMessages;

    pendingMessages = [];

    try {
      broadcastChannel?.postMessage(messages);
    } catch (error) {
      logError(error);
    }
  };

  const broadcast = (message: CrossTabMessage<ValueType>): void => {
    if (!isDefined(broadcastChannel)) {
      return;
    }

    if (pendingMessages.length === 0) {
      queueMicrotask(flushPendingMessages);
    }

    pendingMessages.push(message);
  };

  const storage: JotaiSyncStorage<ValueType> = {
    getItem: (atomKey, initialValue) => {
      const key = getStorageKey(atomKey);

      return memoryMap.has(key)
        ? (memoryMap.get(key) as ValueType)
        : initialValue;
    },
    setItem: (atomKey, newValue) => {
      const key = getStorageKey(atomKey);

      memoryMap.set(key, newValue);
      broadcast({ type: 'set', key, value: newValue });

      if (isDefined(idbStore)) {
        persist(idb.set(key, newValue, idbStore));
      }
    },
    removeItem: (atomKey) => {
      const key = getStorageKey(atomKey);

      memoryMap.delete(key);
      broadcast({ type: 'remove', key });

      if (isDefined(idbStore)) {
        persist(idb.del(key, idbStore));
      }
    },
    subscribe: (atomKey, callback, initialValue) => {
      const key = getStorageKey(atomKey);

      const keySubscribers = subscribers.get(key) ?? new Set();
      const subscriber: CrossTabSubscriber<ValueType> = {
        callback,
        initialValue,
      };
      keySubscribers.add(subscriber);
      subscribers.set(key, keySubscribers);

      return () => {
        keySubscribers.delete(subscriber);

        if (keySubscribers.size === 0) {
          subscribers.delete(key);
        }
      };
    },
  };

  const hydrate = async (): Promise<void> => {
    if (isHydrated || !isDefined(idbStore)) {
      isHydrated = true;
      return;
    }

    try {
      const persistedEntries = await idb.entries<string, ValueType>(idbStore);

      for (const [key, value] of persistedEntries) {
        if (getStorageKey(key) === key) {
          memoryMap.set(key, value);
        } else {
          persist(idb.del(key, idbStore));
        }
      }
    } catch (error) {
      logError(error);
    }

    isHydrated = true;
  };

  const clear = async (): Promise<void> => {
    memoryMap.clear();

    if (!isDefined(idbStore)) {
      return;
    }

    try {
      await idb.clear(idbStore);
    } catch (error) {
      logError(error);
    }
  };

  return { storage, hydrate, clear };
};
