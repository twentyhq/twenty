import { isDefined } from 'twenty-shared/utils';

import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { getReachableApplications } from 'src/engine/core-modules/application/utils/get-reachable-applications.util';
import { isWorkspaceCustomApplication } from 'src/engine/core-modules/application/utils/is-workspace-custom-application.util';

export const getSchemaScopeApplicationId = ({
  applicationId,
  flatApplicationMaps,
  workspaceCustomApplicationId,
}: {
  applicationId: string | undefined;
  flatApplicationMaps: FlatApplicationCacheMaps | undefined;
  workspaceCustomApplicationId: string | undefined;
}): string | undefined => {
  if (!isDefined(applicationId)) {
    return undefined;
  }

  const callingApplication = flatApplicationMaps?.byId[applicationId];

  if (!isDefined(callingApplication)) {
    return isWorkspaceCustomApplication({
      application: { id: applicationId },
      workspaceCustomApplicationId,
    })
      ? undefined
      : applicationId;
  }

  const reachableApplications = getReachableApplications({
    callingApplication,
    operation: 'read',
    workspaceCustomApplicationId,
  });

  return reachableApplications.type === 'own'
    ? reachableApplications.applicationId
    : undefined;
};
