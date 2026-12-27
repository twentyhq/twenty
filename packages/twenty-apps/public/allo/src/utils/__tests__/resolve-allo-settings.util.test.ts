import { describe, expect, it, vi } from 'vitest';

import { resolveAlloSettings } from 'src/utils/resolve-allo-settings.util';

describe('resolveAlloSettings', () => {
  it.each(['OUTBOUND_AND_INBOUND', 'OUTBOUND', 'NONE'])(
    'reads the stored values with the %s policy',
    (storedPolicy) => {
      expect(
        resolveAlloSettings({
          ALLO_CONTACT_CREATION_POLICY: storedPolicy,
          ALLO_NAME_MATCHING_ENABLED: 'false',
          ALLO_CONTACT_SYNC_ENABLED: 'true',
        }),
      ).toEqual({
        contactCreationPolicy: storedPolicy,
        isNameMatchingEnabled: false,
        isContactSyncEnabled: true,
      });
    },
  );

  it.each([undefined, '', 'UNKNOWN'])(
    'falls back to outbound calls, name matching and no contact sync when %j is stored',
    (storedValue) => {
      expect(
        resolveAlloSettings({
          ALLO_CONTACT_CREATION_POLICY: storedValue,
          ALLO_NAME_MATCHING_ENABLED: storedValue,
          ALLO_CONTACT_SYNC_ENABLED: storedValue,
        }),
      ).toEqual({
        contactCreationPolicy: 'OUTBOUND',
        isNameMatchingEnabled: true,
        isContactSyncEnabled: false,
      });
    },
  );

  it('warns about a stored policy it does not know', () => {
    const warn = vi.spyOn(console, 'warn').mockReturnValue(undefined);

    resolveAlloSettings({ ALLO_CONTACT_CREATION_POLICY: 'UNKNOWN' });

    expect(warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('UNKNOWN'),
    );
    warn.mockRestore();
  });
});
