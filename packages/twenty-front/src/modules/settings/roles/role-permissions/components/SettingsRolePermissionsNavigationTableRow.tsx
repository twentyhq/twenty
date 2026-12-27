import { OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS } from '@/settings/roles/role-permissions/object-overrides/constants/ObjectOverrideTableGridTemplateColumns';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { type ReactNode } from 'react';
import { IconChevronRight } from 'twenty-ui/icon';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';

type SettingsRolePermissionsNavigationTableRowProps = {
  to: string;
  icon: ReactNode;
  name: string;
  access: string;
};

export const SettingsRolePermissionsNavigationTableRow = ({
  to,
  icon,
  name,
  access,
}: SettingsRolePermissionsNavigationTableRowProps) => {
  const theme = useTheme();

  return (
    <TableRow
      gridTemplateColumns={OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS}
      to={to}
    >
      <TableCell
        gap={themeCssVariables.spacing[2]}
        color={themeCssVariables.font.color.primary}
      >
        {icon}
        {name}
      </TableCell>
      <TableCell>{access}</TableCell>
      <TableCell align="right" color={themeCssVariables.font.color.tertiary}>
        <IconChevronRight size={theme.icon.size.md} />
      </TableCell>
    </TableRow>
  );
};
