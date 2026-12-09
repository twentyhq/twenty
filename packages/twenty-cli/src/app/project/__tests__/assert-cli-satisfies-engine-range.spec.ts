import { describe, expect, it } from 'vitest';

import { assertCliSatisfiesEngineRange } from '@/app/project/assert-cli-satisfies-engine-range';

describe('assertCliSatisfiesEngineRange', () => {
  it.each([
    ['2.70.0', '>=2.67.0'],
    ['2.73.0-canary.1', '>=2.67.0'],
    ['2.63.0', null],
    ['2.63.0', 'latest'],
  ])('accepts twenty %s for engines.twenty %j', (cliVersion, engineRange) => {
    expect(() =>
      assertCliSatisfiesEngineRange({ cliVersion, engineRange }),
    ).not.toThrow();
  });

  it('rejects a CLI below engines.twenty', () => {
    expect(() =>
      assertCliSatisfiesEngineRange({
        cliVersion: '2.63.0',
        engineRange: '>=2.67.0',
      }),
    ).toThrow(
      expect.objectContaining({
        code: 'CLI_VERSION_UNSUPPORTED',
        details: { cliVersion: '2.63.0', engineRange: '>=2.67.0' },
      }),
    );
  });
});
