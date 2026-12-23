import { describe, expect, it } from 'vitest';

import { parseAlloSettings } from 'src/front-components/utils/parse-allo-settings.util';

describe('parseAlloSettings', () => {
  it('reads the stored values', () => {
    expect(
      parseAlloSettings([
        { key: 'ALLO_CONTACT_CREATION_POLICY', value: 'NONE' },
        { key: 'ALLO_NAME_MATCHING_ENABLED', value: 'false' },
      ]),
    ).toEqual({ contactCreationPolicy: 'NONE', isNameMatchingEnabled: false });
  });

  it('shows what the call sync falls back to when nothing valid is stored', () => {
    expect(
      parseAlloSettings([{ key: 'ALLO_CONTACT_CREATION_POLICY', value: '' }]),
    ).toEqual({
      contactCreationPolicy: 'OUTBOUND',
      isNameMatchingEnabled: true,
    });
  });
});
