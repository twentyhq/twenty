import { randomUUID } from 'node:crypto';

import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import {
  answerWith,
  mockScriptedAiModel,
  SCRIPTED_MODEL_USAGE,
} from 'test/integration/ai/utils/mock-scripted-ai-model.util';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { setupGoogleMock } from 'test/integration/google/mocks/setup-google-mock.util';
import { answerToolCall } from 'test/integration/graphql/suites/workflow/utils/answer-tool-call.util';
import {
  createCoreWorkflow,
  deleteCoreWorkflows,
  runCoreWorkflowVersion,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { runWorkflowActionStep } from 'test/integration/graphql/suites/workflow/utils/run-workflow-action-step.util';
import {
  destroyWorkflowRun,
  waitForWorkflowCompletion,
  waitForWorkflowRunStepStatus,
} from 'test/integration/graphql/suites/workflow/utils/workflow-run-test.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { connectMessagingAccount } from 'test/integration/utils/connect-messaging-account.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import {
  PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';
import { ConnectedAccountProvider, FeatureFlagKey } from 'twenty-shared/types';
import { WorkflowActionType } from 'twenty-shared/workflow';
import { IsNull } from 'typeorm';

import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { buildProposeToolCallPendingOutput } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/propose-tool-call.pausing-tool';
import { resolveEmailToolCallProposal } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/resolve-email-tool-call-proposal.util';
import { type InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { type InboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox.service';
import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';
import { type AgentConversationWriterService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-writer.service';
import { type AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import {
  ConnectedAccountEntity,
  type ConnectedAccountScope,
} from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const OTHER_MEMBER_HANDLE = 'ai-tools-other-member@apple.dev';
const CALLER_HANDLE = 'ai-tools-caller@apple.dev';

const CALLER_USER_WORKSPACE_ID = USER_WORKSPACE_DATA_SEED_IDS.JANE;
const OTHER_MEMBER_USER_WORKSPACE_ID = USER_WORKSPACE_DATA_SEED_IDS.JONY;

const buildEmailArguments = (connectedAccountId?: string) => ({
  recipients: { to: 'customer@example.com' },
  subject: `AI tools connected account ${randomUUID()}`,
  body: { type: 'text', text: 'Hello' },
  ...(connectedAccountId ? { connectedAccountId } : {}),
});

const buildCalendarEventArguments = (connectedAccountId?: string) => ({
  title: `AI tools connected account ${randomUUID()}`,
  startsAt: '2027-01-12T15:00:00Z',
  endsAt: '2027-01-12T16:00:00Z',
  ...(connectedAccountId ? { connectedAccountId } : {}),
});

describe('Connected account used by AI email and calendar tools (integration)', () => {
  const google = setupGoogleMock({ handle: OTHER_MEMBER_HANDLE });

  const connectedAccounts = () =>
    getCoreRepository<ConnectedAccountEntity>(ConnectedAccountEntity);

  const setAccountOwnership = ({
    connectedAccountId,
    userWorkspaceId,
    scope = 'USER',
  }: {
    connectedAccountId: string;
    userWorkspaceId: string;
    scope?: ConnectedAccountScope;
  }) =>
    connectedAccounts().update(
      { id: connectedAccountId },
      { userWorkspaceId, scope },
    );

  const callToolAsMember = (
    toolName: string,
    toolArguments: Record<string, unknown>,
  ) =>
    executeToolThroughMcp<{ connectedAccountId: string }>({
      toolName,
      toolArguments,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

  const countOutgoing = () =>
    google.sentMessages.length +
    google.draftMessages.length +
    google.createdCalendarEvents.length;

  // connected first, so it is the oldest account of the workspace
  let otherMemberAccountId: string;
  let callerAccountId: string;
  const cleanups: (() => Promise<unknown>)[] = [];

  beforeAll(async () => {
    const preexistingAccounts = await connectedAccounts().find({
      where: { workspaceId: SEED_APPLE_WORKSPACE_ID, archivedAt: IsNull() },
      select: { id: true },
    });
    const preexistingAccountIds = preexistingAccounts.map(({ id }) => id);

    if (preexistingAccountIds.length > 0) {
      await connectedAccounts().update(preexistingAccountIds, {
        archivedAt: new Date(),
      });
      cleanups.push(() =>
        connectedAccounts().update(preexistingAccountIds, { archivedAt: null }),
      );
    }

    const otherMemberAccount = await connectMessagingAccount({
      provider: ConnectedAccountProvider.GOOGLE,
      handle: OTHER_MEMBER_HANDLE,
    });

    otherMemberAccountId = otherMemberAccount.connectedAccountId;
    cleanups.push(async () => {
      await setAccountOwnership({
        connectedAccountId: otherMemberAccountId,
        userWorkspaceId: CALLER_USER_WORKSPACE_ID,
      });
      await otherMemberAccount.cleanup();
    });

    google.actAsAccount(CALLER_HANDLE);

    const callerAccount = await connectMessagingAccount({
      provider: ConnectedAccountProvider.GOOGLE,
      handle: CALLER_HANDLE,
    });

    callerAccountId = callerAccount.connectedAccountId;
    cleanups.push(async () => {
      await setAccountOwnership({
        connectedAccountId: callerAccountId,
        userWorkspaceId: CALLER_USER_WORKSPACE_ID,
      });
      await callerAccount.cleanup();
    });
  }, 120000);

  beforeEach(async () => {
    await setAccountOwnership({
      connectedAccountId: otherMemberAccountId,
      userWorkspaceId: OTHER_MEMBER_USER_WORKSPACE_ID,
    });
    await setAccountOwnership({
      connectedAccountId: callerAccountId,
      userWorkspaceId: CALLER_USER_WORKSPACE_ID,
    });
  });

  afterEach(() => jest.restoreAllMocks());

  afterAll(async () => {
    for (const cleanup of cleanups.reverse()) {
      await cleanup();
    }
  });

  describe('when a member calls the tool', () => {
    it.each([
      ['send_email', buildEmailArguments],
      ['draft_email', buildEmailArguments],
      ['create_calendar_event', buildCalendarEventArguments],
    ])(
      'refuses %s from the account of another member',
      async (toolName, buildArguments) => {
        const outgoingCount = countOutgoing();

        const output = await callToolAsMember(
          toolName,
          buildArguments(otherMemberAccountId),
        );

        expect(output).toMatchObject({
          success: false,
          error: expect.stringContaining(otherMemberAccountId),
        });
        expect(countOutgoing()).toBe(outgoingCount);
      },
    );

    it.each([
      ['send_email', buildEmailArguments],
      ['create_calendar_event', buildCalendarEventArguments],
    ])(
      'runs %s from an account shared with the workspace',
      async (toolName, buildArguments) => {
        await setAccountOwnership({
          connectedAccountId: otherMemberAccountId,
          userWorkspaceId: OTHER_MEMBER_USER_WORKSPACE_ID,
          scope: 'WORKSPACE',
        });

        expect(
          await callToolAsMember(
            toolName,
            buildArguments(otherMemberAccountId),
          ),
        ).toMatchObject({
          success: true,
          result: { connectedAccountId: otherMemberAccountId },
        });
      },
    );

    it('creates an event on their own calendar when they name none', async () => {
      expect(
        await callToolAsMember(
          'create_calendar_event',
          buildCalendarEventArguments(),
        ),
      ).toMatchObject({
        success: true,
        result: { connectedAccountId: callerAccountId },
      });
    });

    it('creates no event when they have no calendar', async () => {
      await setAccountOwnership({
        connectedAccountId: callerAccountId,
        userWorkspaceId: OTHER_MEMBER_USER_WORKSPACE_ID,
      });
      const outgoingCount = countOutgoing();

      expect(
        await callToolAsMember(
          'create_calendar_event',
          buildCalendarEventArguments(),
        ),
      ).toMatchObject({
        success: false,
        error: expect.stringContaining('calendar sync enabled'),
      });
      expect(countOutgoing()).toBe(outgoingCount);
    });
  });

  it.each([
    ['send_email', buildEmailArguments],
    ['create_calendar_event', buildCalendarEventArguments],
  ])(
    'lets an API key run %s from the account of a member',
    async (toolName, buildArguments) => {
      expect(
        await executeToolThroughMcp({
          toolName,
          toolArguments: buildArguments(otherMemberAccountId),
        }),
      ).toMatchObject({
        success: true,
        result: { connectedAccountId: otherMemberAccountId },
      });
    },
  );

  it('lets the AI step of a workflow send from the account of another member', async () => {
    const emailArguments = buildEmailArguments(otherMemberAccountId);
    const toolOutputs: string[] = [];

    mockScriptedAiModel(({ callIndex, options }) => {
      if (callIndex === 0) {
        return {
          content: [
            {
              type: 'tool-call',
              toolCallId: 'send-1',
              toolName: 'send_email',
              input: JSON.stringify(emailArguments),
            },
          ],
          finishReason: { unified: 'tool-calls', raw: undefined },
          usage: SCRIPTED_MODEL_USAGE,
        };
      }

      toolOutputs.push(
        JSON.stringify(options.prompt.filter(({ role }) => role === 'tool')),
      );

      return answerWith('Done');
    });

    const { coreWorkflowId, coreWorkflowVersionId } = await createCoreWorkflow({
      name: 'AI step sending from a pinned account',
    });
    const stepId = randomUUID();
    let workflowRunId: string | undefined;

    try {
      await global.testDataSource.query(
        `UPDATE core."workflowVersion" SET triggers = $2, steps = $3, status = 'ACTIVE' WHERE id = $1`,
        [
          coreWorkflowVersionId,
          JSON.stringify([
            {
              name: 'Manual trigger',
              type: 'MANUAL',
              settings: { outputSchema: {} },
              nextStepIds: [stepId],
            },
          ]),
          JSON.stringify([
            {
              id: stepId,
              name: 'Send the email',
              type: WorkflowActionType.AI_AGENT,
              valid: true,
              nextStepIds: [],
              settings: {
                input: {
                  modelId: TEST_AI_MODEL_ID,
                  prompt: 'Send the email',
                  scope: {
                    permissionFlagUniversalIdentifiers: [
                      SystemPermissionFlag[PermissionFlagType.SEND_EMAIL_TOOL],
                    ],
                  },
                },
                outputSchema: {},
                errorHandlingOptions: {
                  retryOnFailure: { value: 0 },
                  continueOnFailure: { value: false },
                },
              },
            },
          ]),
        ],
      );
      await global.testDataSource.query(
        `UPDATE core.workflow SET "lastPublishedCoreWorkflowVersionId" = $2 WHERE id = $1`,
        [coreWorkflowId, coreWorkflowVersionId],
      );

      workflowRunId = await runCoreWorkflowVersion({ coreWorkflowVersionId });

      expect((await waitForWorkflowCompletion(workflowRunId))?.status).toBe(
        'COMPLETED',
      );
      expect(toolOutputs.join()).toContain(otherMemberAccountId);
      expect(google.sentMessages.map(({ raw }) => raw).join()).toContain(
        emailArguments.subject,
      );
    } finally {
      if (workflowRunId) {
        await destroyWorkflowRun(workflowRunId);
      }

      await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
    }
  }, 120000);

  describe('when a member approves a proposed email', () => {
    const findPendingToolCallId = async (threadId: string): Promise<string> => {
      const [part] = await global.testDataSource.query(
        `SELECT p."toolCallId"
         FROM "${SCHEMA}"."inboxMessagePart" p
         JOIN "${SCHEMA}"."inboxMessage" m ON m.id = p."messageId"
         WHERE m."threadId" = $1 AND p."toolName" = 'propose_tool_call'`,
        [threadId],
      );

      return part.toolCallId;
    };

    const readToolCallResult = async (toolCallId: string) => {
      const [part] = await global.testDataSource.query(
        `SELECT "toolOutput" FROM "${SCHEMA}"."inboxMessagePart" WHERE "toolCallId" = $1`,
        [toolCallId],
      );

      return part.toolOutput.result;
    };

    it('sends from the account a workflow proposed, even when another member owns it', async () => {
      await updateFeatureFlag({
        featureFlag: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
        value: true,
        expectToFail: false,
      });

      let threadId: string | undefined;

      try {
        const { stepStatus, stepResult } = await runWorkflowActionStep({
          name: 'Approve an email from a pinned account',
          stepType: 'SEND_CHAT_MESSAGE',
          input: {
            workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
            title: 'Email to approve',
            text: 'Send this email?',
            toolCall: {
              toolName: 'send_email',
              arguments: buildEmailArguments(otherMemberAccountId),
            },
          },
          whileRunning: async ({ workflowRunId, stepId }) => {
            await waitForWorkflowRunStepStatus(
              workflowRunId,
              stepId,
              'PENDING',
            );

            const [wakeUp] = await global.testDataSource.query(
              `SELECT condition->>'threadId' AS "threadId" FROM core."pendingWakeUp" WHERE "ownerId" = $1 AND "ownerKey" = $2`,
              [workflowRunId, stepId],
            );

            threadId = wakeUp.threadId as string;

            await answerToolCall({
              toolCall: {
                threadId,
                toolCallId: await findPendingToolCallId(threadId),
              },
              response: { decision: 'approve' },
            });
          },
        });

        expect({ stepStatus, stepResult }).toMatchObject({
          stepStatus: 'SUCCESS',
          stepResult: {
            outcome: 'executed',
            arguments: { connectedAccountId: otherMemberAccountId },
          },
        });
      } finally {
        if (threadId) {
          await destroyInboxThread({ threadId });
        }
      }
    }, 120000);

    it('does not send from the account of another member that their own chat proposed', async () => {
      const aiModelRegistryService =
        getAppProviderByClassName<AiModelRegistryService>(
          'AiModelRegistryService',
        );

      jest
        .spyOn(aiModelRegistryService, 'getAvailableModels')
        .mockReturnValue([{ modelId: 'test-model' }] as never);
      jest
        .spyOn(aiModelRegistryService, 'validateModelAvailabilityOrThrow')
        .mockReturnValue(undefined as never);
      jest
        .spyOn(
          global.app.get<MessageQueueService>(
            getQueueToken(MessageQueue.aiStreamQueue),
          ),
          'add',
        )
        .mockResolvedValue(undefined as never);

      const threadId = randomUUID();
      const toolCallId = `propose-${randomUUID()}`;
      const messageId = randomUUID();
      const workspaceMemberId = WORKSPACE_MEMBER_DATA_SEED_IDS.JANE;
      const proposalInput = {
        toolName: 'send_email',
        arguments: buildEmailArguments(otherMemberAccountId),
        summary: 'Email the customer',
      };
      const resolution = resolveEmailToolCallProposal(proposalInput);

      if ('error' in resolution) {
        throw new Error(resolution.error);
      }

      await getAppProviderByClassName<InboxThreadService>(
        'InboxThreadService',
      ).createThread({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        workspaceMemberId,
        id: threadId,
        title: 'Email to approve',
      });

      try {
        const { turnId } = await getAppProviderByClassName<InboxService>(
          'InboxService',
        ).addMessage({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          threadId,
          workspaceMemberId,
          uiMessage: {
            role: InboxMessageRole.USER,
            parts: [{ type: 'text', text: 'Email the customer' }],
          },
        });

        // the stream job records the member on the turn once it starts
        await global.testDataSource.query(
          `UPDATE "${SCHEMA}"."agentTurn" SET "createdByWorkspaceMemberId" = $2 WHERE id = $1`,
          [turnId, workspaceMemberId],
        );
        await getAppProviderByClassName<AgentConversationWriterService>(
          'AgentConversationWriterService',
        ).upsertAssistantMessage({
          agentId: null,
          id: messageId,
          threadId,
          turnId,
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          parts: [
            {
              type: 'tool-propose_tool_call',
              toolCallId,
              state: 'output-available',
              input: proposalInput,
              output: buildProposeToolCallPendingOutput(resolution.proposal),
            },
          ] as never,
        });
        await global.testDataSource.query(
          `UPDATE "${SCHEMA}"."inboxThread" SET "pendingQuestionMessageId" = $1 WHERE id = $2`,
          [messageId, threadId],
        );

        const sentCount = google.sentMessages.length;
        const answer = await answerToolCall({
          toolCall: { threadId, toolCallId },
          response: { decision: 'approve' },
        });

        expect(answer.body.errors).toBeUndefined();
        expect(await readToolCallResult(toolCallId)).toMatchObject({
          status: 'failed',
          error: expect.stringContaining(otherMemberAccountId),
        });
        expect(google.sentMessages).toHaveLength(sentCount);
      } finally {
        await destroyInboxThread({ threadId });
      }
    }, 60000);
  });
});
