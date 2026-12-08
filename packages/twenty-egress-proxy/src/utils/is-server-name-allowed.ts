import { isIP } from 'node:net';

import { isDefined } from 'twenty-shared/utils';

import { normalizeOutboundHost } from './normalize-outbound-host';

// TLS clients send no server name when connecting to an IP address.
export const isServerNameAllowed = ({
  serverName,
  hostname,
}: {
  serverName: string | null;
  hostname: string;
}): boolean =>
  isDefined(serverName)
    ? normalizeOutboundHost(serverName) === hostname
    : isIP(hostname) !== 0;
