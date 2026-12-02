import { isDefined } from 'twenty-shared/utils';

// CONNECT targets are host:port, with IPv6 hosts in brackets.
export const parseConnectTarget = (
  target: string | undefined,
): { host: string; port: number } | null => {
  if (!isDefined(target)) {
    return null;
  }

  const portSeparatorIndex = target.lastIndexOf(':');

  if (portSeparatorIndex <= 0) {
    return null;
  }

  const host = target.slice(0, portSeparatorIndex);
  const port = Number(target.slice(portSeparatorIndex + 1));

  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    return null;
  }

  if (host.includes(':') && !(host.startsWith('[') && host.endsWith(']'))) {
    return null;
  }

  return { host, port };
};
