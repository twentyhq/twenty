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
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { PermissionFlagType } from 'twenty-shared/constants';

import { type UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { type CoreWorkflowMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-mutation.workspace-service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const assignRoleToJony = (roleId: string) =>
  updateWorkspaceMemberRole({
    expectToFail: false,
    input: { workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY, roleId },
  });

const findRunAsAndRoleId = (coreWorkflowId: string) =>
  global.testDataSource.query(
    `SELECT "workflow"."runAs", "roleTarget"."roleId"
     FROM core."workflow"
     JOIN core."roleTarget" ON "roleTarget"."workflowId" = "workflow".id
     WHERE "workflow".id = $1`,
    [coreWorkflowId],
  );

describe('who a new workflow runs as (integration)', () => {
  const coreWorkflowIds: string[] = [];

  let adminRoleId: string;
  let memberRoleId: string;
  let workflowBuilderRoleId: string;

  beforeAll(async () => {
    adminRoleId = (await findOneRoleByLabel({ label: 'Admin' })).id;
    memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;
    workflowBuilderRoleId = await createRoleWithPermissionFlags({
      permissionFlagKeys: [PermissionFlagType.WORKFLOWS],
    });
    await assignRoleToJony(workflowBuilderRoleId);
  });

  afterAll(async () => {
    await deleteCoreWorkflows({ coreWorkflowIds });
    await assignRoleToJony(memberRoleId);
    await deleteOneRole({
      expectToFail: false,
      input: { idToDelete: workflowBuilderRoleId },
    });
  });

  it('starts with the role of the admin who creates it', async () => {
    const { coreWorkflowId } = await createCoreWorkflow({ name: 'Run as' });

    coreWorkflowIds.push(coreWorkflowId);

    expect(await findRunAsAndRoleId(coreWorkflowId)).toEqual([
      {
        runAs: {
          authority: { type: 'workflow', workflowId: coreWorkflowId },
          limits: [],
        },
        roleId: adminRoleId,
      },
    ]);
  });

  it('starts with the custom role of the member who creates it', async () => {
    const { coreWorkflowId } = await createCoreWorkflow({
      name: 'Run as',
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    coreWorkflowIds.push(coreWorkflowId);

    expect(await findRunAsAndRoleId(coreWorkflowId)).toEqual([
      {
        runAs: {
          authority: { type: 'workflow', workflowId: coreWorkflowId },
          limits: [],
        },
        roleId: workflowBuilderRoleId,
      },
    ]);
  });

  it('keeps the limits of the agent that creates it for a member', async () => {
    const { data } = await createOneAgent({
      expectToFail: false,
      input: {
        label: 'Run as author agent',
        prompt: 'Create workflows',
        modelId: TEST_AI_MODEL_ID,
        roleId: workflowBuilderRoleId,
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

      expect(await findRunAsAndRoleId(coreWorkflowId)).toEqual([
        {
          runAs: {
            authority: { type: 'workflow', workflowId: coreWorkflowId },
            limits: [{ type: 'agent', agentId }],
          },
          roleId: adminRoleId,
        },
      ]);
    } finally {
      await deleteOneAgent({ expectToFail: false, input: { id: agentId } });
    }
  });
});
