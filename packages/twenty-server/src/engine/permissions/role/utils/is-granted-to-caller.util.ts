import { type RoleAccess } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type CallerRoleAccesses } from 'src/engine/permissions/role/types/caller-role-accesses.type';

export const isGrantedToCaller = ({
  callerRoleAccesses,
  isGrantedByRoleAccess,
  applicationId,
}: {
  callerRoleAccesses: CallerRoleAccesses;
  isGrantedByRoleAccess: (roleAccess: RoleAccess) => boolean;
  // the application whose resource is checked, if any
  applicationId?: string;
}): boolean => {
  if (
    callerRoleAccesses.type === 'system' ||
    (isDefined(applicationId) &&
      callerRoleAccesses.ownApplicationId === applicationId)
  ) {
    return true;
  }

  const { mainRoleAccesses, limitingRoleAccesses, actingApplication } =
    callerRoleAccesses;

  return (
    mainRoleAccesses.some(isGrantedByRoleAccess) &&
    limitingRoleAccesses.every(isGrantedByRoleAccess) &&
    (!isDefined(actingApplication) ||
      actingApplication.applicationId === applicationId ||
      isGrantedByRoleAccess(actingApplication.roleAccess))
  );
};
