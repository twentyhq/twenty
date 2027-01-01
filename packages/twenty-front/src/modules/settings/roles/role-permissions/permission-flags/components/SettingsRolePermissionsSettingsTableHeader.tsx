import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { Checkbox } from 'twenty-ui/primitives/input';

import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { getGrantedPermissionFlagCount } from '@/settings/roles/role-permissions/permission-flags/utils/getGrantedPermissionFlagCount';
import { getRoleWithPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRoleWithPermissionFlags';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

type SettingsRolePermissionsSettingsTableHeaderProps = {
  roleId: string;
  settingsPermissionsConfig: SettingsRolePermissionsSettingPermission[];
  isEditable: boolean;
  hasAllAccess: boolean;
  requiredUniversalIdentifiers?: string[];
};

export const SettingsRolePermissionsSettingsTableHeader = ({
  roleId,
  settingsPermissionsConfig,
  isEditable,
  hasAllAccess,
  requiredUniversalIdentifiers = [],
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
  const permissionUniversalIdentifiers = settingsPermissionsConfig.map(
    ({ universalIdentifier }) => universalIdentifier,
  );
  const grantedPermissionFlagCount = getGrantedPermissionFlagCount({
    role: settingsDraftRole,
    permissions: settingsPermissionsConfig,
  });
  const allSettingsPermissionsEnabled =
    hasAllAccess ||
    grantedPermissionFlagCount === permissionUniversalIdentifiers.length;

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
            grantedPermissionFlagCount > 0 && !allSettingsPermissionsEnabled
          }
          disabled={!isEditable || hasAllAccess}
          aria-label={t`Toggle all permissions`}
          onCheckedChange={() =>
            setSettingsDraftRole((currentSettingsDraftRole) =>
              getRoleWithPermissionFlags({
                role: currentSettingsDraftRole,
                changeableUniversalIdentifiers: permissionUniversalIdentifiers,
                grantedUniversalIdentifiers: allSettingsPermissionsEnabled
                  ? requiredUniversalIdentifiers
                  : permissionUniversalIdentifiers,
              }),
            )
          }
        />
      </TableHeader>
    </TableRow>
  );
};
