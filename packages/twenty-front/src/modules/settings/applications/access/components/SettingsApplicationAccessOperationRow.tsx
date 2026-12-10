import { SettingsRolePermissionsObjectOverrideActionContainer } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectOverrideActionContainer';
import { OBJECT_OVERRIDE_PANEL_GRID_TEMPLATE_COLUMNS } from '@/settings/roles/role-permissions/object-overrides/constants/ObjectOverridePanelGridTemplateColumns';
import {
  SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG,
  type SettingsRoleObjectPermissionKey,
} from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { Checkbox } from 'twenty-ui/primitives/input';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledActionLabel = styled.span`
  color: ${themeCssVariables.font.color.primary};
  flex-shrink: 0;
`;

type SettingsApplicationAccessOperationRowProps = {
  operation: SettingsRoleObjectPermissionKey;
  isChecked: boolean;
  isLocked: boolean;
  hint?: string;
  onToggle: () => void;
};

export const SettingsApplicationAccessOperationRow = ({
  operation,
  isChecked,
  isLocked,
  hint,
  onToggle,
}: SettingsApplicationAccessOperationRowProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { Icon, label } =
    SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG[operation];

  return (
    <TableRow gridTemplateColumns={OBJECT_OVERRIDE_PANEL_GRID_TEMPLATE_COLUMNS}>
      <TableCell gap={themeCssVariables.spacing[2]} overflow="hidden">
        <Icon size={theme.icon.size.md} stroke={theme.icon.stroke.sm} />
        <StyledActionLabel>{t(label)}</StyledActionLabel>
        {isNonEmptyString(hint) && (
          <OverflowingTextWithTooltip color="tertiary" text={`· ${hint}`} />
        )}
      </TableCell>
      <TableCell />
      <TableCell
        align="right"
        padding={`0 ${themeCssVariables.spacing[1]} 0 0`}
      >
        <SettingsRolePermissionsObjectOverrideActionContainer>
          <Checkbox
            aria-label={t(label)}
            checked={isChecked}
            disabled={isLocked}
            onCheckedChange={onToggle}
          />
        </SettingsRolePermissionsObjectOverrideActionContainer>
      </TableCell>
    </TableRow>
  );
};
