import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { useIcons } from 'twenty-ui/icon/provider';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { ROLE_VISIBILITY_ITEM_KIND_ICONS } from '@/settings/roles/role-permissions/visibility/constants/RoleVisibilityItemKindIcons';
import { ROLE_VISIBILITY_TABLE_GRID_TEMPLATE_COLUMNS } from '@/settings/roles/role-permissions/visibility/constants/RoleVisibilityTableGridTemplateColumns';
import { useRoleVisibilityItems } from '@/settings/roles/role-permissions/visibility/hooks/useRoleVisibilityItems';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

type SettingsRolePermissionsVisibilitySectionProps = {
  roleId: string;
};

export const SettingsRolePermissionsVisibilitySection = ({
  roleId,
}: SettingsRolePermissionsVisibilitySectionProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { getIcon } = useIcons();
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const visibilityItems = useRoleVisibilityItems({
    roleUniversalIdentifier: settingsDraftRole.universalIdentifier,
  });

  if (visibilityItems.length === 0) {
    return null;
  }

  return (
    <Section.Root>
      <Section.Header
        title={t`Visibility`}
        description={t`Layout rules that show or hide things for this role. Change a rule while customizing the layout.`}
      />
      <Table>
        <TableRow
          gridTemplateColumns={ROLE_VISIBILITY_TABLE_GRID_TEMPLATE_COLUMNS}
        >
          <TableHeader>{t`Name`}</TableHeader>
          <TableHeader>{t`Where`}</TableHeader>
          <TableHeader>{t`Rule`}</TableHeader>
        </TableRow>
        <TableBody>
          {visibilityItems.map((visibilityItem) => {
            const ItemIcon =
              (isDefined(visibilityItem.icon)
                ? getIcon(visibilityItem.icon)
                : undefined) ??
              ROLE_VISIBILITY_ITEM_KIND_ICONS[visibilityItem.kind];

            return (
              <TableRow
                key={visibilityItem.id}
                gridTemplateColumns={
                  ROLE_VISIBILITY_TABLE_GRID_TEMPLATE_COLUMNS
                }
              >
                <TableCell
                  gap={themeCssVariables.spacing[2]}
                  color={themeCssVariables.font.color.primary}
                >
                  <ItemIcon
                    size={theme.icon.size.md}
                    stroke={theme.icon.stroke.sm}
                  />
                  {visibilityItem.name}
                </TableCell>
                <TableCell>{visibilityItem.where}</TableCell>
                <TableCell>{visibilityItem.ruleLabel}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Section.Root>
  );
};
