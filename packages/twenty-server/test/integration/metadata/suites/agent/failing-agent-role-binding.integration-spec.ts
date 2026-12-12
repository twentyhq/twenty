import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { findOneAgent } from 'test/integration/metadata/suites/agent/utils/find-one-agent.util';
import { updateOneAgent } from 'test/integration/metadata/suites/agent/utils/update-one-agent.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { upsertPermissionFlags } from 'test/integration/metadata/suites/role-permission-flag/utils/upsert-permission-flags.util';
import { PermissionFlagType } from 'twenty-shared/constants';

import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const assignMemberRole = async (roleId: string) => {
  const { errors } = await updateWorkspaceMemberRole({
    input: {
      roleId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    },
  });

  expect(errors).toBeUndefined();
};

describe('Agent role binding without the ROLES permission should fail', () => {
  let originalMemberRoleId: string;
  let aiSettingsRoleId: string;
  let roleToBindId: string;
  let agentId: string;

  beforeAll(async () => {
    originalMemberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;

    const aiSettingsRole = await createOneRole({
      input: { label: 'Agent settings editor' },
    });

    expect(aiSettingsRole.errors).toBeUndefined();
    aiSettingsRoleId = aiSettingsRole.data.createOneRole.id;

    const roleToBind = await createOneRole({
      input: { label: 'Role bound to agent' },
    });

    expect(roleToBind.errors).toBeUndefined();
    roleToBindId = roleToBind.data.createOneRole.id;

    const permissionResponse = await upsertPermissionFlags({
      input: {
        roleId: aiSettingsRoleId,
        permissionFlagKeys: [
          PermissionFlagType.AI,
          PermissionFlagType.AI_SETTINGS,
        ],
      },
    });

    expect(permissionResponse.errors).toBeUndefined();
    await assignMemberRole(aiSettingsRoleId);

    const { data } = await createOneAgent({
      expectToFail: false,
      input: {
        label: 'Agent Without Role',
        prompt: 'Test prompt',
        modelId: TEST_AI_MODEL_ID,
      },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    agentId = data.createOneAgent.id;
  });

  afterAll(async () => {
    await deleteOneAgent({ expectToFail: false, input: { id: agentId } });
    await assignMemberRole(originalMemberRoleId);

    for (const roleId of [aiSettingsRoleId, roleToBindId]) {
      const { errors } = await deleteOneRole({
        input: { idToDelete: roleId },
      });

      expect(errors).toBeUndefined();
    }
  });

  it('when creating an agent with a role', async () => {
    const { errors } = await createOneAgent({
      expectToFail: true,
      input: {
        label: 'Agent With Bound Role',
        prompt: 'Test prompt',
        modelId: TEST_AI_MODEL_ID,
        roleId: roleToBindId,
      },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.FORBIDDEN);
  });

  it('when updating the role of an agent', async () => {
    const { errors } = await updateOneAgent({
      expectToFail: true,
      input: { id: agentId, roleId: roleToBindId },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.FORBIDDEN);

    const { data } = await findOneAgent({
      expectToFail: false,
      input: { id: agentId },
    });

    expect(data.findOneAgent.roleId).toBeNull();
  });
});
