import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

const getHostnameOrNull = (url: string): string | null => {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
};

// The function always reaches Twenty itself, through the SDK, on top of what the app declares.
export const buildAllowedOutboundHosts = ({
  declaredAllowedOutboundHosts,
  twentyUrls,
}: {
  declaredAllowedOutboundHosts: string[] | null;
  twentyUrls: (string | null | undefined)[];
}): string[] | null => {
  if (!isDefined(declaredAllowedOutboundHosts)) {
    return null;
  }

  const twentyHostnames = twentyUrls
    .filter(isNonEmptyString)
    .map(getHostnameOrNull)
    .filter(isNonEmptyString);

  return [...new Set([...declaredAllowedOutboundHosts, ...twentyHostnames])];
};
