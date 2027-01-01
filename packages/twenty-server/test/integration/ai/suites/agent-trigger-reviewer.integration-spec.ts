import { randomUUID } from 'node:crypto';

import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { updateOneAgent } from 'test/integration/metadata/suites/agent/utils/update-one-agent.util';
import { createRoleWithPermissionFlags } from 'test/integration/metadata/suites/role/utils/create-role-with-permission-flags.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { type AgentHumanReview } from 'twenty-shared/ai';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { type FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type AgentTriggerConversationService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-conversation.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const workspaceId = SEED_APPLE_WORKSPACE_ID;
const schema = getWorkspaceSchemaName(workspaceId);

const memberReview: AgentHumanReview = {
  reviewer: {
    type: 'WORKSPACE_MEMBER',
    workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
  },
  instructions: 'Before emailing a customer',
};

const buildChannelReview = (inboxChannelId: string): AgentHumanReview => ({
  reviewer: { type: 'INBOX_CHANNEL', inboxChannelId },
});

describe('Reviewer of a triggered agent (integration)', () => {
  const threadIds = new Set<string>();
  let agentId: string;
  let agentApplicationId: string;
  let channelId: string;

  beforeAll(async () => {
    const { data } = await createOneAgent({
      expectToFail: false,
      input: {
        humanReview: null,
        label: 'Reviewed Agent',
        prompt: 'Follow up with leads',
        modelId: TEST_AI_MODEL_ID,
      },
    });

    agentId = data.createOneAgent.id;

    const [agent] = await global.testDataSource.query(
      `SELECT "applicationId" FROM core.agent WHERE id = $1`,
      [agentId],
    );

    agentApplicationId = agent.applicationId;

    // open to no role, so only roles that access every channel can use it
    const { result } = await executeToolThroughMcp<{ id: string }>({
      toolName: 'create_inbox_channel',
      toolArguments: { name: `Agent reviewers ${randomUUID().slice(0, 8)}` },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    jestExpectToBeDefined(result?.id);
    channelId = result.id;
  });

  afterEach(async () => {
    jest.restoreAllMocks();

    // the agent owns these threads, so no member can destroy them through the API
    await global.testDataSource.query(
      `DELETE FROM "${schema}"."inboxThread" WHERE id = ANY($1)`,
      [[...threadIds]],
    );

    threadIds.clear();
  });

  afterAll(async () => {
    await deleteOneAgent({ expectToFail: false, input: { id: agentId } });
    await executeToolThroughMcp({
      toolName: 'delete_inbox_channel',
      toolArguments: { id: channelId },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });
  });

  const openConversation = (humanReview: AgentHumanReview | null) =>
    getAppProviderByClassName<AgentTriggerConversationService>(
      'AgentTriggerConversationService',
    ).openConversation({
      workspaceId,
      agent: {
        id: agentId,
        applicationId: agentApplicationId,
        label: 'Reviewed Agent',
        humanReview,
      },
      trigger: {
        universalIdentifier: randomUUID(),
        conversation: { scope: 'TRIGGER' },
      },
    });

  const findThread = async (threadId: string) => {
    const [thread] = await global.testDataSource.query(
      `SELECT "workspaceMemberId", "channelId" FROM "${schema}"."inboxThread" WHERE id = $1`,
      [threadId],
    );

    return thread;
  };

  it('opens the conversation of a member who reviews', async () => {
    const { conversation, humanReview } = await openConversation(memberReview);

    threadIds.add(conversation.threadId);

    expect(humanReview).toEqual(memberReview);
    expect(await findThread(conversation.threadId)).toMatchObject({
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
    });
  });

  it('opens the conversation in the channel that reviews', async () => {
    const channelReview = buildChannelReview(channelId);
    const { conversation, humanReview } = await openConversation(channelReview);

    threadIds.add(conversation.threadId);

    expect(humanReview).toEqual(channelReview);
    expect(await findThread(conversation.threadId)).toMatchObject({
      channelId,
    });
  });

  it.each([
    ['the agent has none', null],
    ['the channel is gone', buildChannelReview(randomUUID())],
    [
      'the member is gone',
      {
        reviewer: {
          type: 'WORKSPACE_MEMBER' as const,
          workspaceMemberId: randomUUID(),
        },
      },
    ],
  ])('goes on without a reviewer when %s', async (_, review) => {
    const { conversation, humanReview } = await openConversation(review);

    expect(humanReview).toBeNull();
    expect(await findThread(conversation.threadId)).toBeUndefined();
  });

  it('goes on without a reviewer when the inbox is off', async () => {
    const featureFlagService =
      getAppProviderByClassName<FeatureFlagService>('FeatureFlagService');
    const isFeatureEnabled =
      featureFlagService.isFeatureEnabled.bind(featureFlagService);

    jest
      .spyOn(featureFlagService, 'isFeatureEnabled')
      .mockImplementation(async (key, flagWorkspaceId) =>
        key === FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED
          ? false
          : isFeatureEnabled(key, flagWorkspaceId),
      );

    const { humanReview } = await openConversation(memberReview);

    expect(humanReview).toBeNull();
  });

  describe('picked by someone who can edit agents but not open the channel', () => {
    let memberRoleId: string;
    let agentEditorRoleId: string;

    const assignRoleToJony = (roleId: string) =>
      updateWorkspaceMemberRole({
        input: {
          roleId,
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        },
        expectToFail: false,
      });

    beforeAll(async () => {
      memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;
      agentEditorRoleId = await createRoleWithPermissionFlags({
        permissionFlagKeys: [
          PermissionFlagType.AI,
          PermissionFlagType.AI_SETTINGS,
        ],
      });
      await assignRoleToJony(agentEditorRoleId);
    });

    afterAll(async () => {
      await assignRoleToJony(memberRoleId);
      await deleteOneRole({
        input: { idToDelete: agentEditorRoleId },
        expectToFail: false,
      });
    });

    it('refuses the channel, and leaves one already picked in place', async () => {
      const input = { id: agentId, humanReview: buildChannelReview(channelId) };

      const { errors } = await updateOneAgent({
        expectToFail: true,
        input,
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      });

      expect(errors[0].message).toBe('Chat channel not found');

      const { data } = await updateOneAgent({
        expectToFail: false,
        input,
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(data.updateOneAgent.humanReview).toEqual(input.humanReview);

      const { data: editedData } = await updateOneAgent({
        expectToFail: false,
        input: { ...input, prompt: 'Follow up with every lead' },
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      });

      expect(editedData.updateOneAgent.humanReview).toEqual(input.humanReview);
    });
  });
});
