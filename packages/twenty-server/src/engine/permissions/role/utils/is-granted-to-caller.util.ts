import { type RoleAccess } from 'twenty-shared/application';

import { type CallerRoleAccesses } from 'src/engine/permissions/role/types/caller-role-accesses.type';
import { isWithinCallerLimits } from 'src/engine/permissions/role/utils/is-within-caller-limits.util';

export const isGrantedToCaller = ({
  callerRoleAccesses,
  isGrantedByRoleAccess,
}: {
  callerRoleAccesses: CallerRoleAccesses;
  isGrantedByRoleAccess: (roleAccess: RoleAccess) => boolean;
}): boolean =>
  callerRoleAccesses.type === 'system' ||
  (callerRoleAccesses.mainRoleAccesses.some(isGrantedByRoleAccess) &&
    isWithinCallerLimits({ callerRoleAccesses, isGrantedByRoleAccess }));
