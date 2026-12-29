import { AppChip } from '@/applications/components/AppChip';
import { useInstalledApplications } from '@/applications/hooks/useInstalledApplications';
import { getPermissionApplications } from '@/applications/utils/getPermissionApplications';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { useInstalledApplicationContent } from '@/settings/applications/hooks/useInstalledApplicationContent';
import { isOAuthOnlyApplication } from '@/settings/applications/utils/isOAuthOnlyApplication';
import { SettingsRoleApplicationContentSection } from '@/settings/roles/role-permissions/applications/components/SettingsRoleApplicationContentSection';
import { getRoleApplicationContentDescription } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationContentDescription';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';
import { getRoleWithApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationAccess';
import { getRoleWithApplicationToggled } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationToggled';
import { SettingsRolePermissionFlagsForm } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRolePermissionFlagsForm';
import { useSettingsPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsPermissionFlags';
import { getRolePermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRolePermissionFlags';
import { useEditableApplicationGrant } from '@/settings/roles/hooks/useEditableApplicationGrant';
import { getRequiredApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRequiredApplicationAccess';
import { useSettingsRoleEditability } from '@/settings/roles/hooks/useSettingsRoleEditability';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useLingui } from '@lingui/react/macro';
import { Navigate } from 'react-router-dom';
import { type ApplicationAccess } from 'twenty-shared/application';
import { SettingsPath } from 'twenty-shared/types';
import {
  getSettingsPath,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { IconApps, IconLock } from 'twenty-ui/icon';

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
  const { isRoleEditable } = useSettingsRoleEditability(roleId);
  const editableApplicationGrant = useEditableApplicationGrant(roleId);
  const isEditable = isRoleEditable || isDefined(editableApplicationGrant);
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const application = getPermissionApplications(currentWorkspace).find(
    ({ id }) => id === applicationId,
  );
  const isOAuthClient = useInstalledApplications().some(
    (installedApplication) =>
      installedApplication.id === applicationId &&
      isOAuthOnlyApplication(installedApplication),
  );
  const { content } = useInstalledApplicationContent({ applicationId });
  const permissionFlags = useSettingsPermissionFlags();

  if (!isDefined(application)) {
    return (
      <Navigate
        to={getSettingsPath(SettingsPath.RoleDetail, { roleId })}
        replace
      />
    );
  }

  const applicationName = application.name;
  const hasPermissions = isNonEmptyArray(
    getRolePermissionFlags({
      permissionFlags,
      role: settingsDraftRole,
      applicationId: application.id,
    }),
  );
  const access = getRoleApplicationAccess({
    role: settingsDraftRole,
    application,
  });

  const requiredAccess = getRequiredApplicationAccess({
    applicationGrantConstraints: editableApplicationGrant?.constraints,
    application,
  });

  const requestingApplicationName =
    editableApplicationGrant?.constraints.applicationName;

  const getAccessDescription = () => {
    if (requiredAccess.canAccessApplication) {
      return t`Requested by ${requestingApplicationName}`;
    }

    return isOAuthClient
      ? t`Lets members connect it to their account. Turning it off cuts existing connections.`
      : t`Covers its logic functions, agents, skills and MCP servers. Its screens follow page layouts.`;
  };

  const updateAccess = (accessUpdate: Partial<ApplicationAccess>) =>
    setSettingsDraftRole((currentSettingsDraftRole) =>
      getRoleWithApplicationAccess({
        role: currentSettingsDraftRole,
        application,
        access: accessUpdate,
      }),
    );

  return (
    <SettingsRolePermissionFlagsForm
      roleId={roleId}
      title={applicationName}
      icon={<AppChip applicationId={application.id} chipOnly />}
      description={
        isOAuthClient
          ? t`${applicationName} connects to this workspace on behalf of members`
          : isDefined(content)
            ? getRoleApplicationContentDescription({ applicationName, content })
            : ''
      }
      accessSwitches={
        <>
          <SettingsOptionCardContentSwitch
            Icon={IconApps}
            title={t`Can use ${applicationName}`}
            description={getAccessDescription()}
            checked={access.canAccessApplication}
            disabled={!isEditable || requiredAccess.canAccessApplication}
            onChange={() =>
              setSettingsDraftRole((currentSettingsDraftRole) =>
                getRoleWithApplicationToggled({
                  role: currentSettingsDraftRole,
                  application,
                  canAccessApplication: !access.canAccessApplication,
                }),
              )
            }
            divider={hasPermissions}
          />
          {hasPermissions && (
            <SettingsOptionCardContentSwitch
              Icon={IconLock}
              title={t`All permissions`}
              description={
                requiredAccess.canAccessAllPermissionFlags
                  ? t`Requested by ${requestingApplicationName}`
                  : t`Including permissions ${applicationName} adds later`
              }
              checked={access.canAccessAllPermissionFlags}
              disabled={
                !isEditable ||
                !access.canAccessApplication ||
                requiredAccess.canAccessAllPermissionFlags
              }
              onChange={() =>
                updateAccess({
                  canAccessAllPermissionFlags:
                    !access.canAccessAllPermissionFlags,
                })
              }
            />
          )}
        </>
      }
      applicationId={application.id}
      access={access}
    >
      {isDefined(content) && !isOAuthClient && (
        <SettingsRoleApplicationContentSection
          applicationId={application.id}
          content={content}
        />
      )}
    </SettingsRolePermissionFlagsForm>
  );
};
