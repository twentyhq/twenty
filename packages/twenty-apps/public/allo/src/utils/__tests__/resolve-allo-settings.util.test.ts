import { describe, expect, it } from 'vitest';

import { resolveAlloSettings } from 'src/utils/resolve-allo-settings.util';

describe('resolveAlloSettings', () => {
  it('reads the stored values', () => {
    expect(
      resolveAlloSettings({
        ALLO_CONTACT_CREATION_POLICY: 'NONE',
        ALLO_NAME_MATCHING_ENABLED: 'false',
      }),
    ).toEqual({ contactCreationPolicy: 'NONE', isNameMatchingEnabled: false });
  });

  it.each([undefined, '', 'UNKNOWN'])(
    'falls back to outbound calls and name matching when %j is stored',
    (storedValue) => {
      expect(
        resolveAlloSettings({
          ALLO_CONTACT_CREATION_POLICY: storedValue,
          ALLO_NAME_MATCHING_ENABLED: storedValue,
        }),
      ).toEqual({
        contactCreationPolicy: 'OUTBOUND',
        isNameMatchingEnabled: true,
      });
    },
  );
});
