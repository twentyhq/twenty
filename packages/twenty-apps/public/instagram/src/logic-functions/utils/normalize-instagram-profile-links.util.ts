import { isNonEmptyString } from '@sniptt/guards';

import { type InstagramProfileLinks } from 'src/logic-functions/types/instagram-profile-links.type';
import { buildInstagramProfileHandle } from 'src/utils/build-instagram-profile-handle.util';

const normalizeUrl = <TUrl extends string | null | undefined>(
  url: TUrl,
): TUrl | string =>
  isNonEmptyString(url) ? (buildInstagramProfileHandle(url) ?? url) : url;

// Returns undefined when every link is already in the form messages are stored under
export const normalizeInstagramProfileLinks = (
  links: InstagramProfileLinks | null | undefined,
): InstagramProfileLinks | undefined => {
  if (links === null || links === undefined) {
    return undefined;
  }

  const normalizedLinks: InstagramProfileLinks = {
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
