import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type PermissionFlagPermissionType } from 'src/engine/metadata-modules/permission-flag/constants/permission-flag-permission-type.constant';

export const hasRoleWideAccessToPermissionFlag = ({
  role,
  permissionType,
}: {
  role: Pick<FlatRole, 'canUpdateAllSettings' | 'canAccessAllTools'>;
  permissionType: PermissionFlagPermissionType;
}): boolean =>
  permissionType === 'tool'
    ? role.canAccessAllTools
    : role.canUpdateAllSettings;
