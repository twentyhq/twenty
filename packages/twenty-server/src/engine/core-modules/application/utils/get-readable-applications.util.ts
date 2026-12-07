import { type ApplicationCallerOperation } from 'src/engine/core-modules/application/types/application-caller-operation.type';
import { type ReachableApplications } from 'src/engine/core-modules/application/types/reachable-applications.type';
import { getReachableApplications } from 'src/engine/core-modules/application/utils/get-reachable-applications.util';

// Like reading, except an application holding APPLICATIONS reads every application
export const getReadableApplications = async ({
  callingApplication,
  workspaceCustomApplicationId,
  hasApplicationsPermissionFlag,
}: {
  callingApplication: ApplicationCallerOperation['callingApplication'];
  workspaceCustomApplicationId: string;
  hasApplicationsPermissionFlag: () => Promise<boolean>;
}): Promise<ReachableApplications> => {
  const reachableApplications = getReachableApplications({
    callingApplication,
    operation: 'read',
    workspaceCustomApplicationId,
  });

  if (
    reachableApplications.type === 'all' ||
    (await hasApplicationsPermissionFlag())
  ) {
    return { type: 'all' };
  }

  return reachableApplications;
};
