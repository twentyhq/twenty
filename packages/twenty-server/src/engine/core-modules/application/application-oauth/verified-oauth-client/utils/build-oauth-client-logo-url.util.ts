import { getKnownOAuthClientLogoUrl } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type VerifiableOAuthClientRegistration } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/types/verifiable-oauth-client-registration.type';
import { findMarketplaceConnectListingForRegistration } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/utils/find-marketplace-connect-listing-for-registration.util';
import { type ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';

export const buildOAuthClientLogoUrl = ({
  registration,
  frontBaseUrl,
}: {
  registration: VerifiableOAuthClientRegistration &
    Pick<ApplicationRegistrationEntity, 'oAuthRedirectUris'>;
  frontBaseUrl: string;
}): string | null => {
  // A client picks its own name, but codes only reach its redirect hosts: all must belong to the brand
  const [redirectHostLogoPath, ...otherLogoPaths] = new Set(
    registration.oAuthRedirectUris.map((redirectUri) =>
      getKnownOAuthClientLogoUrl(redirectUri),
    ),
  );
  const logoPath =
    findMarketplaceConnectListingForRegistration(registration)?.logoPath ??
    (otherLogoPaths.length === 0 ? redirectHostLogoPath : undefined);

  return isDefined(logoPath)
    ? new URL(logoPath, frontBaseUrl).toString()
    : null;
};
