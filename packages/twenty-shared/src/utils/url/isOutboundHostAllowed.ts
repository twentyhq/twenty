import { OUTBOUND_HOST_WILDCARD_PREFIX } from '@/constants/OutboundHostWildcardPrefix';

export const isOutboundHostAllowed = ({
  host,
  allowedOutboundHosts,
}: {
  host: string;
  allowedOutboundHosts: string[];
}): boolean => {
  const lowerCaseHost = host.toLowerCase();
  const unbracketedHost =
    lowerCaseHost.startsWith('[') && lowerCaseHost.endsWith(']')
      ? lowerCaseHost.slice(1, -1)
      : lowerCaseHost;
  const normalizedHost = unbracketedHost.endsWith('.')
    ? unbracketedHost.slice(0, -1)
    : unbracketedHost;

  return allowedOutboundHosts.some((pattern) =>
    pattern.startsWith(OUTBOUND_HOST_WILDCARD_PREFIX)
      ? normalizedHost.endsWith(
          pattern.slice(OUTBOUND_HOST_WILDCARD_PREFIX.length - 1),
        )
      : normalizedHost === pattern,
  );
};
