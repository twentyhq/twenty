import {
  createCoreWorkflow,
  deleteCoreWorkflows,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { createRoleWithPermissionFlags } from 'test/integration/metadata/suites/role/utils/create-role-with-permission-flags.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { PermissionFlagType } from 'twenty-shared/constants';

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
        runAs: { type: 'workflow', workflowId: coreWorkflowId },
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
        runAs: { type: 'workflow', workflowId: coreWorkflowId },
        roleId: workflowBuilderRoleId,
      },
    ]);
  });
});
