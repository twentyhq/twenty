import { isDefined } from 'twenty-shared/utils';

import { findMarketplaceConnectListing } from 'src/engine/core-modules/application/application-marketplace/utils/find-marketplace-connect-listing.util';
import { type OAuthClientLogoRegistration } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/types/oauth-client-logo-registration.type';
import { findOAuthClientLogoPath } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/utils/find-oauth-client-logo-path.util';
import { buildPublicAssetLogoUrl } from 'src/engine/core-modules/application/utils/build-public-asset-logo-url.util';

// The installed app's bundled logo wins; an OAuth-only app has none, so its store card's or its client's stands in
export const buildApplicationLogoUrl = ({
  application,
  applicationRegistration,
  workspaceId,
  serverUrl,
  frontBaseUrl,
}: {
  application: { id: string; logo: string | null; universalIdentifier: string };
  applicationRegistration: Omit<OAuthClientLogoRegistration, 'id'> | null;
  workspaceId: string;
  serverUrl: string;
  frontBaseUrl: string;
}): string | null => {
  const bundledLogoUrl = buildPublicAssetLogoUrl({
    logo: application.logo,
    serverUrl,
    workspaceId,
    applicationId: application.id,
  });

  if (isDefined(bundledLogoUrl)) {
    return bundledLogoUrl;
  }

  const logoPath =
    findMarketplaceConnectListing(application.universalIdentifier)?.logoPath ??
    (isDefined(applicationRegistration)
      ? findOAuthClientLogoPath(applicationRegistration)
      : undefined);

  return isDefined(logoPath)
    ? new URL(logoPath, frontBaseUrl).toString()
    : null;
};
