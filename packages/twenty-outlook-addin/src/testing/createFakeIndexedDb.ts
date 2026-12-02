type FakeRequest = {
  result?: unknown;
  error?: DOMException | null;
  onsuccess?: () => void;
  onerror?: () => void;
  onupgradeneeded?: () => void;
};

// Only what loadStorageKey uses: one database, out-of-line keys, get and add
export const createFakeIndexedDb = ({
  isCommitAborted = false,
}: { isCommitAborted?: boolean } = {}) => {
  const stores = new Map<string, Map<string, unknown>>();

  const buildTransaction = (storeName: string) => {
    const transaction: {
      error: DOMException | null;
      oncomplete?: () => void;
      onabort?: () => void;
      objectStore: () => {
        get: (key: string) => FakeRequest;
        add: (value: unknown, key: string) => FakeRequest;
      };
    } = {
      error: null,
      objectStore: () => {
        const store = stores.get(storeName);

        if (store === undefined) {
          throw new DOMException('No such object store', 'NotFoundError');
        }

        return {
          get: (key) => {
            const request: FakeRequest = {};

            queueMicrotask(() => {
              request.result = store.get(key);
              request.onsuccess?.();
            });

            return request;
          },
          add: (value, key) => {
            const request: FakeRequest = {};

            queueMicrotask(() => {
              if (store.has(key)) {
                transaction.error = new DOMException(
                  'Key exists',
                  'ConstraintError',
                );
                transaction.onabort?.();

                return;
              }

              if (isCommitAborted) {
                transaction.error = new DOMException(
                  'Commit failed',
                  'AbortError',
                );
                transaction.onabort?.();

                return;
              }

              store.set(key, value);
              transaction.oncomplete?.();
            });

            return request;
          },
        };
      },
    };

    return transaction;
  };

  const database = {
    createObjectStore: (storeName: string) => stores.set(storeName, new Map()),
    transaction: (storeName: string) => buildTransaction(storeName),
    close: () => {},
  };

  return {
    stores,
    indexedDb: {
      open: () => {
        const request: FakeRequest = {};

        queueMicrotask(() => {
          request.result = database;

          // Real IndexedDB upgrades only a database opened for the first time
          if (stores.size === 0) {
            request.onupgradeneeded?.();
          }

          request.onsuccess?.();
        });

        return request;
      },
    },
  };
};
