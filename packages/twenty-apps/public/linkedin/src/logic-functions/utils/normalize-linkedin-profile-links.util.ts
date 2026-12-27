import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_PROFILE_BASE_URL } from 'src/constants/linkedin-profile-base-url.constant';
import { type LinkedinProfileLinks } from 'src/logic-functions/types/linkedin-profile-links.type';
import { getLinkedinProfileIdentifier } from 'src/logic-functions/utils/get-linkedin-profile-identifier.util';

const LINKEDIN_PROFILE_URL_PATTERN =
  /^(?:[a-z][a-z0-9+.-]*:\/\/)?(?:[a-z0-9-]+\.)*linkedin\.com\/in\/([^/?#]+)/i;

// Twenty ignores the scheme, www, case, trailing slashes and fragment when it matches a link
const MATCHABLE_LINKEDIN_PROFILE_URL_PATTERN =
  /^(?:[a-z][a-z0-9+.-]*:\/\/)?(?:www\.)?linkedin\.com\/in\/[^/?#]+\/*(?:#.*)?$/i;

const RESERVED_URL_CHARACTER_PATTERN = /[/?#]/;

const normalizeUrl = <TUrl extends string | null | undefined>(
  url: TUrl,
): TUrl | string => {
  if (!isNonEmptyString(url)) {
    return url;
  }

  const typedIdentifier = LINKEDIN_PROFILE_URL_PATTERN.exec(url.trim())?.[1];
  const identifier = isNonEmptyString(typedIdentifier)
    ? getLinkedinProfileIdentifier(url)
    : null;

  if (
    !isNonEmptyString(identifier) ||
    RESERVED_URL_CHARACTER_PATTERN.test(identifier)
  ) {
    return url;
  }

  const isMatchableAsTyped =
    MATCHABLE_LINKEDIN_PROFILE_URL_PATTERN.test(url.trim()) &&
    typedIdentifier === identifier;

  return isMatchableAsTyped ? url : `${LINKEDIN_PROFILE_BASE_URL}${identifier}`;
};

export const normalizeLinkedinProfileLinks = (
  links: LinkedinProfileLinks | null | undefined,
): LinkedinProfileLinks | undefined => {
  if (!isDefined(links)) {
    return undefined;
  }

  const normalizedLinks: LinkedinProfileLinks = {
    ...links,
    primaryLinkUrl: normalizeUrl(links.primaryLinkUrl),
    secondaryLinks: links.secondaryLinks?.map((link) => ({
      ...link,
      url: normalizeUrl(link.url),
    })),
  };

  const isUnchanged =
    normalizedLinks.primaryLinkUrl === links.primaryLinkUrl &&
    (normalizedLinks.secondaryLinks ?? []).every(
      ({ url }, index) => url === links.secondaryLinks?.[index]?.url,
    );

  return isUnchanged ? undefined : normalizedLinks;
};
