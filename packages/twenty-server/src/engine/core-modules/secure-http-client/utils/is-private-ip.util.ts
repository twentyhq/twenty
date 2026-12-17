import { BlockList } from 'net';

import { addIpv4SubnetWithEmbeddedIpv6Forms } from 'src/engine/core-modules/secure-http-client/utils/add-ipv4-subnet-with-embedded-ipv6-forms.util';
import { matchesIpRanges } from 'src/engine/core-modules/secure-http-client/utils/matches-ip-ranges.util';

const PRIVATE_RANGES = new BlockList();

const PRIVATE_IPV4_SUBNETS: [string, number][] = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
];

for (const [ipv4Address, prefixLength] of PRIVATE_IPV4_SUBNETS) {
  addIpv4SubnetWithEmbeddedIpv6Forms({
    blockList: PRIVATE_RANGES,
    ipv4Address,
    prefixLength,
  });
}

PRIVATE_RANGES.addSubnet('::1', 128, 'ipv6');
PRIVATE_RANGES.addSubnet('::', 128, 'ipv6');
PRIVATE_RANGES.addSubnet('fc00::', 7, 'ipv6');
PRIVATE_RANGES.addSubnet('fe80::', 10, 'ipv6');
PRIVATE_RANGES.addSubnet('64:ff9b:1::', 48, 'ipv6');
PRIVATE_RANGES.addSubnet('2001::', 32, 'ipv6');

export const isPrivateIp = (addr: string): boolean =>
  matchesIpRanges(PRIVATE_RANGES, addr);
