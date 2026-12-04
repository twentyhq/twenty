import { type ApplicationRecordsPermission } from 'src/engine/core-modules/application/application-grant-role/enums/application-records-permission.enum';
import { type ApplicationSettingsPermission } from 'src/engine/core-modules/application/application-grant-role/enums/application-settings-permission.enum';

export type ApplicationGrantRolePendingPermissions = {
  recordsPermissions: {
    allRecords: ApplicationRecordsPermission[];
    objects: {
      objectUniversalIdentifier: string;
      recordsPermissions: ApplicationRecordsPermission[];
    }[];
  };
  settings: ApplicationSettingsPermission[];
  permissionFlagUniversalIdentifiers: string[];
};
