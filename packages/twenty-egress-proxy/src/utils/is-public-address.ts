import { BlockList, isIP } from 'node:net';

const NON_PUBLIC_ADDRESSES = new BlockList();

for (const [network, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 3],
] as const) {
  NON_PUBLIC_ADDRESSES.addSubnet(network, prefix, 'ipv4');
}

for (const [network, prefix] of [
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['3fff::', 20],
] as const) {
  NON_PUBLIC_ADDRESSES.addSubnet(network, prefix, 'ipv6');
}

const GLOBAL_UNICAST_IPV6_ADDRESSES = new BlockList();

GLOBAL_UNICAST_IPV6_ADDRESSES.addSubnet('2000::', 3, 'ipv6');

export const isPublicAddress = (address: string): boolean => {
  switch (isIP(address)) {
    case 4:
      return !NON_PUBLIC_ADDRESSES.check(address, 'ipv4');
    case 6:
      return (
        GLOBAL_UNICAST_IPV6_ADDRESSES.check(address, 'ipv6') &&
        !NON_PUBLIC_ADDRESSES.check(address, 'ipv6')
      );
    default:
      return false;
  }
};
