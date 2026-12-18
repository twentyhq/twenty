import { type RoleApplicationAccess } from '@/settings/roles/role-permissions/applications/types/RoleApplicationAccess';
import { type SettingsRoleApplication } from '@/settings/roles/role-permissions/applications/types/SettingsRoleApplication';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

export const getRoleWithApplicationAccess = ({
  role,
  application,
  access,
}: {
  role: RoleWithPartialMembers;
  application: Pick<
    SettingsRoleApplication,
    'id' | 'isWorkspaceCustomApplication'
  >;
  access: Partial<RoleApplicationAccess>;
}): RoleWithPartialMembers => {
  const existingRoleApplication = role.roleApplications.find(
    ({ authorizedApplicationId }) => authorizedApplicationId === application.id,
  );

  const roleApplication = {
    id: existingRoleApplication?.id ?? v4(),
    roleId: role.id,
    authorizedApplicationId: application.id,
    ...getRoleApplicationAccess({ role, application }),
    ...access,
  };

  return {
    ...role,
    roleApplications: isDefined(existingRoleApplication)
      ? role.roleApplications.map((otherRoleApplication) =>
          otherRoleApplication.id === existingRoleApplication.id
            ? roleApplication
            : otherRoleApplication,
        )
      : [...role.roleApplications, roleApplication],
  };
};
