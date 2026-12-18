import { AppChip } from '@/applications/components/AppChip';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { SettingsRoleSubPageLayout } from '@/settings/roles/components/SettingsRoleSubPageLayout';
import { type RoleApplicationAccess } from '@/settings/roles/role-permissions/applications/types/RoleApplicationAccess';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';
import { getRoleApplications } from '@/settings/roles/role-permissions/applications/utils/getRoleApplications';
import { getRoleWithApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationAccess';
import { SettingsRolePermissionFlagsTable } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRolePermissionFlagsTable';
import { useApplicationPermissionFlagConfig } from '@/settings/roles/role-permissions/permission-flags/hooks/useApplicationPermissionFlagConfig';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Navigate } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import {
  getSettingsPath,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconApps, IconLock } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledCardContainer = styled.div`
  margin-bottom: ${themeCssVariables.spacing[4]};
`;

type SettingsRoleApplicationFormProps = {
  roleId: string;
  applicationId: string;
};

export const SettingsRoleApplicationForm = ({
  roleId,
  applicationId,
}: SettingsRoleApplicationFormProps) => {
  const { t } = useLingui();
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const applicationPermissions = useApplicationPermissionFlagConfig().filter(
    (permission) => permission.applicationId === applicationId,
  );

  const application = getRoleApplications(currentWorkspace).find(
    ({ id }) => id === applicationId,
  );

  if (!isDefined(application)) {
    return (
      <Navigate
        to={getSettingsPath(SettingsPath.RoleDetail, { roleId })}
        replace
      />
    );
  }

  const applicationName = application.name;
  const isEditable = settingsDraftRole.isEditable;
  const access = getRoleApplicationAccess({
    role: settingsDraftRole,
    application,
  });

  const updateAccess = (accessUpdate: Partial<RoleApplicationAccess>) =>
    setSettingsDraftRole((currentSettingsDraftRole) =>
      getRoleWithApplicationAccess({
        role: currentSettingsDraftRole,
        application,
        access: accessUpdate,
      }),
    );

  return (
    <SettingsRoleSubPageLayout
      roleId={roleId}
      title={applicationName}
      icon={<AppChip applicationId={application.id} chipOnly />}
    >
      <Section.Root>
        <Section.Header
          title={applicationName}
          description={t`Its tools, workflow steps and screens`}
        />
        <StyledCardContainer>
          <Card.Root>
            <SettingsOptionCardContentSwitch
              Icon={IconApps}
              title={t`Can use ${applicationName}`}
              description={
                application.isWorkspaceCustomApplication
                  ? t`Always available`
                  : t`Off hides the app from people with this role`
              }
              checked={access.canAccessApplication}
              disabled={!isEditable || application.isWorkspaceCustomApplication}
              onChange={() =>
                updateAccess({
                  canAccessApplication: !access.canAccessApplication,
                })
              }
              divider
            />
            <SettingsOptionCardContentSwitch
              Icon={IconLock}
              title={t`All permissions`}
              description={t`Including permissions ${applicationName} adds later`}
              checked={access.canAccessAllPermissionFlags}
              disabled={!isEditable || !access.canAccessApplication}
              onChange={() =>
                updateAccess({
                  canAccessAllPermissionFlags:
                    !access.canAccessAllPermissionFlags,
                })
              }
            />
          </Card.Root>
        </StyledCardContainer>
        {isNonEmptyArray(applicationPermissions) && (
          <SettingsRolePermissionFlagsTable
            roleId={roleId}
            permissions={applicationPermissions}
            isEditable={isEditable && access.canAccessApplication}
            hasAllAccess={access.canAccessAllPermissionFlags}
          />
        )}
      </Section.Root>
    </SettingsRoleSubPageLayout>
  );
};
