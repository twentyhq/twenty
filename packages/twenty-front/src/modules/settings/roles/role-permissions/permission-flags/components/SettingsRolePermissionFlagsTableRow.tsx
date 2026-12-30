import { SettingsRoleActionsSelect } from '@/settings/roles/role-permissions/components/SettingsRoleActionsSelect';
import { SettingsRolePermissionsObjectOverrideSelectContainer } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectOverrideSelectContainer';
import { OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS } from '@/settings/roles/role-permissions/object-overrides/constants/ObjectOverrideTableGridTemplateColumns';
import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';
import { TWENTY_ROLE_PERMISSION_FLAG_TYPES } from '@/settings/roles/role-permissions/permission-flags/constants/TwentyRolePermissionFlagTypes';
import { useTwentyStandardApplicationId } from '@/settings/roles/role-permissions/permission-flags/hooks/useTwentyStandardApplicationId';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { getPermissionFlagsWithoutItemActions } from '@/settings/roles/role-permissions/permission-flags/utils/getPermissionFlagsWithoutItemActions';
import { getRequiredPermissionFlagUniversalIdentifiers } from '@/settings/roles/role-permissions/permission-flags/utils/getRequiredPermissionFlagUniversalIdentifiers';
import { getRolePermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRolePermissionFlags';
import { getRolePermissionFlagsAccessSummary } from '@/settings/roles/role-permissions/permission-flags/utils/getRolePermissionFlagsAccessSummary';
import { getRoleWithPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRoleWithPermissionFlags';
import { isRoleSwitchRequiredByApplication } from '@/settings/roles/role-permissions/permission-flags/utils/isRoleSwitchRequiredByApplication';
import { shouldShowAllAccessSwitch } from '@/settings/roles/role-permissions/permission-flags/utils/shouldShowAllAccessSwitch';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useLingui } from '@lingui/react/macro';
import { type PermissionFlagPermissionType } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

type SettingsRolePermissionFlagsTableRowProps = {
  roleId: string;
  permissionType: PermissionFlagPermissionType;
  permissionFlags: SettingsRolePermissionsSettingPermission[];
  isEditable: boolean;
  applicationGrantConstraints?: ApplicationGrantConstraints;
};

export const SettingsRolePermissionFlagsTableRow = ({
  roleId,
  permissionType,
  permissionFlags,
  isEditable,
  applicationGrantConstraints,
}: SettingsRolePermissionFlagsTableRowProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const twentyStandardApplicationId = useTwentyStandardApplicationId();

  const { label, Icon, allAccessField, allAccessLabel } =
    TWENTY_ROLE_PERMISSION_FLAG_TYPES[permissionType];
  const hasAllAccess = settingsDraftRole[allAccessField] ?? false;
  const isAllAccessRequired = isRoleSwitchRequiredByApplication({
    applicationGrantConstraints,
    roleSwitch: allAccessField,
  });
  const allAccessName = t(allAccessLabel);

  const permissions = getRolePermissionFlags({
    permissionFlags: getPermissionFlagsWithoutItemActions(permissionFlags),
    role: settingsDraftRole,
    applicationId: twentyStandardApplicationId,
    permissionType,
  });
  const universalIdentifiers = permissions.map(
    ({ universalIdentifier }) => universalIdentifier,
  );
  const grantedUniversalIdentifiers = universalIdentifiers.filter(
    (universalIdentifier) =>
      settingsDraftRole.permissionFlagUniversalIdentifiers?.includes(
        universalIdentifier,
      ),
  );
  const requiredUniversalIdentifiers =
    getRequiredPermissionFlagUniversalIdentifiers(applicationGrantConstraints);

  const requestingApplicationName =
    applicationGrantConstraints?.applicationName;
  const requestedByDescription = t`Requested by ${requestingApplicationName}`;

  const getLockReason = (universalIdentifier: string) => {
    if (hasAllAccess) {
      return t`Included in ${allAccessName}`;
    }

    return requiredUniversalIdentifiers.includes(universalIdentifier)
      ? requestedByDescription
      : undefined;
  };

  const allAccessOption = {
    value: allAccessField,
    label: allAccessName,
    Icon,
    isLocked: isAllAccessRequired,
    description: isAllAccessRequired ? requestedByDescription : undefined,
  };
  const permissionOptions = permissions.map((permission) => {
    const lockReason = getLockReason(permission.universalIdentifier);

    return {
      value: permission.universalIdentifier,
      label: permission.label,
      Icon: permission.Icon,
      isLocked: isDefined(lockReason),
      description: lockReason,
    };
  });

  const handleChange = (nextSelectedValues: string[]) => {
    const hasNextAllAccess = nextSelectedValues.includes(allAccessField);

    setSettingsDraftRole((currentSettingsDraftRole) =>
      hasNextAllAccess !== hasAllAccess
        ? { ...currentSettingsDraftRole, [allAccessField]: hasNextAllAccess }
        : getRoleWithPermissionFlags({
            role: currentSettingsDraftRole,
            changeableUniversalIdentifiers: universalIdentifiers,
            grantedUniversalIdentifiers: nextSelectedValues,
          }),
    );
  };

  return (
    <TableRow gridTemplateColumns={OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS}>
      <TableCell
        gap={themeCssVariables.spacing[2]}
        color={themeCssVariables.font.color.primary}
      >
        <Icon size={theme.icon.size.md} stroke={theme.icon.stroke.sm} />
        {t(label)}
      </TableCell>
      <TableCell padding={`0 0 0 ${themeCssVariables.spacing[2]}`}>
        <SettingsRolePermissionsObjectOverrideSelectContainer>
          <SettingsRoleActionsSelect<string>
            dropdownId={`settings-role-${permissionType}-permissions-${roleId}`}
            options={[
              ...(shouldShowAllAccessSwitch({
                role: settingsDraftRole,
                hasAllAccess,
              })
                ? [allAccessOption]
                : []),
              ...permissionOptions,
            ]}
            selectedActions={
              hasAllAccess
                ? [allAccessField, ...universalIdentifiers]
                : grantedUniversalIdentifiers
            }
            summary={{
              label: getRolePermissionFlagsAccessSummary({
                access: {
                  canAccessApplication: true,
                  canAccessAllPermissionFlags: hasAllAccess,
                },
                grantedPermissionFlagCount: grantedUniversalIdentifiers.length,
                permissionFlagCount: permissions.length,
              }),
              Icon,
            }}
            onChange={handleChange}
            disabled={!isEditable}
          />
        </SettingsRolePermissionsObjectOverrideSelectContainer>
      </TableCell>
      <TableCell />
    </TableRow>
  );
};
