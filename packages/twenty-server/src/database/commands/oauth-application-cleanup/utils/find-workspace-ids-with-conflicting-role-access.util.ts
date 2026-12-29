import { type ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { type RoleApplicationEntity } from 'src/engine/metadata-modules/role-application/role-application.entity';
import { type RoleEntity } from 'src/engine/metadata-modules/role/role.entity';

type RoleApplicationAccess = Pick<
  RoleApplicationEntity,
  | 'roleId'
  | 'authorizedApplicationId'
  | 'canAccessApplication'
  | 'canAccessAllPermissionFlags'
> & { role: Pick<RoleEntity, 'canAccessAllApplications'> };

// Applications that merge share one access per role, so a role that tells them apart would open or close one of them
export const findWorkspaceIdsWithConflictingRoleAccess = ({
  applications,
  roleApplications,
}: {
  applications: Pick<ApplicationEntity, 'id' | 'workspaceId'>[];
  roleApplications: RoleApplicationAccess[];
}): string[] => {
  const workspaceIds = [
    ...new Set(applications.map(({ workspaceId }) => workspaceId)),
  ];

  return workspaceIds.filter((workspaceId) => {
    const applicationIds = applications
      .filter((application) => application.workspaceId === workspaceId)
      .map(({ id }) => id);
    const workspaceRoleApplications = roleApplications.filter(
      ({ authorizedApplicationId }) =>
        applicationIds.includes(authorizedApplicationId),
    );

    return workspaceRoleApplications.some(
      ({ roleId, role, canAccessApplication, canAccessAllPermissionFlags }) =>
        applicationIds.some((applicationId) => {
          const otherAccess = workspaceRoleApplications.find(
            (roleApplication) =>
              roleApplication.roleId === roleId &&
              roleApplication.authorizedApplicationId === applicationId,
          ) ?? {
            canAccessApplication: role.canAccessAllApplications,
            canAccessAllPermissionFlags: role.canAccessAllApplications,
          };

          return (
            otherAccess.canAccessApplication !== canAccessApplication ||
            otherAccess.canAccessAllPermissionFlags !==
              canAccessAllPermissionFlags
          );
        }),
    );
  });
};
