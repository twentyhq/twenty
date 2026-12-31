import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { resolveWorkspaceMemberAuthContext } from 'test/integration/utils/resolve-workspace-member-auth-context.util';

import { type ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type RunAuthority } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type AgentRunCallerContextService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-caller-context.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

export const buildAiRunToolContext = async ({
  authority,
  agentId,
}: {
  authority: RunAuthority;
  agentId: string | undefined;
}): Promise<ToolContext> => {
  const [{ workspace }, { workspaceCustomFlatApplication: application }] =
    await Promise.all([
      resolveWorkspaceMemberAuthContext({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      }),
      getAppProviderByClassName<ApplicationService>(
        'ApplicationService',
      ).findWorkspaceTwentyStandardAndCustomApplicationOrThrow({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      }),
    ]);
  const { authContext } =
    await getAppProviderByClassName<AgentRunCallerContextService>(
      'AgentRunCallerContextService',
    ).buildExecutionContext({
      workspace,
      identity: { authority, limits: [] },
      requestUserWorkspaceId: null,
      agentId,
      application,
      callerApplication: undefined,
    });

  return { workspaceId: SEED_APPLE_WORKSPACE_ID, authContext, application };
};
