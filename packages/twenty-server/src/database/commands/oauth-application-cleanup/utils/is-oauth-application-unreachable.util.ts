import { isDefined } from 'twenty-shared/utils';

import { type ApplicationAuthorizationEntity } from 'src/engine/core-modules/application/application-authorization/application-authorization.entity';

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
