import { parse } from 'graphql';
import { FeatureFlagKey } from 'twenty-shared/types';

import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { assertGraphQLSuccessfulResponse } from 'test/integration/graphql/utils/graphql-test-assertions.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { destroyAgentChatThread } from 'test/integration/utils/destroy-agent-chat-thread.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { listInboxThreadIds } from 'test/integration/utils/list-inbox-thread-ids.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { setObjectRecordsPermissions } from 'test/integration/metadata/suites/object-permission/utils/set-object-records-permissions.util';

import { type AgentChatThreadRuleSyncService } from 'src/engine/permissions/agent-chat-thread-access/services/agent-chat-thread-rule-sync.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const CREATE_THREAD = parse(
  'mutation CreateThread { createChatThread { id } }',
);

const ADD_PARTICIPANTS = parse(
  'mutation AddParticipants($input: AddAgentChatThreadParticipantsInput!) { addAgentChatThreadParticipants(input: $input) }',
);

const OPEN_DIRECT_MESSAGE = parse(
  'mutation OpenDirectMessage($workspaceMemberId: UUID!) { openDirectMessage(workspaceMemberId: $workspaceMemberId) }',
);

const setRuleAccess = async (value: boolean) => {
  await updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED,
    value,
    expectToFail: false,
  });
  await getAppProviderByClassName<AgentChatThreadRuleSyncService>(
    'AgentChatThreadRuleSyncService',
  ).syncWorkspace(SEED_APPLE_WORKSPACE_ID);
  await waitForAllJobsToFinish();
};

const setMemberRoleChatAccess = async (isGranted: boolean) => {
  const { id: roleId } = await findOneRoleByLabel({ label: 'Member' });

  await setObjectRecordsPermissions({
    roleId,
    objectPermission: {
      objectMetadataId: await findObjectMetadataIdByName('inboxThread'),
      canReadObjectRecords: isGranted,
      canUpdateObjectRecords: isGranted,
      canSoftDeleteObjectRecords: isGranted,
      canDestroyObjectRecords: isGranted,
    },
  });
};

const findSharesAndPrivateRows = (threadId: string) =>
  global.testDataSource.query(
    `WITH chat_record AS (
       SELECT id, "_isPrivate" FROM ${SCHEMA}."inboxThread" WHERE id = $1
       UNION ALL
       SELECT id, "_isPrivate" FROM ${SCHEMA}."inboxThreadParticipant" WHERE "threadId" = $1
     )
     SELECT id FROM chat_record WHERE "_isPrivate"
     UNION ALL
     SELECT share.id FROM ${SCHEMA}."recordShare" share JOIN chat_record ON chat_record.id = share."recordId"`,
    [threadId],
  );

describe('Chats reached through access rules (integration)', () => {
  const threadIds: string[] = [];

  const createThread = async (): Promise<string> => {
    const response = await makeMetadataApiRequest({ query: CREATE_THREAD });

    assertGraphQLSuccessfulResponse(response);
    threadIds.push(response.body.data.createChatThread.id);

    return response.body.data.createChatThread.id;
  };

  beforeAll(async () => {
    await setMemberRoleChatAccess(false);
    await setRuleAccess(true);
  });

  afterAll(async () => {
    for (const threadId of threadIds) {
      await destroyAgentChatThread({
        threadId,
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });
    }
    await setRuleAccess(false);
    await setMemberRoleChatAccess(true);
  });

  it('should open a chat to a member once they take part in it, without any share', async () => {
    const threadId = await createThread();

    expect(
      await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).not.toContain(threadId);

    assertGraphQLSuccessfulResponse(
      await makeMetadataApiRequest({
        query: ADD_PARTICIPANTS,
        variables: {
          input: {
            threadId,
            workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
          },
        },
      }),
    );

    expect(await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toContain(
      threadId,
    );
    expect(await findSharesAndPrivateRows(threadId)).toEqual([]);
  });

  it('should keep a direct message between its two members', async () => {
    const response = await makeMetadataApiRequest({
      query: OPEN_DIRECT_MESSAGE,
      variables: { workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM },
    });

    assertGraphQLSuccessfulResponse(response);

    const threadId = response.body.data.openDirectMessage;

    threadIds.push(threadId);

    await makeMetadataApiRequest({
      query: ADD_PARTICIPANTS,
      variables: {
        input: {
          threadId,
          workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
        },
      },
    });

    expect(
      await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).not.toContain(threadId);
    expect(await findSharesAndPrivateRows(threadId)).toEqual([]);
  });

  it('should create a chat through the record API without any share', async () => {
    const response = await makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: 'inboxThread',
        gqlFields: 'id',
        data: { workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE },
      }),
    );

    assertGraphQLSuccessfulResponse(response);

    const threadId = response.body.data.createInboxThread.id;

    threadIds.push(threadId);

    expect(await findSharesAndPrivateRows(threadId)).toEqual([]);
    expect(
      await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).not.toContain(threadId);
  });
});
