import { BlockList } from 'net';

import { addIpv4SubnetWithEmbeddedIpv6Forms } from 'src/engine/core-modules/secure-http-client/utils/add-ipv4-subnet-with-embedded-ipv6-forms.util';
import { matchesIpRanges } from 'src/engine/core-modules/secure-http-client/utils/matches-ip-ranges.util';

// Cloud metadata services live here, so the internal host allowlist never opens this range.
const LINK_LOCAL_RANGES = new BlockList();

addIpv4SubnetWithEmbeddedIpv6Forms({
  blockList: LINK_LOCAL_RANGES,
  ipv4Address: '169.254.0.0',
  prefixLength: 16,
});
LINK_LOCAL_RANGES.addSubnet('fe80::', 10, 'ipv6');
LINK_LOCAL_RANGES.addSubnet('64:ff9b:1::', 48, 'ipv6');

export const isLinkLocalIp = (addr: string): boolean =>
  matchesIpRanges(LINK_LOCAL_RANGES, addr);
