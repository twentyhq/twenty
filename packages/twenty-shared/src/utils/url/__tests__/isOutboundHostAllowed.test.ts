import { OUTBOUND_HOST_MATCH_CASES } from '@/testing/constants/OutboundHostMatchCases';
import { isOutboundHostAllowed } from '@/utils/url/isOutboundHostAllowed';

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
