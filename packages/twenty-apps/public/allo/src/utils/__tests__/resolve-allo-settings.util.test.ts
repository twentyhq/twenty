import { describe, expect, it } from 'vitest';

import { resolveAlloSettings } from 'src/utils/resolve-allo-settings.util';

describe('resolveAlloSettings', () => {
  it.each(['OUTBOUND_AND_INBOUND', 'OUTBOUND', 'NONE'])(
    'reads the stored values with the %s policy',
    (storedPolicy) => {
      expect(
        resolveAlloSettings({
          ALLO_CONTACT_CREATION_POLICY: storedPolicy,
          ALLO_NAME_MATCHING_ENABLED: 'false',
        }),
      ).toEqual({
        contactCreationPolicy: storedPolicy,
        isNameMatchingEnabled: false,
      });
    },
  );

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
