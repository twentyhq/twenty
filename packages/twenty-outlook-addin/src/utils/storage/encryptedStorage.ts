import { isDefined } from 'twenty-shared/utils';

import { loadStorageKey } from './loadStorageKey';

const IV_LENGTH = 12;

let storageKeyPromise: Promise<CryptoKey> | null = null;

const getStorageKey = () =>
  (storageKeyPromise ??= loadStorageKey().catch((error: unknown) => {
    storageKeyPromise = null;

    throw error;
  }));

const toBase64 = (bytes: Uint8Array) =>
  btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));

const fromBase64 = (text: string) =>
  Uint8Array.from(atob(text), (character) => character.charCodeAt(0));

export const writeEncryptedItem = async ({
  storageKey,
  value,
}: {
  storageKey: string;
  value: unknown;
}) => {
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await getStorageKey(),
    new TextEncoder().encode(JSON.stringify(value)),
  );

  localStorage.setItem(
    storageKey,
    `${toBase64(iv)}.${toBase64(new Uint8Array(ciphertext))}`,
  );
};

// A value that cannot be decrypted, such as one written before encryption or under a lost key, reads as absent
export const readEncryptedItem = async (
  storageKey: string,
): Promise<unknown> => {
  const storedValue = localStorage.getItem(storageKey);
  const [encodedIv, encodedCiphertext] = storedValue?.split('.') ?? [];

  if (!isDefined(encodedIv) || !isDefined(encodedCiphertext)) {
    return null;
  }

  // Outside the try: a key that cannot load is an error, not a missing value
  const encryptionKey = await getStorageKey();

  try {
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64(encodedIv) },
      encryptionKey,
      fromBase64(encodedCiphertext),
    );

    return JSON.parse(new TextDecoder().decode(plaintext));
  } catch {
    return null;
  }
};
