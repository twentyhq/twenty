import { describe, expect, it } from 'vitest';

import { resolveAircallContactCreationPolicy } from 'src/utils/resolve-aircall-contact-creation-policy.util';

describe('resolveAircallContactCreationPolicy', () => {
  it.each(['OUTBOUND_AND_INBOUND', 'OUTBOUND', 'NONE'])(
    'reads the stored %s policy',
    (storedPolicy) => {
      expect(resolveAircallContactCreationPolicy(storedPolicy)).toBe(
        storedPolicy,
      );
    },
  );

  it.each([undefined, '', 'UNKNOWN'])(
    'falls back to outgoing calls when %j is stored',
    (storedPolicy) => {
      expect(resolveAircallContactCreationPolicy(storedPolicy)).toBe(
        'OUTBOUND',
      );
    },
  );
});
