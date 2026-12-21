import { getClientNetworkFromIp } from 'src/engine/core-modules/throttler/utils/get-client-network-from-ip.util';

describe('getClientNetworkFromIp', () => {
  it.each([
    ['an IPv4 address as is', '203.0.113.7', '203.0.113.7'],
    ['a dotted IPv4-mapped address', '::ffff:203.0.113.7', '203.0.113.7'],
    ['a hexadecimal IPv4-mapped address', '::ffff:cb00:7107', '203.0.113.7'],
    ['a full IPv6 address', '2001:db8:1:2:3:4:5:6', '2001:db8:1:2::/64'],
    ['a compressed IPv6 address', '2001:db8::1', '2001:db8:0:0::/64'],
    [
      'an IPv6 address compressed after the network',
      '2001:db8:1:2::1',
      '2001:db8:1:2::/64',
    ],
    ['an uppercase IPv6 address', '2001:DB8:1:2::A', '2001:db8:1:2::/64'],
    ['an IPv6 address with a zone', 'fe80::1%en0', 'fe80:0:0:0::/64'],
    ['the IPv6 loopback', '::1', '0:0:0:0::/64'],
  ])('should return the network of %s', (_, ip, expectedNetwork) => {
    expect(getClientNetworkFromIp(ip)).toBe(expectedNetwork);
  });
});
