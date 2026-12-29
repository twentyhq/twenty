import { isDefined } from 'twenty-shared/utils';

import { isClientIdMetadataDocumentUrl } from 'src/engine/core-modules/application/application-oauth/client-id-metadata-document/utils/is-client-id-metadata-document-url.util';
import { isVerifiedOAuthClientRegistration } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/utils/is-verified-oauth-client-registration.util';
import { type VerifiableOAuthClientRegistration } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/types/verifiable-oauth-client-registration.type';
import { type ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';

// A client that registered itself gets a new application each time it registers again. Clients known by a URL or a
// store card come back to the same application, so only an extra one left behind by a move counts.
export const isDuplicableOAuthApplication = ({
  application,
  applicationRegistration,
}: {
  application: Pick<ApplicationEntity, 'sourceType' | 'universalIdentifier'>;
  applicationRegistration: VerifiableOAuthClientRegistration | null;
}): boolean => {
  if (
    !isDefined(applicationRegistration) ||
    !isOAuthOnlyApplication(application) ||
    !isOAuthOnlyApplication(applicationRegistration) ||
    isDefined(applicationRegistration.ownerWorkspaceId) ||
    isDefined(applicationRegistration.createdByUserId) ||
    isDefined(applicationRegistration.oAuthClientSecretHash)
  ) {
    return false;
  }

  if (
    application.universalIdentifier !==
    applicationRegistration.universalIdentifier
  ) {
    return true;
  }

  return (
    !isClientIdMetadataDocumentUrl(applicationRegistration.oAuthClientId) &&
    !isVerifiedOAuthClientRegistration(applicationRegistration)
  );
};
