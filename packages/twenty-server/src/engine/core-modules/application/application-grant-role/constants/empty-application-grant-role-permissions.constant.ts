import { APPLICATION_GRANT_ROLE_SWITCHES } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-switches.constant';
import { type ApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions.type';

export const EMPTY_APPLICATION_GRANT_ROLE_PERMISSIONS: ApplicationGrantRolePermissions =
  {
    switches: Object.fromEntries(
      APPLICATION_GRANT_ROLE_SWITCHES.map((roleSwitch) => [roleSwitch, false]),
    ) as ApplicationGrantRolePermissions['switches'],
    objectPermissionByObjectUniversalIdentifier: {},
    permissionFlagUniversalIdentifiers: [],
  };
