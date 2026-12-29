import { resolveGrantedOAuthScopes } from 'src/engine/core-modules/application/application-oauth/utils/resolve-granted-oauth-scopes.util';
import { findMarketplaceConnectListingForRegistration } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/utils/find-marketplace-connect-listing-for-registration.util';
import { isVerifiedOAuthClientName } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/utils/is-verified-oauth-client-name.util';
import { isVerifiedOAuthClientRegistration } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/utils/is-verified-oauth-client-registration.util';
import { type ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { type PublicApplicationRegistrationDTO } from 'src/engine/core-modules/application/application-registration/dtos/public-application-registration.dto';

export const toPublicApplicationRegistrationDto = ({
  registration,
  logoUrl,
}: {
  registration: ApplicationRegistrationEntity;
  logoUrl: string | null;
}): PublicApplicationRegistrationDTO => {
  const isVerified = isVerifiedOAuthClientRegistration(registration);

  return {
    id: registration.id,
    name: registration.name,
    logoUrl:
      logoUrl ??
      findMarketplaceConnectListingForRegistration(registration)?.logoPath ??
      null,
    websiteUrl: registration.websiteUrl,
    oAuthScopes: resolveGrantedOAuthScopes(registration.oAuthScopes),
    isVerified,
    isClaimingVerifiedClientName:
      !isVerified && isVerifiedOAuthClientName(registration.name),
  };
};
