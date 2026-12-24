import {
  createCoreWorkflow,
  deleteCoreWorkflows,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { type BackfillWorkflowRunAsCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-workspace-command-1798051963137-backfill-workflow-run-as.command';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import {
  SEED_APPLE_WORKSPACE_ID,
  SEED_EMPTY_WORKSPACE_3_ID,
} from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

describe('2-76 backfill workflow run as (integration)', () => {
  const coreWorkflowIds: string[] = [];

  const createLegacyWorkflow = async ({
    hasCreator,
  }: {
    hasCreator: boolean;
  }) => {
    const { coreWorkflowId } = await createCoreWorkflow({ name: 'Legacy' });

    coreWorkflowIds.push(coreWorkflowId);
    await global.testDataSource.query(
      `UPDATE core."workflow"
       SET "runAs" = NULL,
           "createdByUserWorkspaceId" = CASE WHEN $2 THEN "createdByUserWorkspaceId" END
       WHERE id = $1`,
      [coreWorkflowId, hasCreator],
    );

    return coreWorkflowId;
  };

  const runCommand = async ({
    workspaceId,
    dataSource,
  }: Pick<RunOnWorkspaceArgs, 'workspaceId' | 'dataSource'>) => {
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(workspaceId, ['flatWorkflowMaps']);
    await getAppProviderByClassName<BackfillWorkflowRunAsCommand>(
      'BackfillWorkflowRunAsCommand',
    ).runOnWorkspace({
      workspaceId,
      dataSource,
      options: {},
      index: 0,
      total: 1,
    });
  };

  const readWorkflow = async (coreWorkflowId: string) => {
    const [workflow] = await global.testDataSource.query(
      `SELECT "workflow"."runAs", "roleTarget"."roleId"
       FROM core."workflow"
       LEFT JOIN core."roleTarget" ON "roleTarget"."workflowId" = "workflow".id
       WHERE "workflow".id = $1`,
      [coreWorkflowId],
    );

    return workflow;
  };

  afterAll(() => deleteCoreWorkflows({ coreWorkflowIds }));

  it('stores the access each workflow already has, and can run again', async () => {
    const adminRoleId = (await findOneRoleByLabel({ label: 'Admin' })).id;
    const createdWorkflowId = await createLegacyWorkflow({ hasCreator: true });
    const orphanWorkflowId = await createLegacyWorkflow({ hasCreator: false });

    const seededWorkspace = {
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      dataSource: global.testDataSource,
    };

    await runCommand(seededWorkspace);
    await runCommand(seededWorkspace);

    expect(await readWorkflow(createdWorkflowId)).toEqual({
      runAs: {
        authority: {
          type: 'workspaceMember',
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        },
        limits: [],
      },
      roleId: null,
    });
    expect(await readWorkflow(orphanWorkflowId)).toEqual({
      runAs: {
        authority: { type: 'workflow', workflowId: orphanWorkflowId },
        limits: [],
      },
      roleId: adminRoleId,
    });
  });

  it('skips a workspace that has no members table', async () => {
    await expect(
      runCommand({ workspaceId: SEED_EMPTY_WORKSPACE_3_ID }),
    ).resolves.toBeUndefined();
  });
});
