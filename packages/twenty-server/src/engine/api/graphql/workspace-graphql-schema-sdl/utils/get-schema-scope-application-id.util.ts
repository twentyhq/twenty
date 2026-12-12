import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { getReachableApplications } from 'src/engine/core-modules/application/utils/get-reachable-applications.util';

export const getSchemaScopeApplicationId = ({
  applicationId,
  flatApplicationMaps,
  workspaceCustomApplicationId,
}: {
  applicationId: string | undefined;
  flatApplicationMaps:
    | {
        byId: Partial<
          Record<
            string,
            Pick<FlatApplication, 'id' | 'universalIdentifier' | 'sourceType'>
          >
        >;
      }
    | undefined;
  workspaceCustomApplicationId: string | undefined;
}): string | undefined => {
  if (!isDefined(applicationId)) {
    return undefined;
  }

  const callingApplication = flatApplicationMaps?.byId[applicationId];

  if (!isDefined(callingApplication)) {
    return applicationId;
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
