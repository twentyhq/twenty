import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { SettingsRoleSubPageLayout } from '@/settings/roles/components/SettingsRoleSubPageLayout';
import { SettingsRolePermissionFlagsTable } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRolePermissionFlagsTable';
import { TWENTY_ROLE_PERMISSION_FLAGS_PAGES } from '@/settings/roles/role-permissions/permission-flags/constants/TwentyRolePermissionFlagsPages';
import { useTwentyRolePermissionFlagConfig } from '@/settings/roles/role-permissions/permission-flags/hooks/useTwentyRolePermissionFlagConfig';
import { shouldShowAllAccessSwitch } from '@/settings/roles/role-permissions/permission-flags/utils/shouldShowAllAccessSwitch';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type PermissionFlagPermissionType } from 'twenty-shared/application';
import { Section } from 'twenty-ui/components/layout';
import { Card } from 'twenty-ui/primitives/surfaces';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';

const StyledCardContainer = styled.div`
  margin-bottom: ${themeCssVariables.spacing[4]};
`;

type SettingsRoleTwentyPermissionFlagsFormProps = {
  roleId: string;
  permissionType: PermissionFlagPermissionType;
};

export const SettingsRoleTwentyPermissionFlagsForm = ({
  roleId,
  permissionType,
}: SettingsRoleTwentyPermissionFlagsFormProps) => {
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
  const permissions =
    useTwentyRolePermissionFlagConfig(settingsDraftRole)[permissionType];

  const {
    label,
    description,
    Icon,
    allAccessField,
    allAccessLabel,
    allAccessDescription,
  } = TWENTY_ROLE_PERMISSION_FLAGS_PAGES[permissionType];
  const title = t(label);
  const hasAllAccess = settingsDraftRole[allAccessField];
  const isEditable = settingsDraftRole.isEditable;

  return (
    <SettingsRoleSubPageLayout
      roleId={roleId}
      title={title}
      icon={<Icon size={theme.icon.size.md} stroke={theme.icon.stroke.sm} />}
    >
      <Section.Root>
        <Section.Header title={title} description={t(description)} />
        {shouldShowAllAccessSwitch({
          role: settingsDraftRole,
          hasAllAccess,
        }) && (
          <StyledCardContainer>
            <Card.Root>
              <SettingsOptionCardContentSwitch
                Icon={Icon}
                title={t(allAccessLabel)}
                description={t(allAccessDescription)}
                checked={hasAllAccess}
                disabled={!isEditable}
                onChange={() =>
                  setSettingsDraftRole((currentSettingsDraftRole) => ({
                    ...currentSettingsDraftRole,
                    [allAccessField]: !hasAllAccess,
                  }))
                }
              />
            </Card.Root>
          </StyledCardContainer>
        )}
        <SettingsRolePermissionFlagsTable
          roleId={roleId}
          permissions={permissions}
          isEditable={isEditable}
          hasAllAccess={hasAllAccess}
        />
      </Section.Root>
    </SettingsRoleSubPageLayout>
  );
};
