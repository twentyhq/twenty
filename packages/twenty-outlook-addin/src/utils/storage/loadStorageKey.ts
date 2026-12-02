import { STORAGE_KEY_DATABASE } from '../../constants/STORAGE_KEY_DATABASE';

const openDatabase = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(STORAGE_KEY_DATABASE.name, 1);

    request.onupgradeneeded = () =>
      request.result.createObjectStore(STORAGE_KEY_DATABASE.storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const readStoredKey = (database: IDBDatabase) =>
  new Promise<CryptoKey | null>((resolve, reject) => {
    const request = database
      .transaction(STORAGE_KEY_DATABASE.storeName)
      .objectStore(STORAGE_KEY_DATABASE.storeName)
      .get(STORAGE_KEY_DATABASE.keyName);

    request.onsuccess = () =>
      resolve(request.result instanceof CryptoKey ? request.result : null);
    request.onerror = () => reject(request.error);
  });

// Settles once the transaction commits, so a key is used only after it is stored
const addKey = (database: IDBDatabase, key: CryptoKey) =>
  new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(
      STORAGE_KEY_DATABASE.storeName,
      'readwrite',
    );

    transaction
      .objectStore(STORAGE_KEY_DATABASE.storeName)
      .add(key, STORAGE_KEY_DATABASE.keyName);
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });

// The key cannot be exported, so a copy of local storage alone cannot be decrypted
export const loadStorageKey = async (): Promise<CryptoKey> => {
  const database = await openDatabase();

  try {
    const storedKey = await readStoredKey(database);

    if (storedKey !== null) {
      return storedKey;
    }

    const key = await crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    );

    try {
      await addKey(database, key);

      return key;
    } catch (error) {
      // Another pane stored its key first, and that one is kept
      const winningKey = await readStoredKey(database);

      if (winningKey === null) {
        throw error;
      }

      return winningKey;
    }
  } finally {
    database.close();
  }
};
