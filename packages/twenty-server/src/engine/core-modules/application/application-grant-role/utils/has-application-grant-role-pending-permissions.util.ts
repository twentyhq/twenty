import { APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-settings-switches.constant';
import { RECORDS_PERMISSION_ACTIONS } from 'src/engine/core-modules/application/application-grant-role/constants/records-permission-actions.constant';
import { type ApplicationGrantRolePendingPermissions } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions.type';

export const hasApplicationGrantRolePendingPermissions = (
  pendingPermissions: ApplicationGrantRolePendingPermissions,
): boolean =>
  APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES.some(
    (settingsSwitch) => pendingPermissions[settingsSwitch],
  ) ||
  RECORDS_PERMISSION_ACTIONS.some(
    (action) => pendingPermissions.recordsPermissions[action],
  ) ||
  pendingPermissions.recordsPermissions.objects.length > 0 ||
  pendingPermissions.permissionFlagUniversalIdentifiers.length > 0;
