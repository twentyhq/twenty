import { randomUUID } from 'node:crypto';

import { parse } from 'graphql';
import { configureChatParticipationModels } from 'test/integration/ai/utils/configure-chat-participation-models.util';
import { createChatParticipationTestContext } from 'test/integration/ai/utils/create-chat-participation-test-context.util';
import { assign } from 'test/integration/graphql/suites/chat-thread-participant/utils/chat-thread-participant-test.util';
import { captureInboxWebPushNotifications } from 'test/integration/graphql/suites/web-push/utils/capture-inbox-web-push-notifications.util';
import { setUserWorkspaceSuspendedAt } from 'test/integration/graphql/utils/set-user-workspace-suspended-at.util';
import { sendChatParticipationMessage } from 'test/integration/graphql/utils/send-chat-participation-message.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import {
  type ApplicationWithResources,
  setupApplicationWithResources,
} from 'test/integration/metadata/suites/application/utils/setup-application-with-resources.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { type InboxAttentionPreferences } from 'twenty-shared/ai';

import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { InboxDeliveryReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-delivery-reason.enum';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SEND_INBOX_MESSAGE = parse(`
  mutation SendInboxMessage($input: SendInboxMessageInput!) {
    sendInboxMessage(input: $input) {
      threadId
    }
  }
`);

const setJonyInboxAttentionPreferences = (
  inboxAttentionPreferences: InboxAttentionPreferences,
) =>
  getCoreRepository<UserWorkspaceEntity>(UserWorkspaceEntity).update(
    { id: USER_WORKSPACE_DATA_SEED_IDS.JONY },
    { inboxAttentionPreferences },
  );

describe('Agent chat web push notifications', () => {
  let context: Awaited<ReturnType<typeof createChatParticipationTestContext>>;
  let models: ReturnType<typeof configureChatParticipationModels>;
  let webPush: Awaited<ReturnType<typeof captureInboxWebPushNotifications>>;

  beforeEach(async () => {
    context = await createChatParticipationTestContext();
    models = configureChatParticipationModels();
    webPush = await captureInboxWebPushNotifications({
      members: ['JANE', 'JONY'],
    });
  });

  afterEach(() => context.cleanup());
  afterEach(() => webPush.deleteSessions());
  afterEach(() => {
    models.restore();
    jest.restoreAllMocks();
  });
  afterEach(() => setJonyInboxAttentionPreferences({}));

  const sendMemberMessage = async ({
    threadId,
    text,
  }: {
    threadId: string;
    text: string;
  }) => {
    const response = await sendChatParticipationMessage({
      threadId,
      text,
      shouldAssistantReply: false,
    });

    expect(response.body.errors).toBeUndefined();
    await waitForAllJobsToFinish();
  };

  describe('from an application', () => {
    let application: ApplicationWithResources;
    let applicationToken: string;

    beforeAll(async () => {
      application = await setupApplicationWithResources({
        name: 'Push Question Application',
        permissionFlagUniversalIdentifiers: [SystemPermissionFlag.AI],
      });
      jest.useRealTimers();
      applicationToken = (
        await generateApplicationTokenPair({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          applicationId: application.id,
        })
      ).applicationAccessToken.token;
    });

    afterAll(async () => {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier: application.universalIdentifier,
      });
    });

    it('pushes Needs your input when an application message asks a question', async () => {
      const response = await makeMetadataApiRequest(
        {
          query: SEND_INBOX_MESSAGE,
          variables: {
            input: {
              workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JANE],
              threadKey: `push-question-${randomUUID()}`,
              idempotencyKey: 'push-question',
              title: 'Your call recording is ready',
              text: 'Your call was recorded.',
              toolCall: {
                toolName: 'ask_question',
                input: {
                  header: 'Plan',
                  question: 'Which plan should I quote?',
                  options: [{ label: 'Pro' }, { label: 'Team' }],
                },
              },
            },
          },
        },
        applicationToken,
      );

      expect(response.body.errors).toBeUndefined();

      const threadId = context.registerThread(
        response.body.data.sendInboxMessage.threadId,
      );

      await waitForAllJobsToFinish();

      const notifications = webPush.findNotifications(threadId);

      expect(notifications).toEqual([
        expect.objectContaining({
          userId: USER_DATA_SEED_IDS.JANE,
          title: 'Needs your input',
          renotify: true,
        }),
      ]);
      expect(notifications[0].badgeCount).toBeGreaterThanOrEqual(1);
    });
  });

  it('pushes an assignment by another member to the assignee', async () => {
    const threadId = context.registerThread();

    await sendMemberMessage({ threadId, text: 'Can you take this one?' });
    webPush.clearNotifications();

    expect(
      (await assign(threadId, WORKSPACE_MEMBER_DATA_SEED_IDS.JONY)).body.errors,
    ).toBeUndefined();
    await waitForAllJobsToFinish();

    expect(webPush.findNotifications(threadId)).toEqual([
      expect.objectContaining({
        userId: USER_DATA_SEED_IDS.JONY,
        title: 'Jane Austen assigned you',
        renotify: true,
      }),
    ]);
  });

  it('does not push to a suspended member', async () => {
    const threadId = context.registerThread();

    await sendMemberMessage({ threadId, text: 'Kicking off the roadmap' });
    await context.inboxDeliveryService.deliverThreadToMemberInboxes({
      workspaceId: context.workspaceId,
      workspaceMemberId: context.workspaceMemberId,
      threadId,
      workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
      reason: InboxDeliveryReason.RECIPIENT,
    });
    await waitForAllJobsToFinish();
    webPush.clearNotifications();

    try {
      await setUserWorkspaceSuspendedAt({
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
        suspendedAt: new Date(),
      });
      await sendMemberMessage({ threadId, text: 'Confidential update' });

      expect(webPush.findNotifications(threadId)).toEqual([]);
    } finally {
      await setUserWorkspaceSuspendedAt({
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
        suspendedAt: null,
      });
    }
  });

  it('silences a followed message when the member turns followed push off', async () => {
    const threadId = context.registerThread();

    await sendMemberMessage({ threadId, text: 'Kicking off the roadmap' });
    await context.inboxDeliveryService.deliverThreadToMemberInboxes({
      workspaceId: context.workspaceId,
      workspaceMemberId: context.workspaceMemberId,
      threadId,
      workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
      reason: InboxDeliveryReason.RECIPIENT,
    });
    await waitForAllJobsToFinish();
    webPush.clearNotifications();

    await sendMemberMessage({ threadId, text: 'First update' });

    expect(webPush.findNotifications(threadId)).toEqual([
      expect.objectContaining({
        userId: USER_DATA_SEED_IDS.JONY,
        title: expect.stringMatching(/^Jane Austen in /),
      }),
    ]);

    await setJonyInboxAttentionPreferences({
      member: { FOLLOWED: { push: false } },
    });
    webPush.clearNotifications();

    await sendMemberMessage({ threadId, text: 'Second update' });

    expect(webPush.findNotifications(threadId)).toEqual([]);
  });
});
