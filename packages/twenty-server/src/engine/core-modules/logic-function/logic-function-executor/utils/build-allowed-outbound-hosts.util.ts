import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

// URL keeps the brackets of an IPv6 hostname; the guard compares hosts without them.
const stripIpv6Brackets = (hostname: string): string =>
  hostname.replace(/^\[|\]$/g, '');

const getHostnameOrNull = (url: string): string | null => {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
};

export const buildAllowedOutboundHosts = ({
  declaredAllowedOutboundHosts,
  twentyUrls,
  twentyHostnames = [],
}: {
  declaredAllowedOutboundHosts: string[] | null;
  twentyUrls: (string | null | undefined)[];
  twentyHostnames?: (string | null)[];
}): string[] | null => {
  if (!isDefined(declaredAllowedOutboundHosts)) {
    return null;
  }

  const allTwentyHostnames = [
    ...twentyUrls.filter(isNonEmptyString).map(getHostnameOrNull),
    ...twentyHostnames,
  ]
    .filter(isNonEmptyString)
    .map(stripIpv6Brackets);

  return [...new Set([...declaredAllowedOutboundHosts, ...allTwentyHostnames])];
};
