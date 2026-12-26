import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { styled } from '@linaria/react';
import { Checkbox } from 'twenty-ui/primitives/input';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';
import { v4 } from 'uuid';

const StyledName = styled.span`
  color: ${themeCssVariables.font.color.primary};
`;

const StyledDescription = styled.span`
  color: ${themeCssVariables.font.color.secondary};
`;

const StyledIconContainer = styled.div`
  align-items: center;
  display: flex;
  justify-content: center;
`;

type SettingsRolePermissionsSettingsTableRowProps = {
  roleId: string;
  permission: SettingsRolePermissionsSettingPermission;
  isEditable: boolean;
  hasAllAccess: boolean;
};

export const SettingsRolePermissionsSettingsTableRow = ({
  roleId,
  permission,
  isEditable,
  hasAllAccess,
}: SettingsRolePermissionsSettingsTableRowProps) => {
  const theme = useTheme();
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );

  const isPermissionEnabled =
    settingsDraftRole.permissionFlags?.some(
      (permissionFlag) =>
        permissionFlag.permissionFlagUniversalIdentifier ===
        permission.universalIdentifier,
    ) ?? false;

  const isChecked = isPermissionEnabled || hasAllAccess;
  const isDisabled = !isEditable || hasAllAccess;

  const handleChange = (value: boolean) => {
    const currentPermissions = settingsDraftRole.permissionFlags ?? [];

    if (value === true) {
      setSettingsDraftRole({
        ...settingsDraftRole,
        permissionFlags: [
          ...currentPermissions,
          {
            id: v4(),
            permissionFlagUniversalIdentifier: permission.universalIdentifier,
            roleId,
          },
        ],
      });
    } else {
      setSettingsDraftRole({
        ...settingsDraftRole,
        permissionFlags: currentPermissions.filter(
          (permissionFlag) =>
            permissionFlag.permissionFlagUniversalIdentifier !==
            permission.universalIdentifier,
        ),
      });
    }
  };

  const handleRowClick = () => {
    if (isDisabled) {
      return;
    }
    handleChange(!isChecked);
  };

  return (
    <TableRow
      key={permission.universalIdentifier}
      gridAutoColumns="3fr 4fr 24px"
      onClick={handleRowClick}
      cursor={isDisabled ? 'default' : 'pointer'}
    >
      <TableCell gap={themeCssVariables.spacing[2]}>
        <StyledIconContainer>
          <permission.Icon
            size={theme.icon.size.md}
            color={theme.font.color.primary}
            stroke={theme.icon.stroke.sm}
          />
        </StyledIconContainer>
        <StyledName>{permission.label}</StyledName>
      </TableCell>
      <TableCell gap={themeCssVariables.spacing[2]}>
        <StyledDescription>{permission.description}</StyledDescription>
      </TableCell>
      <TableCell
        align="right"
        padding={`0 ${themeCssVariables.spacing[1]} 0 ${themeCssVariables.spacing[2]}`}
        onClick={(e) => e.stopPropagation()}
      >
        <Checkbox
          aria-label={permission.label}
          checked={isChecked}
          disabled={isDisabled}
          onCheckedChange={(isChecked) => handleChange(isChecked)}
        />
      </TableCell>
    </TableRow>
  );
};
