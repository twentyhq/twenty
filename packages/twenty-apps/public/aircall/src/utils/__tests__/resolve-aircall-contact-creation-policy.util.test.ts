import { describe, expect, it, vi } from 'vitest';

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

  it.each([
    { storedPolicy: undefined, warningCount: 0 },
    { storedPolicy: '', warningCount: 0 },
    { storedPolicy: 'UNKNOWN', warningCount: 1 },
  ])(
    'falls back to outgoing calls when $storedPolicy is stored, with $warningCount warnings',
    ({ storedPolicy, warningCount }) => {
      const warn = vi.spyOn(console, 'warn').mockReturnValue(undefined);

      expect(resolveAircallContactCreationPolicy(storedPolicy)).toBe(
        'OUTBOUND',
      );
      expect(warn).toHaveBeenCalledTimes(warningCount);
      warn.mockRestore();
    },
  );
});
