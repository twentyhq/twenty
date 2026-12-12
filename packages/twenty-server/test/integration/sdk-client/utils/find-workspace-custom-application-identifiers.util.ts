import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

export const findWorkspaceCustomApplicationIdentifiers = async (): Promise<{
  workspaceId: string;
  applicationId: string;
  applicationUniversalIdentifier: string;
}> => {
  const [workspaceCustomApplication] = await global.testDataSource.query(
    `SELECT application.id, application."universalIdentifier"
     FROM core.application application
     JOIN core.workspace workspace
       ON workspace."workspaceCustomApplicationId" = application.id
     WHERE workspace.id = $1`,
    [SEED_APPLE_WORKSPACE_ID],
  );

  return {
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    applicationId: workspaceCustomApplication.id,
    applicationUniversalIdentifier:
      workspaceCustomApplication.universalIdentifier,
  };
};
