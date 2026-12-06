import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  CREATE_CHANNEL,
  DELETE_CHANNEL,
  UPDATE_CHANNEL,
  setRoleAllChannelsAccess,
} from 'test/integration/graphql/suites/chat-channel/utils/chat-channel-test.util';
import { assertGraphQLSuccessfulResponse } from 'test/integration/graphql/utils/graphql-test-assertions.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

import { type MetadataEventEmitter } from 'src/engine/subscriptions/metadata-event/metadata-event-emitter';
import { type AgentChatThreadRuleSyncService } from 'src/engine/permissions/agent-chat-thread-access/services/agent-chat-thread-rule-sync.service';
import { type ChannelVisibilityRuleSyncService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-rule-sync.service';
import { type WorkspaceMemberIndividualRolePrincipal } from 'src/engine/permissions/workspace-member-individual-role/types/workspace-member-individual-role.type';
import { getWorkspaceMemberIndividualRoleUniversalIdentifier } from 'src/engine/permissions/workspace-member-individual-role/utils/get-workspace-member-individual-role-universal-identifier.util';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const { agentChatThread, agentChatThreadParticipant, message } =
  STANDARD_OBJECTS;

const JONY: WorkspaceMemberIndividualRolePrincipal = {
  type: 'userWorkspace',
  userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
};
const PHIL: WorkspaceMemberIndividualRolePrincipal = {
  type: 'userWorkspace',
  userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.PHIL,
};
const API_KEYS: WorkspaceMemberIndividualRolePrincipal = { type: 'apiKeys' };

const syncChatRules = () =>
  getAppProviderByClassName<AgentChatThreadRuleSyncService>(
    'AgentChatThreadRuleSyncService',
  ).syncWorkspace(SEED_APPLE_WORKSPACE_ID);

const syncMessageRules = () =>
  getAppProviderByClassName<ChannelVisibilityRuleSyncService>(
    'ChannelVisibilityRuleSyncService',
  ).syncWorkspace(SEED_APPLE_WORKSPACE_ID);

const setRuleAccess = async (value: boolean) => {
  await updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED,
    value,
    expectToFail: false,
  });
  await syncChatRules();
  await waitForRuleSync();
};

const waitForRuleSync = async () => {
  await getAppProviderByClassName<MetadataEventEmitter>(
    'MetadataEventEmitter',
  ).drain();
  await waitForAllJobsToFinish();
};

const findPrincipalRules = async ({
  principal,
  objectUniversalIdentifier,
}: {
  principal: WorkspaceMemberIndividualRolePrincipal;
  objectUniversalIdentifier: string;
}) => {
  const { rolesPermissions, flatRoleMaps, flatObjectMetadataMaps } =
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).getOrRecompute(SEED_APPLE_WORKSPACE_ID, [
      'rolesPermissions',
      'flatRoleMaps',
      'flatObjectMetadataMaps',
    ]);
  const roleId =
    flatRoleMaps.byUniversalIdentifier[
      getWorkspaceMemberIndividualRoleUniversalIdentifier({ principal })
    ]?.id;
  const objectMetadataId =
    flatObjectMetadataMaps.byUniversalIdentifier[objectUniversalIdentifier]?.id;

  if (!isDefined(roleId) || !isDefined(objectMetadataId)) {
    return [];
  }

  return (
    rolesPermissions[roleId]?.objects[objectMetadataId]
      ?.rowLevelRecordsPermissions ?? []
  ).map(({ predicates, canReadRecords }) => ({
    ...predicates[0],
    canReadRecords,
  }));
};

const findPrincipalChannelIds = async (
  principal: WorkspaceMemberIndividualRolePrincipal,
): Promise<string[]> =>
  (
    await findPrincipalRules({
      principal,
      objectUniversalIdentifier: agentChatThread.universalIdentifier,
    })
  ).flatMap(({ value }) => (Array.isArray(value) ? value : []));

describe('Chat rules written into individual roles (integration)', () => {
  let memberRoleId: string;
  let adminRoleId: string;
  let channelId: string | undefined;

  beforeAll(async () => {
    memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;
    adminRoleId = (await findOneRoleByLabel({ label: 'Admin' })).id;
    await setRoleAllChannelsAccess(memberRoleId, false);
  });

  afterAll(async () => {
    if (isDefined(channelId)) {
      await makeMetadataApiRequest({
        query: DELETE_CHANNEL,
        variables: { channelId },
      });
    }
    await setRoleAllChannelsAccess(memberRoleId, true);
    await setRuleAccess(false);
  });

  it('writes no chat rule while the flag is off', async () => {
    await setRuleAccess(false);

    expect(
      await findPrincipalRules({
        principal: JONY,
        objectUniversalIdentifier: agentChatThread.universalIdentifier,
      }),
    ).toEqual([]);
  });

  it('writes the chats a member owns, takes part in or shares a direct message in, and their own participant row, once the flag is on', async () => {
    await setRuleAccess(true);

    const threadRules = await findPrincipalRules({
      principal: JONY,
      objectUniversalIdentifier: agentChatThread.universalIdentifier,
    });

    expect(threadRules.every(({ canReadRecords }) => canReadRecords)).toBe(
      true,
    );

    const memberBoundRules = threadRules.filter(
      ({ workspaceMemberFieldMetadataId }) =>
        isDefined(workspaceMemberFieldMetadataId),
    );

    expect(memberBoundRules).toHaveLength(4);
    expect(
      memberBoundRules.filter(({ relationFieldMetadataId }) =>
        isDefined(relationFieldMetadataId),
      ),
    ).toHaveLength(1);
    expect(
      await findPrincipalRules({
        principal: JONY,
        objectUniversalIdentifier:
          agentChatThreadParticipant.universalIdentifier,
      }),
    ).toHaveLength(1);
  });

  it('writes no rule for a member whose roles do not grant AI', async () => {
    expect(
      await findPrincipalRules({
        principal: PHIL,
        objectUniversalIdentifier: agentChatThread.universalIdentifier,
      }),
    ).toEqual([]);
  });

  it('keeps the message rules when syncing chats, and the chat rules when syncing messages', async () => {
    const findJonyRules = async () => ({
      chat: await findPrincipalRules({
        principal: JONY,
        objectUniversalIdentifier: agentChatThread.universalIdentifier,
      }),
      message: await findPrincipalRules({
        principal: JONY,
        objectUniversalIdentifier: message.universalIdentifier,
      }),
    });

    await syncMessageRules();
    const rulesAfterMessageSync = await findJonyRules();

    expect(rulesAfterMessageSync.chat).not.toEqual([]);
    expect(rulesAfterMessageSync.message).not.toEqual([]);

    await syncChatRules();

    expect(await findJonyRules()).toEqual(rulesAfterMessageSync);
  });

  it('opens a channel to the members of the roles it is open to', async () => {
    const created = await makeMetadataApiRequest({
      query: CREATE_CHANNEL,
      variables: {
        input: { name: 'Rule sync channel', roleIds: [adminRoleId] },
      },
    });

    assertGraphQLSuccessfulResponse(created);
    channelId = created.body.data.createAgentChatChannel.id;
    await waitForRuleSync();

    expect(await findPrincipalChannelIds(JONY)).not.toContain(channelId);

    assertGraphQLSuccessfulResponse(
      await makeMetadataApiRequest({
        query: UPDATE_CHANNEL,
        variables: {
          channelId,
          input: { roleIds: [adminRoleId, memberRoleId] },
        },
      }),
    );
    await waitForRuleSync();

    expect(await findPrincipalChannelIds(JONY)).toContain(channelId);
  });

  it('lets API keys reach the chats of every channel, and only those', async () => {
    expect(await findPrincipalChannelIds(API_KEYS)).toContain(channelId);
    expect(
      await findPrincipalRules({
        principal: API_KEYS,
        objectUniversalIdentifier: agentChatThread.universalIdentifier,
      }),
    ).toEqual([expect.objectContaining({ canReadRecords: true })]);
  });

  it('follows a member moved to a role without AI, and back', async () => {
    const guestRoleId = (await findOneRoleByLabel({ label: 'Guest' })).id;
    const setJonyRole = async (roleId: string) => {
      await updateWorkspaceMemberRole({
        input: {
          roleId,
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        },
      });
      await waitForRuleSync();
    };

    await setJonyRole(guestRoleId);

    expect(
      await findPrincipalRules({
        principal: JONY,
        objectUniversalIdentifier: agentChatThread.universalIdentifier,
      }),
    ).toEqual([]);

    await setJonyRole(memberRoleId);

    expect(
      await findPrincipalRules({
        principal: JONY,
        objectUniversalIdentifier: agentChatThread.universalIdentifier,
      }),
    ).not.toEqual([]);
  });

  it('removes the chat rules once the flag is off again', async () => {
    await setRuleAccess(false);

    expect(
      await findPrincipalRules({
        principal: JONY,
        objectUniversalIdentifier: agentChatThread.universalIdentifier,
      }),
    ).toEqual([]);
    expect(
      await findPrincipalRules({
        principal: API_KEYS,
        objectUniversalIdentifier: agentChatThread.universalIdentifier,
      }),
    ).toEqual([]);
  });
});
