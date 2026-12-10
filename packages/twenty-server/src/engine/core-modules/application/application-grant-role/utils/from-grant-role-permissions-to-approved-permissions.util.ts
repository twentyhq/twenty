import {
  type ApprovedPermissions,
  type ApprovedRecordsPermissions,
} from 'twenty-shared/application';

import { OBJECT_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-columns.constant';
import { RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/records-permission-by-object-permission-column.constant';
import { ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { getEffectiveObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-permission.util';

export const fromGrantRolePermissionsToApprovedPermissions = ({
  permissions,
  objectUniversalIdentifiers,
}: {
  permissions: GrantRolePermissions;
  objectUniversalIdentifiers: ReadonlySet<string>;
}): ApprovedPermissions => ({
  recordsPermissions: {
    ...(Object.fromEntries(
      OBJECT_PERMISSION_COLUMNS.map((objectPermissionColumn) => [
        RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn],
        permissions.role[
          ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn]
        ],
      ]),
    ) as ApprovedRecordsPermissions),
    objects: [
      ...new Set([
        ...permissions.objectPermissions.map(
          ({ objectMetadataUniversalIdentifier }) =>
            objectMetadataUniversalIdentifier,
        ),
        ...objectUniversalIdentifiers,
      ]),
    ].map((objectUniversalIdentifier) => ({
      objectUniversalIdentifier,
      ...(Object.fromEntries(
        OBJECT_PERMISSION_COLUMNS.map((objectPermissionColumn) => [
          RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN[
            objectPermissionColumn
          ],
          getEffectiveObjectPermission({
            permissions,
            objectUniversalIdentifier,
            objectPermissionColumn,
          }),
        ]),
      ) as ApprovedRecordsPermissions),
    })),
  },
  canUpdateAllSettings: permissions.role.canUpdateAllSettings,
  canAccessAllTools: permissions.role.canAccessAllTools,
  canAccessAllAgentChatChannels: permissions.role.canAccessAllAgentChatChannels,
  permissionFlagUniversalIdentifiers:
    permissions.permissionFlagUniversalIdentifiers,
});
