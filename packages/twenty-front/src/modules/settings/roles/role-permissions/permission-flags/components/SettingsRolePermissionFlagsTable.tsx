import { SettingsRolePermissionsSettingsTableHeader } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRolePermissionsSettingsTableHeader';
import { SettingsRolePermissionsSettingsTableRow } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRolePermissionsSettingsTableRow';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';

type SettingsRolePermissionFlagsTableProps = {
  roleId: string;
  permissions: SettingsRolePermissionsSettingPermission[];
  isEditable: boolean;
  hasAllAccess: boolean;
  requiredUniversalIdentifiers?: string[];
  requestingApplicationName?: string;
};

export const SettingsRolePermissionFlagsTable = ({
  roleId,
  permissions,
  isEditable,
  hasAllAccess,
  requiredUniversalIdentifiers = [],
  requestingApplicationName,
}: SettingsRolePermissionFlagsTableProps) => (
  <Table>
    <SettingsRolePermissionsSettingsTableHeader
      roleId={roleId}
      settingsPermissionsConfig={permissions}
      isEditable={isEditable}
      hasAllAccess={hasAllAccess}
      requiredUniversalIdentifiers={requiredUniversalIdentifiers}
    />
    <TableBody>
      {permissions.map((permission) => (
        <SettingsRolePermissionsSettingsTableRow
          key={permission.universalIdentifier}
          roleId={roleId}
          permission={permission}
          isEditable={isEditable}
          hasAllAccess={hasAllAccess}
          isRequired={requiredUniversalIdentifiers.includes(
            permission.universalIdentifier,
          )}
          requestingApplicationName={requestingApplicationName}
        />
      ))}
    </TableBody>
  </Table>
);
