import { isNonEmptyString } from '@sniptt/guards';

import { LINKEDIN_PROFILE_BASE_URL } from 'src/constants/linkedin-profile-base-url.constant';
import { type LinkedinProfileLinks } from 'src/logic-functions/types/linkedin-profile-links.type';

const LINKEDIN_PROFILE_IDENTIFIER_PATTERN = /linkedin\.com\/in\/([^/?#]+)/i;

// Twenty ignores the scheme, www, case, trailing slashes and fragment when it matches a link
const MATCHABLE_LINKEDIN_PROFILE_URL_PATTERN =
  /^(?:[a-z][a-z0-9+.-]*:\/\/)?(?:www\.)?linkedin\.com\/in\/[^/?#]+\/*(?:#.*)?$/i;

const normalizeUrl = <TUrl extends string | null | undefined>(
  url: TUrl,
): TUrl | string => {
  if (
    !isNonEmptyString(url) ||
    MATCHABLE_LINKEDIN_PROFILE_URL_PATTERN.test(url.trim())
  ) {
    return url;
  }

  // Kept as typed: Unipile and members may write the same identifier percent-encoded or not
  const identifier = LINKEDIN_PROFILE_IDENTIFIER_PATTERN.exec(url)?.[1];

  return isNonEmptyString(identifier)
    ? `${LINKEDIN_PROFILE_BASE_URL}${identifier}`
    : url;
};

// Returns undefined when every link already matches the form messages are stored under
export const normalizeLinkedinProfileLinks = (
  links: LinkedinProfileLinks | null | undefined,
): LinkedinProfileLinks | undefined => {
  if (links === null || links === undefined) {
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
