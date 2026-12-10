import { normalizeOutboundHost } from './normalize-outbound-host';

const WILDCARD_SUBDOMAIN_PREFIX = '*.';

export const isOutboundHostAllowed = ({
  host,
  allowedOutboundHosts,
}: {
  host: string;
  allowedOutboundHosts: string[];
}): boolean => {
  const normalizedHost = normalizeOutboundHost(host);

  return allowedOutboundHosts.some((pattern) =>
    pattern.startsWith(WILDCARD_SUBDOMAIN_PREFIX)
      ? normalizedHost.endsWith(
          pattern.slice(WILDCARD_SUBDOMAIN_PREFIX.length - 1),
        )
      : normalizedHost === pattern,
  );
};
