import { type VerifiableOAuthClientRegistration } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/types/verifiable-oauth-client-registration.type';
import { type ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';

export type OAuthClientLogoRegistration = VerifiableOAuthClientRegistration &
  Pick<ApplicationRegistrationEntity, 'id' | 'oAuthRedirectUris'>;
