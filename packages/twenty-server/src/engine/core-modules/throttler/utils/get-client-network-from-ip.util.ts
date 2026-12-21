import { isIPv4, isIPv6, SocketAddress } from 'net';

import { isNonEmptyString } from '@sniptt/guards';

const IPV4_MAPPED_IPV6_PREFIX = '::ffff:';
const IPV6_HEXTET_COUNT = 8;
const IPV6_NETWORK_HEXTET_COUNT = 4;

export const getClientNetworkFromIp = (ip: string): string => {
  if (!isIPv6(ip)) {
    return ip;
  }

  const { address } = new SocketAddress({ address: ip, family: 'ipv6' });
  const mappedIpv4 = address.slice(IPV4_MAPPED_IPV6_PREFIX.length);

  if (address.startsWith(IPV4_MAPPED_IPV6_PREFIX) && isIPv4(mappedIpv4)) {
    return mappedIpv4;
  }

  const [leadingHextets, trailingHextets = []] = address
    .split('::')
    .map((hextets) => hextets.split(':').filter(isNonEmptyString));

  const networkHextets = [
    ...leadingHextets,
    ...Array<string>(
      IPV6_HEXTET_COUNT - leadingHextets.length - trailingHextets.length,
    ).fill('0'),
    ...trailingHextets,
  ].slice(0, IPV6_NETWORK_HEXTET_COUNT);

  return `${networkHextets.join(':')}::/64`;
};
