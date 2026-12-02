import { describe, expect, it } from 'vitest';

import { readEncryptedItem, writeEncryptedItem } from '../encryptedStorage';

describe('encryptedStorage', () => {
  it('reads back what it wrote without storing it in clear text', async () => {
    await writeEncryptedItem({
      storageKey: 'item',
      value: { refreshToken: 'secret-refresh-token' },
    });

    expect(localStorage.getItem('item')).not.toContain('secret-refresh-token');
    await expect(readEncryptedItem('item')).resolves.toEqual({
      refreshToken: 'secret-refresh-token',
    });
  });

  it('reads a missing, clear-text or tampered value as absent', async () => {
    await expect(readEncryptedItem('missing')).resolves.toBeNull();

    localStorage.setItem('clear', JSON.stringify({ refreshToken: 'old' }));
    await expect(readEncryptedItem('clear')).resolves.toBeNull();

    await writeEncryptedItem({ storageKey: 'tampered', value: 'value' });
    const [iv] = localStorage.getItem('tampered')?.split('.') ?? [];

    localStorage.setItem('tampered', `${iv}.${btoa('forged')}`);
    await expect(readEncryptedItem('tampered')).resolves.toBeNull();
  });
});
