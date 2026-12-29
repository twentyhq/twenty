import { type RoleAccess } from 'twenty-shared/application';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type CallerRoleAccesses } from 'src/engine/permissions/role/types/caller-role-accesses.type';

// A caller whose roles cannot be resolved has no limits listed either, and holds nothing
export const isWithinCallerLimits = ({
  callerRoleAccesses,
  isGrantedByRoleAccess,
}: {
  callerRoleAccesses: CallerRoleAccesses;
  isGrantedByRoleAccess: (roleAccess: RoleAccess) => boolean;
}): boolean =>
  callerRoleAccesses.type === 'system' ||
  (isNonEmptyArray(callerRoleAccesses.mainRoleAccesses) &&
    callerRoleAccesses.limitingRoleAccesses.every(isGrantedByRoleAccess));
