import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';
import { SettingsRolePermissionsNavigationTableRow } from '@/settings/roles/role-permissions/components/SettingsRolePermissionsNavigationTableRow';
import { OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS } from '@/settings/roles/role-permissions/object-overrides/constants/ObjectOverrideTableGridTemplateColumns';
import { SettingsRoleItemActionsTableRow } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRoleItemActionsTableRow';
import { SETTINGS_ROLE_ITEM_TYPES } from '@/settings/roles/role-permissions/permission-flags/constants/SettingsRoleItemTypes';
import { TWENTY_ROLE_PERMISSION_FLAGS_PAGES } from '@/settings/roles/role-permissions/permission-flags/constants/TwentyRolePermissionFlagsPages';
import { useSettingsPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsPermissionFlags';
import { useTwentyStandardApplicationId } from '@/settings/roles/role-permissions/permission-flags/hooks/useTwentyStandardApplicationId';
import { getGrantedPermissionFlagCount } from '@/settings/roles/role-permissions/permission-flags/utils/getGrantedPermissionFlagCount';
import { getPermissionFlagsWithoutItemActions } from '@/settings/roles/role-permissions/permission-flags/utils/getPermissionFlagsWithoutItemActions';
import { getRolePermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRolePermissionFlags';
import { getRolePermissionFlagsAccessSummary } from '@/settings/roles/role-permissions/permission-flags/utils/getRolePermissionFlagsAccessSummary';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useLingui } from '@lingui/react/macro';
import { type PermissionFlagPermissionType } from 'twenty-shared/application';
import { getSettingsPath } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { useTheme } from 'twenty-ui/theme';

const TWENTY_PERMISSION_TYPES: PermissionFlagPermissionType[] = [
  'settings',
  'tool',
];

type SettingsRolePermissionsTwentySectionProps = {
  roleId: string;
  isEditable: boolean;
  applicationGrantConstraints?: ApplicationGrantConstraints;
};

export const SettingsRolePermissionsTwentySection = ({
  roleId,
  isEditable,
  applicationGrantConstraints,
}: SettingsRolePermissionsTwentySectionProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const permissionFlags = useSettingsPermissionFlags();
  const twentyStandardApplicationId = useTwentyStandardApplicationId();

  return (
    <Section.Root>
      <Section.Header
        title={t`Twenty`}
        description={t`Workflows, agents, functions, views, settings pages and actions`}
      />
      <Table>
        <TableRow
          gridTemplateColumns={OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS}
        >
          <TableHeader>{t`Name`}</TableHeader>
          <TableHeader>{t`Access`}</TableHeader>
          <TableHeader />
        </TableRow>
        <TableBody>
          {SETTINGS_ROLE_ITEM_TYPES.map((itemType) => (
            <SettingsRoleItemActionsTableRow
              key={itemType.key}
              roleId={roleId}
              itemType={itemType}
              permissionFlags={permissionFlags}
              isEditable={isEditable}
              applicationGrantConstraints={applicationGrantConstraints}
            />
          ))}
          {TWENTY_PERMISSION_TYPES.map((permissionType) => {
            const { path, label, Icon, allAccessField } =
              TWENTY_ROLE_PERMISSION_FLAGS_PAGES[permissionType];
            const permissions = getRolePermissionFlags({
              permissionFlags:
                getPermissionFlagsWithoutItemActions(permissionFlags),
              role: settingsDraftRole,
              applicationId: twentyStandardApplicationId,
              permissionType,
            });

            return (
              <SettingsRolePermissionsNavigationTableRow
                key={permissionType}
                to={getSettingsPath(path, { roleId })}
                icon={
                  <Icon
                    size={theme.icon.size.md}
                    stroke={theme.icon.stroke.sm}
                  />
                }
                name={t(label)}
                access={getRolePermissionFlagsAccessSummary({
                  access: {
                    canAccessApplication: true,
                    canAccessAllPermissionFlags:
                      settingsDraftRole[allAccessField] ?? false,
                  },
                  grantedPermissionFlagCount: getGrantedPermissionFlagCount({
                    role: settingsDraftRole,
                    permissions,
                  }),
                  permissionFlagCount: permissions.length,
                })}
              />
            );
          })}
        </TableBody>
      </Table>
    </Section.Root>
  );
};
