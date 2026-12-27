import { isDefined } from 'twenty-shared/utils';

import { type ReachableApplications } from 'src/engine/permissions/application-access/types/reachable-applications.type';

export const isApplicationReachable = ({
  reachableApplications,
  applicationId,
}: {
  reachableApplications: ReachableApplications;
  applicationId: string | null | undefined;
}): boolean =>
  reachableApplications.type === 'all' ||
  (isDefined(applicationId) &&
    reachableApplications.applicationIds.has(applicationId));
