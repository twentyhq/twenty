import { randomUUID } from 'node:crypto';

import { parse } from 'graphql';
import { configureChatParticipationModels } from 'test/integration/ai/utils/configure-chat-participation-models.util';
import { createChatParticipationTestContext } from 'test/integration/ai/utils/create-chat-participation-test-context.util';
import { SCRIPTED_MODEL_USAGE } from 'test/integration/ai/utils/mock-scripted-ai-model.util';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { assign } from 'test/integration/graphql/suites/chat-thread-participant/utils/chat-thread-participant-test.util';
import { captureAgentChatWebPushNotifications } from 'test/integration/graphql/suites/web-push/utils/capture-agent-chat-web-push-notifications.util';
import { spyOnThreadActivityUpdates } from 'test/integration/graphql/suites/web-push/utils/spy-on-thread-activity-updates.util';
import { sendChatParticipationMessage } from 'test/integration/graphql/utils/send-chat-participation-message.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import {
  type ApplicationWithResources,
  setupApplicationWithResources,
} from 'test/integration/metadata/suites/application/utils/setup-application-with-resources.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { createScriptedLanguageModel } from 'test/utils/create-scripted-language-model.util';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { type InboxAttentionPreferences } from 'twenty-shared/ai';

import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { AgentChatInboxDeliveryReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-inbox-delivery-reason.enum';
import {
  type AiModelRegistryService,
  type RegisteredAiModel,
} from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const QUESTION = {
  header: 'Plan',
  question: 'Which plan should I quote?',
  options: [{ label: 'Pro' }, { label: 'Team' }],
};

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

const mockQuestionAskingModel = () => {
  const model = createScriptedLanguageModel(({ tools, prompt }) => {
    const isQuestionAlreadyAsked = prompt.some(
      (message) => message.role === 'tool',
    );
    const canAskQuestion =
      isDefined(tools) && tools.some((tool) => tool.name === 'ask_question');

    if (isQuestionAlreadyAsked || !canAskQuestion) {
      return {
        content: [{ type: 'text', text: 'Waiting for your answer.' }],
        finishReason: { unified: 'stop', raw: undefined },
        usage: SCRIPTED_MODEL_USAGE,
      };
    }

    return {
      content: [
        {
          type: 'tool-call',
          toolCallId: 'ask-plan',
          toolName: 'ask_question',
          input: JSON.stringify(QUESTION),
        },
      ],
      finishReason: { unified: 'tool-calls', raw: undefined },
      usage: SCRIPTED_MODEL_USAGE,
    };
  });
  const registeredModel: RegisteredAiModel = {
    modelId: TEST_AI_MODEL_ID,
    sdkPackage: '@ai-sdk/openai',
    model,
  };
  const registry = getAppProviderByClassName<AiModelRegistryService>(
    'AiModelRegistryService',
  );

  jest.spyOn(registry, 'getModel').mockReturnValue(registeredModel);
  jest.spyOn(registry, 'resolveModelForAgent').mockReturnValue(registeredModel);
};

describe('Agent chat web push notifications', () => {
  let context: Awaited<ReturnType<typeof createChatParticipationTestContext>>;
  let models: ReturnType<typeof configureChatParticipationModels>;
  let webPush: Awaited<ReturnType<typeof captureAgentChatWebPushNotifications>>;

  beforeEach(async () => {
    context = await createChatParticipationTestContext();
    models = configureChatParticipationModels();
    webPush = await captureAgentChatWebPushNotifications({
      members: ['JANE', 'JONY'],
    });
  });

  afterEach(async () => {
    await context.cleanup();
    await webPush.removeSubscriptions();
    models.restore();
    jest.restoreAllMocks();
    await setJonyInboxAttentionPreferences({});
  });

  const readPendingQuestionMessageId = async (threadId: string) => {
    const [thread] = await global.testDataSource.query<
      { pendingQuestionMessageId: string | null }[]
    >(
      `SELECT "pendingQuestionMessageId" FROM "${context.schema}"."inboxThread" WHERE id = $1`,
      [threadId],
    );

    return thread.pendingQuestionMessageId;
  };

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

  const createJaneThreadFollowedByJony = async () => {
    const threadId = context.registerThread();

    await sendMemberMessage({ threadId, text: 'Kicking off the roadmap' });
    await context.inboxDeliveryService.deliverThreadToMemberInboxes({
      workspaceId: context.workspaceId,
      workspaceMemberId: context.workspaceMemberId,
      threadId,
      workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
      reason: AgentChatInboxDeliveryReason.RECIPIENT,
    });
    await waitForAllJobsToFinish();

    return threadId;
  };

  const expectQuestionActivityEvent = async ({
    getActivityUpdates,
    threadId,
  }: {
    getActivityUpdates: ReturnType<typeof spyOnThreadActivityUpdates>;
    threadId: string;
  }) => {
    const pendingQuestionMessageId =
      await readPendingQuestionMessageId(threadId);

    expect(pendingQuestionMessageId).toEqual(expect.any(String));
    expect(getActivityUpdates(threadId)).toContainEqual({
      updatedFields: expect.arrayContaining([
        'lastActivityAt',
        'pendingQuestionMessageId',
      ]),
      after: expect.objectContaining({ pendingQuestionMessageId }),
    });
  };

  it('pushes Needs your input when a chat turn ends on a question', async () => {
    mockQuestionAskingModel();
    const getActivityUpdates = spyOnThreadActivityUpdates();
    const threadId = context.registerThread();
    const response = await sendChatParticipationMessage({
      threadId,
      text: 'Quote the Acme deal',
    });

    expect(response.body.errors).toBeUndefined();
    await waitForAllJobsToFinish();

    await expectQuestionActivityEvent({ getActivityUpdates, threadId });
    expect(webPush.findNotifications(threadId)).toEqual([
      expect.objectContaining({
        userId: USER_DATA_SEED_IDS.JANE,
        title: 'Needs your input',
        renotify: true,
        badgeCount: expect.any(Number),
      }),
    ]);
    expect(
      webPush.findNotifications(threadId)[0].badgeCount,
    ).toBeGreaterThanOrEqual(1);
  });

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
      const getActivityUpdates = spyOnThreadActivityUpdates();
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
              toolCall: { toolName: 'ask_question', input: QUESTION },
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

      await expectQuestionActivityEvent({ getActivityUpdates, threadId });
      expect(webPush.findNotifications(threadId)).toEqual([
        expect.objectContaining({
          userId: USER_DATA_SEED_IDS.JANE,
          title: 'Needs your input',
          renotify: true,
        }),
      ]);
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

  it('silences a followed message when the member turns followed push off', async () => {
    const threadId = await createJaneThreadFollowedByJony();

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
