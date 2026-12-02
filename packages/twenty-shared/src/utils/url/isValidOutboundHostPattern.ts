import { OUTBOUND_HOST_WILDCARD_PREFIX } from '@/constants/OutboundHostWildcardPrefix';
import { isValidHostname } from '@/utils/url/isValidHostname';

export const isValidOutboundHostPattern = (pattern: string): boolean => {
  const hostname = pattern.startsWith(OUTBOUND_HOST_WILDCARD_PREFIX)
    ? pattern.slice(OUTBOUND_HOST_WILDCARD_PREFIX.length)
    : pattern;

  return (
    hostname === hostname.toLowerCase() &&
    hostname.includes('.') &&
    isValidHostname(hostname, { allowLocalhost: false, allowIp: false })
  );
};
