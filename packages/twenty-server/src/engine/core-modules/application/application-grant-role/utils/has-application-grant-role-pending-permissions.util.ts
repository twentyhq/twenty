import { isNonEmptyArray } from 'twenty-shared/utils';

import { APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-settings-switches.constant';
import { RECORDS_PERMISSION_ACTIONS } from 'src/engine/core-modules/application/application-grant-role/constants/records-permission-actions.constant';
import { type RolePermissionsManifest } from 'src/engine/core-modules/application/application-grant-role/types/role-permissions-manifest.type';

export const hasApplicationGrantRolePendingPermissions = (
  pendingPermissions: RolePermissionsManifest,
): boolean =>
  APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES.some(
    (settingsSwitch) => pendingPermissions[settingsSwitch],
  ) ||
  RECORDS_PERMISSION_ACTIONS.some(
    (action) => pendingPermissions.recordsPermissions[action],
  ) ||
  isNonEmptyArray(pendingPermissions.recordsPermissions.objects) ||
  isNonEmptyArray(pendingPermissions.permissionFlagUniversalIdentifiers);
