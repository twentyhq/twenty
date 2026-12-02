import { OUTBOUND_HOST_WILDCARD_PREFIX } from '@/constants/OutboundHostWildcardPrefix';
import { normalizeOutboundHost } from '@/utils/url/normalizeOutboundHost';

export const isOutboundHostAllowed = ({
  host,
  allowedOutboundHosts,
}: {
  host: string;
  allowedOutboundHosts: string[];
}): boolean => {
  const normalizedHost = normalizeOutboundHost(host);

  return allowedOutboundHosts.some((pattern) =>
    pattern.startsWith(OUTBOUND_HOST_WILDCARD_PREFIX)
      ? normalizedHost.endsWith(
          pattern.slice(OUTBOUND_HOST_WILDCARD_PREFIX.length - 1),
        )
      : normalizedHost === pattern,
  );
};
