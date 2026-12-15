import { isNonEmptyString } from '@sniptt/guards';

export const extractBearerToken = (
  authorizationHeader: string | undefined,
): string | undefined => {
  if (!isNonEmptyString(authorizationHeader)) {
    return undefined;
  }

  const [scheme, token, ...extraParts] = authorizationHeader
    .trim()
    .split(/\s+/);

  if (scheme?.toLowerCase() !== 'bearer' || extraParts.length > 0) {
    return undefined;
  }

  return isNonEmptyString(token) ? token : undefined;
};
