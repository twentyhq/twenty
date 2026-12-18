import { type SettingsRoleApplication } from '@/settings/roles/role-permissions/applications/types/SettingsRoleApplication';
import { getRoleWithApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationAccess';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';

// Installed apps keep the access they show now, so the switch only reaches apps installed later
export const getRoleWithCanAccessAllApplications = ({
  role,
  applications,
  canAccessAllApplications,
}: {
  role: RoleWithPartialMembers;
  applications: SettingsRoleApplication[];
  canAccessAllApplications: boolean;
}): RoleWithPartialMembers => ({
  ...applications.reduce(
    (currentRole, application) =>
      currentRole.roleApplications.some(
        ({ authorizedApplicationId }) =>
          authorizedApplicationId === application.id,
      )
        ? currentRole
        : getRoleWithApplicationAccess({
            role: currentRole,
            application,
            access: {},
          }),
    role,
  ),
  canAccessAllApplications,
});
