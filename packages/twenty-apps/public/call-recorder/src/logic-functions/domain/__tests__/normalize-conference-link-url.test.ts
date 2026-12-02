import { describe, expect, it } from 'vitest';

import { normalizeConferenceLinkUrl } from 'src/logic-functions/domain/normalize-conference-link-url.util';

describe('normalizeConferenceLinkUrl', () => {
  it.each([undefined, 42, '', '   ', 'https://', 'https://#fragment'])(
    'returns undefined for %j',
    (conferenceLinkUrl) => {
      expect(
        normalizeConferenceLinkUrl({ conferenceLinkUrl: conferenceLinkUrl }),
      ).toBeUndefined();
    },
  );
});
