import { type ApplicationOwnRole } from 'src/database/commands/oauth-application-cleanup/types/application-own-role.type';
import { type ApplicationEntity } from 'src/engine/core-modules/application/application.entity';

// Clients that merge keep the role of one application, so the limits set on another would be lost
export const findWorkspaceIdsWithConflictingOwnRoles = ({
  applications,
  ownRoles,
}: {
  applications: Pick<ApplicationEntity, 'id' | 'workspaceId'>[];
  ownRoles: Pick<ApplicationOwnRole, 'applicationId' | 'isLimited'>[];
}): string[] => {
  const limitedApplicationIds = new Set(
    ownRoles
      .filter(({ isLimited }) => isLimited)
      .map(({ applicationId }) => applicationId),
  );
  const workspaceIds = new Set(
    applications.map(({ workspaceId }) => workspaceId),
  );

  return [...workspaceIds].filter((workspaceId) => {
    const workspaceApplications = applications.filter(
      (application) => application.workspaceId === workspaceId,
    );

    return (
      workspaceApplications.length > 1 &&
      workspaceApplications.some(({ id }) => limitedApplicationIds.has(id))
    );
  });
};
