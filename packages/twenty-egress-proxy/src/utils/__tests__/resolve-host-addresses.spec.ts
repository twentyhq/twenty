import { describe, expect, it } from 'vitest';

import { resolveHostAddresses } from '../resolve-host-addresses';

describe('resolveHostAddresses', () => {
  it.each(['203.0.113.10', '2001:db8::1'])(
    'returns the IP address %s as is, without a DNS query',
    async (address) => {
      expect(await resolveHostAddresses(address)).toEqual([address]);
    },
  );
});
