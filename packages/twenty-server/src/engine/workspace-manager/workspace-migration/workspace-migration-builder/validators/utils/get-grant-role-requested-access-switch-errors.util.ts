import { isDefined } from 'twenty-shared/utils';

import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { ROLE_WIDE_ACCESS_KEYS } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/constants/role-wide-access-keys.constant';
import { getRequestedPermissionRemovedError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-requested-permission-removed-error.util';

type RoleAccessSwitches = Pick<
  UniversalFlatRole,
  (typeof ROLE_WIDE_ACCESS_KEYS)[number]
>;

export const getGrantRoleRequestedAccessSwitchErrors = ({
  requestedFlatRole,
  fromRoleAccessSwitches,
  toRoleAccessSwitches,
}: {
  requestedFlatRole: UniversalFlatRole | undefined;
  fromRoleAccessSwitches: RoleAccessSwitches;
  toRoleAccessSwitches: RoleAccessSwitches;
}): FlatEntityValidationError[] =>
  isDefined(requestedFlatRole) &&
  ROLE_WIDE_ACCESS_KEYS.some(
    (key) =>
      requestedFlatRole[key] &&
      fromRoleAccessSwitches[key] &&
      !toRoleAccessSwitches[key],
  )
    ? [getRequestedPermissionRemovedError()]
    : [];
