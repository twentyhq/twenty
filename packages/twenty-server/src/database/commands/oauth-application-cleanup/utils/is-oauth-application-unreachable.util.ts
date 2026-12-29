import { isDefined } from 'twenty-shared/utils';

import { type ApplicationAuthorizationEntity } from 'src/engine/core-modules/application/application-authorization/application-authorization.entity';

// No refresh token outlives the cutoff, so nobody can use the application without signing in again
export const isOAuthApplicationUnreachable = ({
  applicationCreatedAt,
  authorizations,
  refreshTokenCutoff,
}: {
  applicationCreatedAt: Date;
  authorizations: Pick<
    ApplicationAuthorizationEntity,
    'lastUsedAt' | 'revokedAt'
  >[];
  refreshTokenCutoff: Date;
}): boolean =>
  applicationCreatedAt < refreshTokenCutoff &&
  authorizations.every(
    ({ lastUsedAt, revokedAt }) =>
      isDefined(revokedAt) || lastUsedAt < refreshTokenCutoff,
  );
