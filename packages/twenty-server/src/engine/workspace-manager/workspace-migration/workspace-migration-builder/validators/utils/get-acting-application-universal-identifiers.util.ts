import { isDefined } from 'twenty-shared/utils';

import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getAuthContextApplication } from 'src/engine/core-modules/auth/utils/get-auth-context-application.util';
import { getAuthContextLimits } from 'src/engine/core-modules/auth/utils/get-auth-context-limits.util';

export const getActingApplicationUniversalIdentifiers = ({
  authContext,
  flatApplicationMaps,
}: {
  authContext: WorkspaceAuthContext;
  flatApplicationMaps: Pick<FlatApplicationCacheMaps, 'byId'>;
}): string[] =>
  [
    getAuthContextApplication(authContext)?.id,
    ...getAuthContextLimits(authContext).map((limit) =>
      limit.type === 'application' ? limit.applicationId : undefined,
    ),
  ]
    .filter(isDefined)
    .map(
      (applicationId) =>
        flatApplicationMaps.byId[applicationId]?.universalIdentifier,
    )
    .filter(isDefined);
