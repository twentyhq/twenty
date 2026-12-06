import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FeatureFlagKey } from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import {
  CREATE_CHANNEL,
  DELETE_CHANNEL,
} from 'test/integration/graphql/suites/chat-channel/utils/chat-channel-test.util';
import { assertGraphQLSuccessfulResponse } from 'test/integration/graphql/utils/graphql-test-assertions.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

import { type AgentChatThreadRuleSyncService } from 'src/engine/permissions/agent-chat-thread-access/services/agent-chat-thread-rule-sync.service';
import { getWorkspaceMemberIndividualRoleUniversalIdentifier } from 'src/engine/permissions/workspace-member-individual-role/utils/get-workspace-member-individual-role-universal-identifier.util';
import { type MetadataEventEmitter } from 'src/engine/subscriptions/metadata-event/metadata-event-emitter';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';

const { agentChatThread, message, calendarEvent } = STANDARD_OBJECTS;

const syncRules = (
  syncServiceName:
    | 'AgentChatThreadRuleSyncService'
    | 'MessageChannelRuleSyncService'
    | 'CalendarChannelRuleSyncService',
) =>
  getAppProviderByClassName<
    Pick<AgentChatThreadRuleSyncService, 'syncWorkspace'>
  >(syncServiceName).syncWorkspace(SEED_APPLE_WORKSPACE_ID);

const setRuleAccess = async (value: boolean) => {
  await updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED,
    value,
    expectToFail: false,
  });
  await syncRules('AgentChatThreadRuleSyncService');
};

const findJonyRules = async ({
  universalIdentifier,
}: {
  universalIdentifier: string;
}) => {
  const { rolesPermissions, flatRoleMaps, flatObjectMetadataMaps } =
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).getOrRecompute(SEED_APPLE_WORKSPACE_ID, [
      'rolesPermissions',
      'flatRoleMaps',
      'flatObjectMetadataMaps',
    ]);
  const role =
    flatRoleMaps.byUniversalIdentifier[
      getWorkspaceMemberIndividualRoleUniversalIdentifier({
        principal: {
          type: 'userWorkspace',
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
        },
      })
    ];
  const objectMetadata =
    flatObjectMetadataMaps.byUniversalIdentifier[universalIdentifier];

  assertIsDefinedOrThrow(role);
  assertIsDefinedOrThrow(objectMetadata);

  return (
    rolesPermissions[role.id]?.objects[objectMetadata.id]
      ?.rowLevelRecordsPermissions ?? []
  );
};

describe('chat rule sync (integration)', () => {
  let channelId: string;

  beforeAll(async () => {
    await setRuleAccess(true);
  });

  afterAll(async () => {
    await makeMetadataApiRequest({
      query: DELETE_CHANNEL,
      variables: { channelId },
    });
    await setRuleAccess(false);
  });

  it('should let a member read the chats of a channel opened to their role', async () => {
    const { id: memberRoleId } = await findOneRoleByLabel({ label: 'Member' });
    const response = await makeMetadataApiRequest({
      query: CREATE_CHANNEL,
      variables: {
        input: { name: 'Rule sync channel', roleIds: [memberRoleId] },
      },
    });

    assertGraphQLSuccessfulResponse(response);
    channelId = response.body.data.createAgentChatChannel.id;
    await getAppProviderByClassName<MetadataEventEmitter>(
      'MetadataEventEmitter',
    ).drain();
    await waitForAllJobsToFinish();

    expect(await findJonyRules(agentChatThread)).toContainEqual(
      expect.objectContaining({
        canReadRecords: true,
        predicates: [
          expect.objectContaining({
            value: expect.arrayContaining([channelId]),
          }),
        ],
      }),
    );
  });

  it('should only touch the rules of its own objects', async () => {
    await syncRules('MessageChannelRuleSyncService');
    await syncRules('CalendarChannelRuleSyncService');
    await syncRules('MessageChannelRuleSyncService');

    expect(await findJonyRules(agentChatThread)).not.toEqual([]);
    expect(await findJonyRules(calendarEvent)).not.toEqual([]);

    await setRuleAccess(false);

    expect(await findJonyRules(agentChatThread)).toEqual([]);
    expect(await findJonyRules(message)).not.toEqual([]);
    expect(await findJonyRules(calendarEvent)).not.toEqual([]);
  });
});
