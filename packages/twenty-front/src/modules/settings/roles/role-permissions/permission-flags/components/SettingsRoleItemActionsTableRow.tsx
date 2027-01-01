import { SettingsRoleActionsSelect } from '@/settings/roles/role-permissions/components/SettingsRoleActionsSelect';
import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';
import { SettingsRolePermissionsObjectOverrideSelectContainer } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectOverrideSelectContainer';
import { OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS } from '@/settings/roles/role-permissions/object-overrides/constants/ObjectOverrideTableGridTemplateColumns';
import { type SettingsRoleItemType } from '@/settings/roles/role-permissions/permission-flags/constants/SettingsRoleItemTypes';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { getItemActionsWithReadDependency } from '@/settings/roles/role-permissions/permission-flags/utils/getItemActionsWithReadDependency';
import { getRequiredPermissionFlagUniversalIdentifiers } from '@/settings/roles/role-permissions/permission-flags/utils/getRequiredPermissionFlagUniversalIdentifiers';
import {
  getRoleItemActions,
  type RoleItemAction,
} from '@/settings/roles/role-permissions/permission-flags/utils/getRoleItemActions';
import { getRoleWithItemActions } from '@/settings/roles/role-permissions/permission-flags/utils/getRoleWithItemActions';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useLingui } from '@lingui/react/macro';
import { type ItemPermissionFlagType } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

type SettingsRoleItemActionsTableRowProps = {
  roleId: string;
  itemType: SettingsRoleItemType;
  permissionFlags: SettingsRolePermissionsSettingPermission[];
  isEditable: boolean;
  applicationGrantConstraints?: ApplicationGrantConstraints;
};

export const SettingsRoleItemActionsTableRow = ({
  roleId,
  itemType: { key, label, Icon, actions: itemTypeActions },
  permissionFlags,
  isEditable,
  applicationGrantConstraints,
}: SettingsRoleItemActionsTableRowProps) => {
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

  const actions = getRoleItemActions({
    role: settingsDraftRole,
    actions: itemTypeActions,
    permissionFlags,
    requiredUniversalIdentifiers: getRequiredPermissionFlagUniversalIdentifiers(
      applicationGrantConstraints,
    ),
  });

  if (!isNonEmptyArray(actions)) {
    return null;
  }

  const grantedItemPermissionFlags = actions
    .filter(({ isGranted }) => isGranted)
    .map(({ itemPermissionFlag }) => itemPermissionFlag);
  const changeableItemPermissionFlags = actions
    .filter(({ includedInLabel }) => !isDefined(includedInLabel))
    .map(({ itemPermissionFlag }) => itemPermissionFlag);

  const requiredItemPermissionFlags = actions
    .filter(({ isRequired }) => isRequired)
    .map(({ itemPermissionFlag }) => itemPermissionFlag);
  const requestingApplicationName =
    applicationGrantConstraints?.applicationName;

  const getLockReason = ({ includedInLabel, isRequired }: RoleItemAction) => {
    if (isDefined(includedInLabel)) {
      return t`Included in ${includedInLabel}`;
    }

    return isRequired
      ? t`Requested by ${requestingApplicationName}`
      : undefined;
  };

  const handleChange = (nextItemPermissionFlags: ItemPermissionFlagType[]) =>
    setSettingsDraftRole((currentSettingsDraftRole) =>
      getRoleWithItemActions({
        role: currentSettingsDraftRole,
        changeableItemPermissionFlags,
        grantedItemPermissionFlags: [
          ...new Set([
            ...requiredItemPermissionFlags,
            ...getItemActionsWithReadDependency({
              itemPermissionFlags: actions.map(
                ({ itemPermissionFlag }) => itemPermissionFlag,
              ),
              previousItemPermissionFlags: grantedItemPermissionFlags,
              nextItemPermissionFlags,
            }),
          ]),
        ],
      }),
    );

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
          <SettingsRoleActionsSelect
            dropdownId={`settings-role-${key}-actions-${roleId}`}
            options={actions.map((action) => {
              const lockReason = getLockReason(action);

              return {
                value: action.itemPermissionFlag,
                label: t(action.label),
                Icon: action.Icon,
                isLocked: isDefined(lockReason),
                description: lockReason,
              };
            })}
            selectedActions={grantedItemPermissionFlags}
            onChange={handleChange}
            disabled={!isEditable}
          />
        </SettingsRolePermissionsObjectOverrideSelectContainer>
      </TableCell>
      <TableCell />
    </TableRow>
  );
};
