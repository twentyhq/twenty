import {
  SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG,
  type SettingsRoleObjectPermissionKey,
} from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { styled } from '@linaria/react';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';

type PermissionIconProps = {
  operation: SettingsRoleObjectPermissionKey;
};

const StyledIconWrapper = styled.div`
  align-items: center;
  background: ${themeCssVariables.accent.accent3};
  border: 1px solid ${themeCssVariables.accent.accent7};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.accent.accent9};
  display: flex;
  height: ${themeCssVariables.spacing[4]};
  justify-content: center;
  width: ${themeCssVariables.spacing[4]};
`;

export const PermissionIcon = ({ operation }: PermissionIconProps) => {
  const { Icon } = SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG[operation];
  const theme = useTheme();

  return (
    <StyledIconWrapper>
      <Icon size={theme.icon.size.sm} />
    </StyledIconWrapper>
  );
};
