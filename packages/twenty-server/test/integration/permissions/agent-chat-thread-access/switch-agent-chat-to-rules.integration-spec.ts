import { randomUUID } from 'node:crypto';

import { FeatureFlagKey } from 'twenty-shared/types';

import { OPEN_DIRECT_MESSAGE } from 'test/integration/ai/utils/open-direct-message-mutation.constant';
import {
  CREATE_CHANNEL,
  CREATE_THREAD,
  DELETE_CHANNEL,
} from 'test/integration/graphql/suites/chat-channel/utils/chat-channel-test.util';
import { ADD_PARTICIPANTS } from 'test/integration/graphql/suites/chat-thread-participant/utils/chat-thread-participant-test.util';
import { assertGraphQLSuccessfulResponse } from 'test/integration/graphql/utils/graphql-test-assertions.util';
import { setObjectRecordsPermissions } from 'test/integration/metadata/suites/object-permission/utils/set-object-records-permissions.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { listInboxThreadIds } from 'test/integration/utils/list-inbox-thread-ids.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

import { type SwitchAgentChatToRulesCommand } from 'src/engine/metadata-modules/ai/ai-chat/commands/switch-agent-chat-to-rules.command';
import { AGENT_CHAT_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/agent-chat-thread-access/constants/agent-chat-object-universal-identifiers.constant';
import { type AgentChatThreadRuleSyncService } from 'src/engine/permissions/agent-chat-thread-access/services/agent-chat-thread-rule-sync.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);
const { JANE, JONY, TIM } = WORKSPACE_MEMBER_DATA_SEED_IDS;

const CHAT_TABLE_NAMES = [
  'inboxThread',
  'inboxThreadParticipant',
  'agentTurn',
  'inboxMessage',
  'inboxMessagePart',
];

const CHAT_OBJECT_IDS_QUERY = `SELECT id FROM core."objectMetadata" WHERE "workspaceId" = $1 AND "universalIdentifier" = ANY($2)`;

const switchToRules = async () => {
  await getAppProviderByClassName<SwitchAgentChatToRulesCommand>(
    'SwitchAgentChatToRulesCommand',
  ).runOnWorkspace({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    options: {},
    index: 0,
    total: 1,
  });
  await waitForAllJobsToFinish();
};

const chatObjectParameters = [
  SEED_APPLE_WORKSPACE_ID,
  AGENT_CHAT_OBJECT_UNIVERSAL_IDENTIFIERS,
];

const saveSeededChatShares = async () => {
  const shares = await global.testDataSource.query(
    `SELECT * FROM ${SCHEMA}."recordShare" WHERE "objectMetadataId" IN (${CHAT_OBJECT_IDS_QUERY})`,
    chatObjectParameters,
  );
  const privateRecordIdsByTableName = new Map<string, string[]>();

  for (const tableName of CHAT_TABLE_NAMES) {
    const records = await global.testDataSource.query(
      `SELECT id FROM ${SCHEMA}."${tableName}" WHERE "_isPrivate"`,
    );

    privateRecordIdsByTableName.set(
      tableName,
      records.map(({ id }: { id: string }) => id),
    );
  }

  return async () => {
    for (const [tableName, recordIds] of privateRecordIdsByTableName) {
      await global.testDataSource.query(
        `UPDATE ${SCHEMA}."${tableName}" SET "_isPrivate" = true WHERE id = ANY($1)`,
        [recordIds],
      );
    }

    await global.testDataSource.query(
      `INSERT INTO ${SCHEMA}."recordShare" SELECT * FROM json_populate_recordset(null::${SCHEMA}."recordShare", $1) ON CONFLICT DO NOTHING`,
      [JSON.stringify(shares)],
    );
  };
};

const turnRuleAccessOff = async () => {
  await updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED,
    value: false,
    expectToFail: false,
  });
  await getAppProviderByClassName<AgentChatThreadRuleSyncService>(
    'AgentChatThreadRuleSyncService',
  ).syncWorkspace(SEED_APPLE_WORKSPACE_ID);
};

const requestMetadata = async (
  operation: Parameters<typeof makeMetadataApiRequest>[0],
) => {
  const response = await makeMetadataApiRequest(operation);

  assertGraphQLSuccessfulResponse(response);

  return response.body.data;
};

const addJony = (threadId: string) =>
  requestMetadata({
    query: ADD_PARTICIPANTS,
    variables: { input: { threadId, workspaceMemberIds: [JONY] } },
  });

const findParticipantMemberIds = async (
  threadId: string,
): Promise<string[]> => {
  const participants = await global.testDataSource.query(
    `SELECT "workspaceMemberId" FROM ${SCHEMA}."inboxThreadParticipant" WHERE "threadId" = $1`,
    [threadId],
  );

  return participants
    .map(
      ({ workspaceMemberId }: { workspaceMemberId: string }) =>
        workspaceMemberId,
    )
    .sort();
};

const findPrivateAndSharedRecordIds = async (recordIds: string[]) => {
  const privateRecords = await global.testDataSource.query(
    `SELECT id FROM ${SCHEMA}."inboxThread" WHERE id = ANY($1) AND "_isPrivate"
     UNION SELECT id FROM ${SCHEMA}."inboxMessage" WHERE id = ANY($1) AND "_isPrivate"`,
    [recordIds],
  );
  const sharedRecords = await global.testDataSource.query(
    `SELECT DISTINCT "recordId" AS id FROM ${SCHEMA}."recordShare" WHERE "recordId" = ANY($1) AND "deletedAt" IS NULL`,
    [recordIds],
  );

  return [privateRecords, sharedRecords].map((records: { id: string }[]) =>
    records.map(({ id }) => id).sort(),
  );
};

const deleteRoleChatPermissions = async () => {
  await global.testDataSource.query(
    `DELETE FROM core."objectPermission" WHERE "objectMetadataId" IN (${CHAT_OBJECT_IDS_QUERY})`,
    chatObjectParameters,
  );
  await getAppProviderByClassName<WorkspaceCacheService>(
    'WorkspaceCacheService',
  ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
    'flatObjectPermissionMaps',
    'flatObjectMetadataMaps',
    'flatRoleMaps',
    'rolesPermissions',
  ]);
};

const revokeGuestRoleChatAccess = async () =>
  setObjectRecordsPermissions({
    roleId: (await findOneRoleByLabel({ label: 'Guest' })).id,
    objectPermission: {
      objectMetadataId: await findObjectMetadataIdByName('inboxThread'),
      canReadObjectRecords: false,
      canUpdateObjectRecords: false,
      canSoftDeleteObjectRecords: false,
      canDestroyObjectRecords: false,
    },
  });

const findRoleLabelsWithoutChatAccess = async (): Promise<string[]> => {
  const roles = await global.testDataSource.query(
    `SELECT role.label FROM core."objectPermission" permission
     JOIN core."role" role ON role.id = permission."roleId"
     WHERE permission."objectMetadataId" = $1
       AND permission."canReadObjectRecords" = false
       AND role."canBeAssignedToUsers"`,
    [await findObjectMetadataIdByName('inboxThread')],
  );

  return roles.map(({ label }: { label: string }) => label);
};

// TODO(@charlesBochet): remove with the agent-chat:switch-to-rules command once every workspace reaches chats through access rules
describe('Switch chats to access rules command (integration)', () => {
  const threadIds: string[] = [];
  let channelId: string;
  let sharedThreadId: string;
  let unsharedThreadId: string;
  let channelThreadId: string;
  let directMessageThreadId: string;
  let directMessageId: string;
  let restoreSeededChatShares: () => Promise<void>;

  const createThread = async (variables?: { channelId: string }) => {
    const { createChatThread } = await requestMetadata({
      query: CREATE_THREAD,
      variables,
    });

    threadIds.push(createChatThread.id);

    return createChatThread.id;
  };

  beforeAll(async () => {
    restoreSeededChatShares = await saveSeededChatShares();
    await deleteRoleChatPermissions();
    await revokeGuestRoleChatAccess();

    const { id: memberRoleId } = await findOneRoleByLabel({ label: 'Member' });
    const { createAgentChatChannel } = await requestMetadata({
      query: CREATE_CHANNEL,
      variables: {
        input: {
          name: `Switch to rules ${randomUUID()}`,
          roleIds: [memberRoleId],
        },
      },
    });

    channelId = createAgentChatChannel.id;
    sharedThreadId = await createThread();
    unsharedThreadId = await createThread();
    channelThreadId = await createThread({ channelId });

    await addJony(sharedThreadId);
    await addJony(unsharedThreadId);
    await global.testDataSource.query(
      `UPDATE ${SCHEMA}."recordShare" SET "deletedAt" = now() WHERE "recordId" = $1 AND "principalId" = $2`,
      [unsharedThreadId, JONY],
    );
    await global.testDataSource.query(
      `INSERT INTO ${SCHEMA}."inboxThreadParticipant" ("threadId", "workspaceMemberId", "_isPrivate") VALUES ($1, $2, false)`,
      [unsharedThreadId, TIM],
    );

    const { openDirectMessage } = await requestMetadata({
      query: OPEN_DIRECT_MESSAGE,
      variables: { workspaceMemberId: TIM },
    });

    directMessageThreadId = openDirectMessage;
    [{ id: directMessageId }] = await global.testDataSource.query(
      `INSERT INTO ${SCHEMA}."inboxMessage" ("threadId", role) VALUES ($1, 'user') RETURNING id`,
      [directMessageThreadId],
    );
  });

  afterAll(async () => {
    await global.testDataSource.query(
      `DELETE FROM ${SCHEMA}."inboxThread" WHERE id = ANY($1)`,
      [[...threadIds, directMessageThreadId]],
    );
    await global.testDataSource.query(
      `DELETE FROM ${SCHEMA}."recordShare" WHERE "recordId" = ANY($1)`,
      [threadIds],
    );
    await restoreSeededChatShares();
    await turnRuleAccessOff();
    await deleteRoleChatPermissions();
    await makeMetadataApiRequest({
      query: DELETE_CHANNEL,
      variables: { channelId },
    });
  });

  it('should keep who reaches each chat ', async () => {
    await switchToRules();
    await switchToRules();

    const jonyThreadIds = await listInboxThreadIds(
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    expect(jonyThreadIds).toEqual(
      expect.arrayContaining([sharedThreadId, channelThreadId]),
    );
    expect(jonyThreadIds).not.toContain(unsharedThreadId);
    expect(await findParticipantMemberIds(unsharedThreadId)).toEqual(
      [JANE, TIM].sort(),
    );
    expect(await findRoleLabelsWithoutChatAccess()).toEqual(
      expect.arrayContaining(['Guest', 'Member']),
    );
    expect(
      await findPrivateAndSharedRecordIds([
        ...threadIds,
        directMessageThreadId,
        directMessageId,
      ]),
    ).toEqual([[], []]);
  });
});
