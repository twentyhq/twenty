import { OUTBOUND_HOST_MATCH_CASES } from 'twenty-shared/testing';
import { describe, expect, it } from 'vitest';

import { isOutboundHostAllowed } from '../is-outbound-host-allowed';

describe('isOutboundHostAllowed', () => {
  it.each(OUTBOUND_HOST_MATCH_CASES)(
    'returns $isAllowed for $host against $allowedOutboundHosts',
    ({ host, allowedOutboundHosts, isAllowed }) => {
      expect(isOutboundHostAllowed({ host, allowedOutboundHosts })).toBe(
        isAllowed,
      );
    },
  );
});
