import { randomUUID } from 'node:crypto';

import { configureChatParticipationModels } from 'test/integration/ai/utils/configure-chat-participation-models.util';
import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import {
  answerWith,
  mockScriptedAiModel,
  SCRIPTED_MODEL_USAGE,
} from 'test/integration/ai/utils/mock-scripted-ai-model.util';
import { proposeEmailInMemberChat } from 'test/integration/ai/utils/propose-email-in-member-chat.util';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { setupGoogleMock } from 'test/integration/google/mocks/setup-google-mock.util';
import { answerToolCall } from 'test/integration/graphql/suites/workflow/utils/answer-tool-call.util';
import { findToolCallAwaitingAnswer } from 'test/integration/graphql/suites/workflow/utils/find-tool-call-awaiting-answer.util';
import { runWorkflowActionStep } from 'test/integration/graphql/suites/workflow/utils/run-workflow-action-step.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { connectMessagingAccount } from 'test/integration/utils/connect-messaging-account.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import {
  PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';
import { ConnectedAccountProvider, FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { In, IsNull } from 'typeorm';

import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import {
  ConnectedAccountEntity,
  type ConnectedAccountScope,
} from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const MEMBER_HANDLE = 'ai-tools-member@apple.dev';
const COLLEAGUE_HANDLE = 'ai-tools-colleague@apple.dev';

const MEMBER_USER_WORKSPACE_ID = USER_WORKSPACE_DATA_SEED_IDS.JANE;
const COLLEAGUE_USER_WORKSPACE_ID = USER_WORKSPACE_DATA_SEED_IDS.JONY;

const buildEmailArguments = (connectedAccountId: string) => ({
  recipients: { to: 'customer@example.com' },
  subject: `AI tools connected account ${randomUUID()}`,
  body: { type: 'text', text: 'Hello' },
  connectedAccountId,
});

const buildCalendarEventArguments = (connectedAccountId?: string) => ({
  title: `AI tools connected account ${randomUUID()}`,
  startsAt: '2027-01-12T15:00:00Z',
  endsAt: '2027-01-12T16:00:00Z',
  connectedAccountId,
});

const SEND_EMAIL_CASE = {
  toolName: 'send_email',
  buildArguments: buildEmailArguments,
};
const DRAFT_EMAIL_CASE = {
  toolName: 'draft_email',
  buildArguments: buildEmailArguments,
};
const CREATE_CALENDAR_EVENT_CASE = {
  toolName: 'create_calendar_event',
  buildArguments: buildCalendarEventArguments,
};

describe('Connected account used by AI email and calendar tools (integration)', () => {
  const google = setupGoogleMock({ handle: COLLEAGUE_HANDLE });

  let colleagueAccount: Awaited<ReturnType<typeof connectMessagingAccount>>;
  let memberAccount: Awaited<ReturnType<typeof connectMessagingAccount>>;
  let archivedAccountIds: string[] = [];

  const getConnectedAccountRepository = () =>
    getCoreRepository<ConnectedAccountEntity>(ConnectedAccountEntity);

  const updateAccountAccess = ({
    connectedAccountId,
    userWorkspaceId,
    scope = 'USER',
  }: {
    connectedAccountId: string;
    userWorkspaceId: string;
    scope?: ConnectedAccountScope;
  }) =>
    getConnectedAccountRepository().update(
      { id: connectedAccountId },
      { userWorkspaceId, scope },
    );

  const executeToolAsMember = ({
    toolName,
    toolArguments,
  }: {
    toolName: string;
    toolArguments: Record<string, unknown>;
  }) =>
    executeToolThroughMcp({
      toolName,
      toolArguments,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

  const countGoogleWrites = () =>
    google.sentMessages.length +
    google.draftMessages.length +
    google.createdCalendarEvents.length;

  beforeAll(async () => {
    const activeAccounts = await getConnectedAccountRepository().find({
      where: { workspaceId: SEED_APPLE_WORKSPACE_ID, archivedAt: IsNull() },
      select: { id: true },
    });

    archivedAccountIds = activeAccounts.map(({ id }) => id);
    await getConnectedAccountRepository().update(
      { id: In(archivedAccountIds) },
      { archivedAt: new Date() },
    );

    colleagueAccount = await connectMessagingAccount({
      provider: ConnectedAccountProvider.GOOGLE,
      handle: COLLEAGUE_HANDLE,
    });

    google.actAsAccount(MEMBER_HANDLE);

    memberAccount = await connectMessagingAccount({
      provider: ConnectedAccountProvider.GOOGLE,
      handle: MEMBER_HANDLE,
    });
  }, 120000);

  beforeEach(async () => {
    await updateAccountAccess({
      connectedAccountId: colleagueAccount.connectedAccountId,
      userWorkspaceId: COLLEAGUE_USER_WORKSPACE_ID,
    });
    await updateAccountAccess({
      connectedAccountId: memberAccount.connectedAccountId,
      userWorkspaceId: MEMBER_USER_WORKSPACE_ID,
    });
  });

  afterEach(() => jest.restoreAllMocks());

  afterAll(async () => {
    for (const account of [colleagueAccount, memberAccount].filter(isDefined)) {
      await updateAccountAccess({
        connectedAccountId: account.connectedAccountId,
        userWorkspaceId: MEMBER_USER_WORKSPACE_ID,
      });
      await account.cleanup();
    }

    await getConnectedAccountRepository().update(
      { id: In(archivedAccountIds) },
      { archivedAt: null },
    );
  });

  describe('when a member calls the tool', () => {
    it.each([SEND_EMAIL_CASE, DRAFT_EMAIL_CASE, CREATE_CALENDAR_EVENT_CASE])(
      'refuses $toolName from the account of a colleague',
      async ({ toolName, buildArguments }) => {
        const googleWriteCount = countGoogleWrites();

        expect(
          await executeToolAsMember({
            toolName,
            toolArguments: buildArguments(colleagueAccount.connectedAccountId),
          }),
        ).toMatchObject({
          success: false,
          error: expect.stringContaining(colleagueAccount.connectedAccountId),
        });
        expect(countGoogleWrites()).toBe(googleWriteCount);
      },
    );

    it.each([SEND_EMAIL_CASE, CREATE_CALENDAR_EVENT_CASE])(
      'runs $toolName from an account shared with the workspace',
      async ({ toolName, buildArguments }) => {
        await updateAccountAccess({
          connectedAccountId: colleagueAccount.connectedAccountId,
          userWorkspaceId: COLLEAGUE_USER_WORKSPACE_ID,
          scope: 'WORKSPACE',
        });

        expect(
          await executeToolAsMember({
            toolName,
            toolArguments: buildArguments(colleagueAccount.connectedAccountId),
          }),
        ).toMatchObject({
          success: true,
          result: { connectedAccountId: colleagueAccount.connectedAccountId },
        });
      },
    );

    it('creates an event on their own calendar when they name no account', async () => {
      expect(
        await executeToolAsMember({
          toolName: 'create_calendar_event',
          toolArguments: buildCalendarEventArguments(),
        }),
      ).toMatchObject({
        success: true,
        result: { connectedAccountId: memberAccount.connectedAccountId },
      });
    });

    it('creates no event when only colleagues have a calendar', async () => {
      await updateAccountAccess({
        connectedAccountId: memberAccount.connectedAccountId,
        userWorkspaceId: COLLEAGUE_USER_WORKSPACE_ID,
      });

      const googleWriteCount = countGoogleWrites();

      expect(
        await executeToolAsMember({
          toolName: 'create_calendar_event',
          toolArguments: buildCalendarEventArguments(),
        }),
      ).toMatchObject({
        success: false,
        error: expect.stringContaining('available to this user'),
      });
      expect(countGoogleWrites()).toBe(googleWriteCount);
    });
  });

  it.each([SEND_EMAIL_CASE, CREATE_CALENDAR_EVENT_CASE])(
    'lets an API key run $toolName from the account of a member',
    async ({ toolName, buildArguments }) => {
      expect(
        await executeToolThroughMcp({
          toolName,
          toolArguments: buildArguments(colleagueAccount.connectedAccountId),
        }),
      ).toMatchObject({
        success: true,
        result: { connectedAccountId: colleagueAccount.connectedAccountId },
      });
    },
  );

  it('lets the AI step of a workflow send from the account of a colleague', async () => {
    const emailArguments = buildEmailArguments(
      colleagueAccount.connectedAccountId,
    );

    mockScriptedAiModel(({ callIndex }) =>
      callIndex === 0
        ? {
            content: [
              {
                type: 'tool-call',
                toolCallId: 'send-email',
                toolName: 'send_email',
                input: JSON.stringify(emailArguments),
              },
            ],
            finishReason: { unified: 'tool-calls', raw: undefined },
            usage: SCRIPTED_MODEL_USAGE,
          }
        : answerWith('Done'),
    );

    expect(
      await runWorkflowActionStep({
        name: 'Send an email with AI',
        stepType: 'AI_AGENT',
        input: {
          modelId: TEST_AI_MODEL_ID,
          prompt: 'Send the email',
          scope: {
            permissionFlagUniversalIdentifiers: [
              SystemPermissionFlag[PermissionFlagType.SEND_EMAIL_TOOL],
            ],
          },
        },
      }),
    ).toMatchObject({ status: 'COMPLETED', stepStatus: 'SUCCESS' });

    const sentMessage = google.sentMessages.find(({ raw }) =>
      raw.includes(emailArguments.subject),
    );

    expect(sentMessage?.raw).toContain(COLLEAGUE_HANDLE);
  }, 120000);

  describe('when a member approves a proposed email', () => {
    let threadId: string | undefined;

    afterEach(async () => {
      if (isDefined(threadId)) {
        await destroyInboxThread({ threadId });
        threadId = undefined;
      }
    });

    it('sends it from the account of a colleague when a workflow proposed it', async () => {
      await updateFeatureFlag({
        featureFlag: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
        value: true,
        expectToFail: false,
      });

      expect(
        await runWorkflowActionStep({
          name: 'Approve an email',
          stepType: 'SEND_CHAT_MESSAGE',
          input: {
            workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
            title: 'Email to approve',
            text: 'Send this email?',
            toolCall: {
              toolName: 'send_email',
              arguments: buildEmailArguments(
                colleagueAccount.connectedAccountId,
              ),
            },
          },
          whileRunning: async (workflowStep) => {
            const toolCall = await findToolCallAwaitingAnswer(workflowStep);

            threadId = toolCall.threadId;

            await answerToolCall({
              toolCall: { threadId, toolCallId: toolCall.toolCallId },
              response: { decision: 'approve' },
            });
          },
        }),
      ).toMatchObject({
        stepStatus: 'SUCCESS',
        stepResult: {
          outcome: 'executed',
          arguments: {
            connectedAccountId: colleagueAccount.connectedAccountId,
          },
        },
      });
    }, 120000);

    it('refuses to send it from the account of a colleague when their own chat proposed it', async () => {
      configureChatParticipationModels();
      jest
        .spyOn(
          global.app.get<MessageQueueService>(
            getQueueToken(MessageQueue.aiStreamQueue),
          ),
          'add',
        )
        .mockResolvedValue(undefined);

      const toolCall = await proposeEmailInMemberChat({
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        emailArguments: buildEmailArguments(
          colleagueAccount.connectedAccountId,
        ),
      });

      threadId = toolCall.threadId;

      const googleWriteCount = countGoogleWrites();
      const answer = await answerToolCall({
        toolCall,
        response: { decision: 'approve' },
      });

      expect(answer.body.errors).toBeUndefined();

      const [answeredToolCall] = await global.testDataSource.query(
        `SELECT "toolOutput" FROM "${SCHEMA}"."inboxMessagePart" WHERE "toolCallId" = $1`,
        [toolCall.toolCallId],
      );

      expect(answeredToolCall.toolOutput.result).toMatchObject({
        status: 'failed',
        error: expect.stringContaining(colleagueAccount.connectedAccountId),
      });
      expect(countGoogleWrites()).toBe(googleWriteCount);
    }, 60000);
  });
});
