import { isNonEmptyString } from '@sniptt/guards';

import { type MessengerProfileLinks } from 'src/logic-functions/types/messenger-profile-links.type';
import { buildMessengerProfileHandle } from 'src/utils/build-messenger-profile-handle.util';

const normalizeUrl = <TUrl extends string | null | undefined>(
  url: TUrl,
): TUrl | string =>
  isNonEmptyString(url) ? (buildMessengerProfileHandle(url) ?? url) : url;

// Returns undefined when every link is already in the form messages are stored under
export const normalizeMessengerProfileLinks = (
  links: MessengerProfileLinks | null | undefined,
): MessengerProfileLinks | undefined => {
  if (links === null || links === undefined) {
    return undefined;
  }

  const normalizedLinks: MessengerProfileLinks = {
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
