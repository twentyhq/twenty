import { parse } from 'graphql';
import {
  addParticipants,
  addParticipantsThroughApi,
  assign,
  buildFutureSnoozedUntil,
  findThreadParticipants,
  runInboxAction,
  runWithJonyReadingEveryChat,
  setUpChatThreadParticipantTests,
} from 'test/integration/graphql/suites/chat-thread-participant/utils/chat-thread-participant-test.util';
import {
  setUpChatChannelTests,
  waitForChatAccessRuleSync,
} from 'test/integration/graphql/suites/chat-channel/utils/chat-channel-test.util';
import {
  deleteThreadsJaneCannotDestroy,
  sendMessageAsJony,
} from 'test/integration/graphql/suites/chat-thread-participant/utils/inbox-attention-test.util';
import { assertGraphQLSuccessfulResponse } from 'test/integration/graphql/utils/graphql-test-assertions.util';
import { sendChatParticipationMessage } from 'test/integration/graphql/utils/send-chat-participation-message.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { listInboxThreadIds } from 'test/integration/utils/list-inbox-thread-ids.util';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const { JONY, PHIL } = WORKSPACE_MEMBER_DATA_SEED_IDS;

const READ_THREAD_ACCESS = parse(
  `query ReadThreadAccess($id: UUID!, $objectMetadataId: UUID!) {
    chatThread(id: $id) { id }
    recordPermissions(targets: [{ objectMetadataId: $objectMetadataId, recordId: $id }]) { permissions { canRead canUpdate } }
  }`,
);

const OPEN_DIRECT_MESSAGE = parse(
  `mutation OpenDirectMessage($workspaceMemberId: UUID!) { openDirectMessage(workspaceMemberId: $workspaceMemberId) }`,
);

const readThreadAccessAsJony = async (threadId: string) => {
  const { flatObjectMetadataMaps } =
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).getOrRecompute(SEED_APPLE_WORKSPACE_ID, ['flatObjectMetadataMaps']);

  return makeMetadataApiRequest(
    {
      query: READ_THREAD_ACCESS,
      variables: {
        id: threadId,
        objectMetadataId:
          flatObjectMetadataMaps.byUniversalIdentifier[
            STANDARD_OBJECTS.inboxThread.universalIdentifier
          ]?.id,
      },
    },
    APPLE_JONY_MEMBER_ACCESS_TOKEN,
  );
};

const expectJonyAccess = async ({
  threadId,
  ...permissions
}: {
  threadId: string;
  canRead: boolean;
  canUpdate: boolean;
}) => {
  const response = await readThreadAccessAsJony(threadId);

  expect(response.body.errors).toBeUndefined();
  expect(response.body.data.recordPermissions[0].permissions).toEqual(
    permissions,
  );
  expect(await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toContain(
    threadId,
  );
};

const expectNoJonyAccess = async (threadId: string) => {
  const response = await readThreadAccessAsJony(threadId);

  expect(response.body.errors[0].extensions.code).toBe('NOT_FOUND');
  expect(
    await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
  ).not.toContain(threadId);
};

const runInboxActionAsJony = async (action: string, threadId: string) =>
  assertGraphQLSuccessfulResponse(
    await runInboxAction(action, threadId, {
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      ...(action === 'SNOOZE'
        ? { snoozedUntil: buildFutureSnoozedUntil() }
        : {}),
    }),
  );

describe('Chat access of members and viewers', () => {
  const { createTestThread } = setUpChatThreadParticipantTests();
  const {
    createChannel,
    updateChannel,
    createThreadInChannel,
    closeMemberAllChannelsAccess,
  } = setUpChatChannelTests();
  const directMessageIds: string[] = [];

  afterEach(() => deleteThreadsJaneCannotDestroy(directMessageIds.splice(0)));

  it.each([
    'READ',
    'UNREAD',
    'ARCHIVE',
    'SNOOZE',
    'MOVE_TO_INBOX',
    'SUBSCRIBE',
    'UNSUBSCRIBE',
  ])(
    'gives a viewer no write access and no lasting access after %s',
    async (action) => {
      const threadId = await createTestThread();

      await runWithJonyReadingEveryChat(async () => {
        await runInboxActionAsJony(action, threadId);
        await expectJonyAccess({ threadId, canRead: true, canUpdate: false });
      });

      await expectNoJonyAccess(threadId);
    },
  );

  it('closes a direct message to a viewer who is not one of its two members', async () => {
    const response = await makeMetadataApiRequest({
      query: OPEN_DIRECT_MESSAGE,
      variables: { workspaceMemberId: PHIL },
    });

    assertGraphQLSuccessfulResponse(response);

    const threadId = response.body.data.openDirectMessage;

    directMessageIds.push(threadId);
    assertGraphQLSuccessfulResponse(
      await sendChatParticipationMessage({
        threadId,
        text: 'Hello Phil',
        shouldAssistantReply: false,
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      }),
    );

    await runWithJonyReadingEveryChat(async () => {
      await runInboxActionAsJony('READ', threadId);
      await expectJonyAccess({ threadId, canRead: true, canUpdate: false });
    });

    await expectNoJonyAccess(threadId);
  });

  it('closes a read channel chat with the channel', async () => {
    const { id: adminRoleId } = await findOneRoleByLabel({ label: 'Admin' });
    const memberRoleId = await closeMemberAllChannelsAccess();
    const channelId = await createChannel({
      roleIds: [adminRoleId, memberRoleId],
    });

    await waitForChatAccessRuleSync();

    const threadId = await createThreadInChannel(channelId);

    await runInboxActionAsJony('READ', threadId);
    await expectJonyAccess({ threadId, canRead: true, canUpdate: true });

    assertGraphQLSuccessfulResponse(
      await updateChannel(channelId, { roleIds: [adminRoleId] }),
    );
    await waitForChatAccessRuleSync();

    await expectNoJonyAccess(threadId);
  });

  it('keeps a channel chat open to a viewer who wrote in it', async () => {
    const { id: adminRoleId } = await findOneRoleByLabel({ label: 'Admin' });
    const memberRoleId = await closeMemberAllChannelsAccess();
    const channelId = await createChannel({
      roleIds: [adminRoleId, memberRoleId],
    });

    await waitForChatAccessRuleSync();

    const threadId = await createThreadInChannel(channelId);

    await runInboxActionAsJony('READ', threadId);
    await sendMessageAsJony(threadId);

    assertGraphQLSuccessfulResponse(
      await updateChannel(channelId, { roleIds: [adminRoleId] }),
    );
    await waitForChatAccessRuleSync();

    await expectJonyAccess({ threadId, canRead: true, canUpdate: true });
  });

  it.each([
    {
      name: 'added',
      makeMember: async (threadId: string) =>
        assertGraphQLSuccessfulResponse(
          await addParticipantsThroughApi({
            threadId,
            workspaceMemberIds: [JONY],
          }),
        ),
    },
    {
      name: 'mentioned',
      makeMember: (threadId: string) =>
        addParticipants({ threadId, workspaceMemberIds: [JONY] }),
    },
    {
      name: 'assigned',
      makeMember: async (threadId: string) =>
        assertGraphQLSuccessfulResponse(await assign(threadId, JONY)),
    },
  ])(
    'keeps a chat open to a viewer who was then $name',
    async ({ makeMember }) => {
      const threadId = await createTestThread();

      await runWithJonyReadingEveryChat(async () => {
        await runInboxActionAsJony('READ', threadId);
        await makeMember(threadId);
      });

      await expectJonyAccess({ threadId, canRead: true, canUpdate: true });

      await runInboxActionAsJony('UNSUBSCRIBE', threadId);
      await expectJonyAccess({ threadId, canRead: true, canUpdate: true });
      expect(
        (
          await findThreadParticipants(threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN)
        )?.some(({ workspaceMemberId }) => workspaceMemberId === JONY),
      ).toBe(true);
    },
  );
});
