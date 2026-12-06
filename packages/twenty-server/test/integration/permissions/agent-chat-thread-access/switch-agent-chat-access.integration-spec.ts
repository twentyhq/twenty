import { randomUUID } from 'node:crypto';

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
import { destroyAgentChatThread } from 'test/integration/utils/destroy-agent-chat-thread.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { listInboxThreadIds } from 'test/integration/utils/list-inbox-thread-ids.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

import { type SwitchAgentChatAccessCommand } from 'src/engine/metadata-modules/ai/ai-chat/commands/switch-agent-chat-access.command';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);
const { JONY, TIM } = WORKSPACE_MEMBER_DATA_SEED_IDS;

const switchAccess = async (to: 'rules' | 'shares') => {
  await getAppProviderByClassName<SwitchAgentChatAccessCommand>(
    'SwitchAgentChatAccessCommand',
  ).runOnWorkspace({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    options: { to },
    index: 0,
    total: 1,
  });
  await waitForAllJobsToFinish();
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

const findPrivateAndSharedRecordIds = async (recordIds: string[]) => {
  const privateRecords = await global.testDataSource.query(
    `SELECT id FROM ${SCHEMA}."inboxThread" WHERE id = ANY($1) AND "_isPrivate"
     UNION SELECT id FROM ${SCHEMA}."inboxMessage" WHERE id = ANY($1) AND "_isPrivate"`,
    [recordIds],
  );
  const sharedRecords = await global.testDataSource.query(
    `SELECT DISTINCT "recordId" AS id FROM ${SCHEMA}."recordShare" WHERE "recordId" = ANY($1)`,
    [recordIds],
  );

  return [privateRecords, sharedRecords].map((records: { id: string }[]) =>
    records.map(({ id }) => id).sort(),
  );
};

const deleteRoleChatPermissions = async () => {
  await global.testDataSource.query(
    `DELETE FROM core."objectPermission" WHERE "objectMetadataId" = $1`,
    [await findObjectMetadataIdByName('inboxThread')],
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

describe('Switch chat access command (integration)', () => {
  const threadIds: string[] = [];
  let channelId: string;
  let sharedThreadId: string;
  let unsharedThreadId: string;
  let channelThreadId: string;
  let directMessageThreadId: string;
  let directMessageId: string;

  const createThread = async (variables?: { channelId: string }) => {
    const { createChatThread } = await requestMetadata({
      query: CREATE_THREAD,
      variables,
    });

    threadIds.push(createChatThread.id);

    return createChatThread.id;
  };

  beforeAll(async () => {
    await deleteRoleChatPermissions();
    await revokeGuestRoleChatAccess();

    const { id: memberRoleId } = await findOneRoleByLabel({ label: 'Member' });
    const { createAgentChatChannel } = await requestMetadata({
      query: CREATE_CHANNEL,
      variables: {
        input: {
          name: `Switch access ${randomUUID()}`,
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
      `DELETE FROM ${SCHEMA}."recordShare" WHERE "recordId" = $1 AND "principalId" = $2`,
      [unsharedThreadId, JONY],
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
    await switchAccess('shares');
    await deleteRoleChatPermissions();

    for (const threadId of threadIds) {
      await destroyAgentChatThread({ threadId });
    }

    await global.testDataSource.query(
      `DELETE FROM ${SCHEMA}."recordShare" WHERE "recordId" = ANY($1)`,
      [[directMessageThreadId, directMessageId]],
    );
    await global.testDataSource.query(
      `DELETE FROM ${SCHEMA}."inboxThread" WHERE id = $1`,
      [directMessageThreadId],
    );

    await makeMetadataApiRequest({
      query: DELETE_CHANNEL,
      variables: { channelId },
    });
  });

  it('should keep who reaches each chat when switching to rules', async () => {
    await switchAccess('rules');
    await switchAccess('rules');

    const jonyThreadIds = await listInboxThreadIds(
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    expect(jonyThreadIds).toEqual(
      expect.arrayContaining([sharedThreadId, channelThreadId]),
    );
    expect(jonyThreadIds).not.toContain(unsharedThreadId);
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

  it('should share the chats again when switching back', async () => {
    const ruleThreadId = await createThread();

    await addJony(ruleThreadId);
    await switchAccess('shares');

    const jonyThreadIds = await listInboxThreadIds(
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    expect(jonyThreadIds).toEqual(
      expect.arrayContaining([sharedThreadId, channelThreadId, ruleThreadId]),
    );
    expect(jonyThreadIds).not.toContain(unsharedThreadId);

    expect(await findRoleLabelsWithoutChatAccess()).toEqual(['Guest']);

    const recordIds = [
      ...threadIds,
      directMessageThreadId,
      directMessageId,
    ].sort();

    expect(await findPrivateAndSharedRecordIds(recordIds)).toEqual([
      recordIds,
      recordIds,
    ]);
  });
});
