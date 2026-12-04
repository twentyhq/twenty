import { generateApplicationAccessToken } from 'test/integration/utils/generate-application-access-token.util';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';

// The token the executor hands a run the seeded Apple admin triggered
export const generateAppleAdminApplicationRunToken = ({
  applicationId,
}: {
  applicationId: string;
}) =>
  generateApplicationAccessToken({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    applicationId,
    userId: USER_DATA_SEED_IDS.JANE,
    userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
  });
