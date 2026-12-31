import { SettingsRolePermissionFlagsTableRow } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRolePermissionFlagsTableRow';
import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';
import { OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS } from '@/settings/roles/role-permissions/object-overrides/constants/ObjectOverrideTableGridTemplateColumns';
import { SettingsRoleItemActionsTableRow } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRoleItemActionsTableRow';
import { SETTINGS_ROLE_ITEM_TYPES } from '@/settings/roles/role-permissions/permission-flags/constants/SettingsRoleItemTypes';
import { useSettingsPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsPermissionFlags';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { useLingui } from '@lingui/react/macro';
import { type PermissionFlagPermissionType } from 'twenty-shared/application';
import { Section } from 'twenty-ui/components/layout';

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
  const permissionFlags = useSettingsPermissionFlags();

  return (
    <Section.Root>
      <Section.Header
        title={t`Twenty`}
        description={t`Workflows, agents, functions, webhooks, views, settings pages and actions`}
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
          {TWENTY_PERMISSION_TYPES.map((permissionType) => (
            <SettingsRolePermissionFlagsTableRow
              key={permissionType}
              roleId={roleId}
              permissionType={permissionType}
              permissionFlags={permissionFlags}
              isEditable={isEditable}
              applicationGrantConstraints={applicationGrantConstraints}
            />
          ))}
        </TableBody>
      </Table>
    </Section.Root>
  );
};
