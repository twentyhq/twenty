import { ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION } from 'src/engine/core-modules/application/application-grant-role/constants/all-objects-switch-by-object-permission-action.constant';
import { APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-settings-switches.constant';

export const GRANT_ROLE_SWITCHES = [
  ...Object.values(ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION),
  ...APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES,
];
