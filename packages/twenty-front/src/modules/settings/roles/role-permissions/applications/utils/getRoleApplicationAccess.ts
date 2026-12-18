import { type RoleApplicationAccess } from '@/settings/roles/role-permissions/applications/types/RoleApplicationAccess';
import { type SettingsRoleApplication } from '@/settings/roles/role-permissions/applications/types/SettingsRoleApplication';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';

// An app without an entry of its own follows the access given to apps installed later
export const getRoleApplicationAccess = ({
  role,
  application,
}: {
  role: Pick<
    RoleWithPartialMembers,
    'roleApplications' | 'canAccessAllApplications'
  >;
  application: Pick<
    SettingsRoleApplication,
    'id' | 'isWorkspaceCustomApplication'
  >;
}): RoleApplicationAccess => {
  const roleApplication = role.roleApplications.find(
    ({ authorizedApplicationId }) => authorizedApplicationId === application.id,
  );

  return {
    canAccessApplication:
      application.isWorkspaceCustomApplication ||
      (roleApplication?.canAccessApplication ?? role.canAccessAllApplications),
    canAccessAllPermissionFlags:
      roleApplication?.canAccessAllPermissionFlags ??
      role.canAccessAllApplications,
  };
};
