import { isDefined } from 'twenty-shared/utils';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { getCallingApplicationScope } from 'src/engine/core-modules/application/utils/get-calling-application-scope.util';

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
    throw new ApplicationException(
      `Application ${applicationId} not found`,
      ApplicationExceptionCode.APPLICATION_NOT_FOUND,
    );
  }

  const reachableApplications = getCallingApplicationScope({
    callingApplication,
    operation: 'read',
    workspaceCustomApplicationId,
  });

  return reachableApplications.type === 'own'
    ? reachableApplications.applicationId
    : undefined;
};
