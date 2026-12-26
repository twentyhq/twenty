import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { type ApplicationAccess } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

export const getRoleWithApplicationAccess = ({
  role,
  application,
  access,
}: {
  role: RoleWithPartialMembers;
  application: Pick<PermissionApplication, 'id' | 'universalIdentifier'>;
  access: Partial<ApplicationAccess>;
}): RoleWithPartialMembers => {
  const existingRoleApplication = role.roleApplications.find(
    ({ authorizedApplicationUniversalIdentifier }) =>
      authorizedApplicationUniversalIdentifier ===
      application.universalIdentifier,
  );

  const roleApplication = {
    id: existingRoleApplication?.id ?? v4(),
    roleId: role.id,
    authorizedApplicationUniversalIdentifier: application.universalIdentifier,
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
