import { isValidHostname } from '@/utils/url/isValidHostname';

const WILDCARD_SUBDOMAIN_PREFIX = '*.';

// An exact lowercase hostname, or `*.` followed by one to match its subdomains.
export const isValidOutboundHostPattern = (pattern: string): boolean => {
  const hostname = pattern.startsWith(WILDCARD_SUBDOMAIN_PREFIX)
    ? pattern.slice(WILDCARD_SUBDOMAIN_PREFIX.length)
    : pattern;

  return (
    hostname === hostname.toLowerCase() &&
    hostname.includes('.') &&
    isValidHostname(hostname, { allowLocalhost: false, allowIp: false })
  );
};
