import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { Checkbox } from 'twenty-ui/primitives/input';

import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { v4 } from 'uuid';
import { themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

type SettingsRolePermissionsSettingsTableHeaderProps = {
  roleId: string;
  settingsPermissionsConfig: SettingsRolePermissionsSettingPermission[];
  isEditable: boolean;
  hasAllAccess: boolean;
};

export const SettingsRolePermissionsSettingsTableHeader = ({
  roleId,
  settingsPermissionsConfig,
  isEditable,
  hasAllAccess,
}: SettingsRolePermissionsSettingsTableHeaderProps) => {
  const { t } = useLingui();
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const currentPermissions = settingsDraftRole.permissionFlags ?? [];
  const permissionFlagsByUniversalIdentifier = new Map(
    currentPermissions.map((permissionFlag) => [
      permissionFlag.permissionFlagUniversalIdentifier,
      permissionFlag,
    ]),
  );
  const settingsPermissionUniversalIdentifiers = new Set(
    settingsPermissionsConfig.map(
      (permission) => permission.universalIdentifier,
    ),
  );
  const allSettingsPermissionsEnabled =
    hasAllAccess ||
    settingsPermissionsConfig.every((permission) =>
      permissionFlagsByUniversalIdentifier.has(permission.universalIdentifier),
    );

  const someSettingsPermissionsEnabled = settingsPermissionsConfig.some(
    (permission) =>
      permissionFlagsByUniversalIdentifier.has(permission.universalIdentifier),
  );

  return (
    <TableRow gridAutoColumns="3fr 4fr 24px">
      <TableHeader>{t`Name`}</TableHeader>
      <TableHeader>{t`Description`}</TableHeader>
      <TableHeader
        align="right"
        padding={`0 ${themeCssVariables.spacing[1]} 0 ${themeCssVariables.spacing[2]}`}
        aria-label={t`Actions`}
      >
        <Checkbox
          checked={allSettingsPermissionsEnabled}
          indeterminate={
            someSettingsPermissionsEnabled && !allSettingsPermissionsEnabled
          }
          disabled={!isEditable || hasAllAccess}
          aria-label={t`Toggle all permissions`}
          onCheckedChange={() => {
            const newValue = !allSettingsPermissionsEnabled;
            const otherPermissions = currentPermissions.filter(
              (permissionFlag) =>
                !settingsPermissionUniversalIdentifiers.has(
                  permissionFlag.permissionFlagUniversalIdentifier,
                ),
            );

            setSettingsDraftRole({
              ...settingsDraftRole,
              permissionFlags: [
                ...otherPermissions,
                ...(newValue
                  ? settingsPermissionsConfig.map(
                      (permission) =>
                        permissionFlagsByUniversalIdentifier.get(
                          permission.universalIdentifier,
                        ) ?? {
                          id: v4(),
                          permissionFlagUniversalIdentifier:
                            permission.universalIdentifier,
                          roleId,
                        },
                    )
                  : []),
              ],
            });
          }}
        />
      </TableHeader>
    </TableRow>
  );
};
