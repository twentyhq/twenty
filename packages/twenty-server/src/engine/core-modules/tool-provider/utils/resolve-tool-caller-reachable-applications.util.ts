import { isDefined } from 'twenty-shared/utils';

import { type ApplicationOperation } from 'src/engine/core-modules/application/types/application-operation.type';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { type ReachableApplications } from 'src/engine/permissions/application-access/types/reachable-applications.type';

// without a caller there is no role to authorize an application
export const resolveToolCallerReachableApplications = async ({
  applicationAccessService,
  context: { authContext, application },
  operation,
}: {
  applicationAccessService: ApplicationAccessService;
  context: Pick<ToolContext, 'authContext' | 'application'>;
  operation: ApplicationOperation;
}): Promise<ReachableApplications> =>
  isDefined(authContext)
    ? applicationAccessService.resolveReachableApplications({
        authContext,
        callingApplication: application,
        operation,
      })
    : { type: 'some', applicationIds: new Set() };
