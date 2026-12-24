import {
  createCoreWorkflow,
  deleteCoreWorkflows,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { createRoleWithPermissionFlags } from 'test/integration/metadata/suites/role/utils/create-role-with-permission-flags.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { PermissionFlagType } from 'twenty-shared/constants';

import { type UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { type CoreWorkflowMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-mutation.workspace-service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const findRunAs = async (coreWorkflowId: string) => {
  const [workflow] = await global.testDataSource.query(
    `SELECT "runAs" FROM core."workflow" WHERE id = $1`,
    [coreWorkflowId],
  );

  return workflow.runAs;
};

describe('who a new workflow runs as (integration)', () => {
  const coreWorkflowIds: string[] = [];

  afterAll(() => deleteCoreWorkflows({ coreWorkflowIds }));

  it('is the member who creates it', async () => {
    const { coreWorkflowId } = await createCoreWorkflow({ name: 'Run as' });

    coreWorkflowIds.push(coreWorkflowId);

    expect(await findRunAs(coreWorkflowId)).toEqual({
      authority: {
        type: 'workspaceMember',
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      },
      limits: [],
    });
  });

  it('keeps the limits of the agent that creates it for a member', async () => {
    const agentRoleId = await createRoleWithPermissionFlags({
      permissionFlagKeys: [PermissionFlagType.WORKFLOWS],
    });
    const { data } = await createOneAgent({
      expectToFail: false,
      input: {
        label: 'Run as author agent',
        prompt: 'Create workflows',
        modelId: TEST_AI_MODEL_ID,
        roleId: agentRoleId,
      },
    });
    const agentId = data.createOneAgent.id;

    try {
      const memberAuthContext =
        await getAppProviderByClassName<UserWorkspaceAuthContextService>(
          'UserWorkspaceAuthContextService',
        ).resolveWorkspaceMember({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        });
      const { id: coreWorkflowId } =
        await getAppProviderByClassName<CoreWorkflowMutationWorkspaceService>(
          'CoreWorkflowMutationWorkspaceService',
        ).createWorkflow({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          authContext: { ...memberAuthContext, agentId },
          name: 'Run as',
        });

      coreWorkflowIds.push(coreWorkflowId);

      expect(await findRunAs(coreWorkflowId)).toEqual({
        authority: {
          type: 'workspaceMember',
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        },
        limits: [{ type: 'agent', agentId }],
      });
    } finally {
      await deleteOneAgent({ expectToFail: false, input: { id: agentId } });
      await deleteOneRole({
        expectToFail: false,
        input: { idToDelete: agentRoleId },
      });
    }
  });
});
