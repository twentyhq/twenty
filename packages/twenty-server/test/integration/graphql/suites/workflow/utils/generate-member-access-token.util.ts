import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type ApplicationTokenService } from 'src/engine/core-modules/auth/token/services/application-token.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

export const generateMemberAccessToken = async ({
  userId,
  userWorkspaceId,
  agentId,
}: {
  userId: string;
  userWorkspaceId: string;
  agentId?: string;
}): Promise<string> => {
  const [{ workspaceCustomApplicationId }] = await global.testDataSource.query(
    `SELECT "workspaceCustomApplicationId" FROM core."workspace" WHERE id = $1`,
    [SEED_APPLE_WORKSPACE_ID],
  );
  const { token } = await getAppProviderByClassName<ApplicationTokenService>(
    'ApplicationTokenService',
  ).generateApplicationAccessToken({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    applicationId: workspaceCustomApplicationId,
    userId,
    userWorkspaceId,
    agentId,
  });

  return token;
};
