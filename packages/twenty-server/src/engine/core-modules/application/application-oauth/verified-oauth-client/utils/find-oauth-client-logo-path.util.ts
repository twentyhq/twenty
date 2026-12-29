import { getKnownOAuthClientLogoUrl } from 'twenty-shared/application';
import { getUrlSafely, isDefined } from 'twenty-shared/utils';

import { type OAuthClientLogoRegistration } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/types/oauth-client-logo-registration.type';
import { findMarketplaceConnectListingForRegistration } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/utils/find-marketplace-connect-listing-for-registration.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';

export const findOAuthClientLogoPath = (
  registration: Omit<OAuthClientLogoRegistration, 'id'>,
): string | undefined => {
  if (
    registration.sourceType !== ApplicationRegistrationSourceType.OAUTH_ONLY
  ) {
    return undefined;
  }

  const marketplaceConnectListing =
    findMarketplaceConnectListingForRegistration(registration);

  if (isDefined(marketplaceConnectListing)) {
    return marketplaceConnectListing.logoPath;
  }

  // A client picks its own name, but codes only reach its redirect hosts: all must belong to the brand
  const [logoPath, ...otherLogoPaths] = new Set(
    registration.oAuthRedirectUris.map((redirectUri) =>
      getKnownOAuthClientLogoUrl(getUrlSafely(redirectUri)?.host),
    ),
  );

  return otherLogoPaths.length === 0 ? logoPath : undefined;
};
