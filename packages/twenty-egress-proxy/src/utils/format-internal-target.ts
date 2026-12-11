import { isIPv6 } from 'node:net';

// URL shortens IPv6 addresses, so a listed address and a requested one only match in that same spelling.
const shortenIpv6Address = (hostname: string): string => {
  const url = `http://[${hostname}]`;

  return isIPv6(hostname) && URL.canParse(url)
    ? new URL(url).hostname.slice(1, -1)
    : hostname;
};

export const formatInternalTarget = ({
  hostname,
  port,
}: {
  hostname: string;
  port: number;
}): string => `${shortenIpv6Address(hostname)}:${port}`;
