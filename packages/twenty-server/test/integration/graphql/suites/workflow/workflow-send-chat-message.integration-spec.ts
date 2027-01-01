import { isString } from '@sniptt/guards';
import gql from 'graphql-tag';
import { findMyParticipant } from 'test/integration/graphql/suites/chat-thread-participant/utils/chat-thread-participant-test.util';
import { answerToolCall } from 'test/integration/graphql/suites/workflow/utils/answer-tool-call.util';
import {
  createCoreWorkflow,
  deleteCoreWorkflows,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { runWorkflowActionStep } from 'test/integration/graphql/suites/workflow/utils/run-workflow-action-step.util';
import { workflowGraphqlRequest } from 'test/integration/graphql/suites/workflow/utils/workflow-graphql-request.util';
import { waitForWorkflowRunStepStatus } from 'test/integration/graphql/suites/workflow/utils/workflow-run-test.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';
import { formatRecordReference } from 'twenty-shared/ai';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { WorkflowRunStatus } from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';
import { type WorkflowRunWorkspaceService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run.workspace-service';
import { type AgentCallerConversationService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-caller-conversation.service';
import { type ToolCallAnswerRecorderService } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/services/tool-call-answer-recorder.service';
import { type WorkflowExecutionContextService } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.service';
import { type WorkflowRunInboxSenderWorkspaceService } from 'src/modules/workflow/workflow-executor/services/workflow-run-inbox-sender.workspace-service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const JONY_CONNECTED_ACCOUNT_ID = '20202020-0cc8-4d60-a3a4-803245698908';

const setAiChatInboxEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
    value,
    expectToFail: false,
  });

describe('Send chat message workflow step', () => {
  afterAll(async () => {
    await setAiChatInboxEnabled(true);
  });

  it('posts the message in a conversation of the recipient', async () => {
    await setAiChatInboxEnabled(true);

    const title = `Your new deal is ready ${uuidv4()}`;
    const { status, stepStatus, stepResult, stepError } =
      await runWorkflowActionStep({
        name: 'Welcome new deal owners',
        stepType: 'SEND_CHAT_MESSAGE',
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          title,
          text: 'You now own the **Acme renewal**.',
        },
      });
    const threadId = stepResult?.threadId as string | undefined;

    try {
      expect({ status, stepStatus, stepError }).toEqual({
        status: 'COMPLETED',
        stepStatus: 'SUCCESS',
        stepError: undefined,
      });

      const [thread] = await global.testDataSource.query(
        `SELECT title, "workspaceMemberId" FROM "${SCHEMA}"."inboxThread" WHERE id = $1`,
        [threadId],
      );
      const messages = await global.testDataSource.query(
        `SELECT m.role, p."textContent"
         FROM "${SCHEMA}"."inboxMessage" m
         JOIN "${SCHEMA}"."inboxMessagePart" p ON p."messageId" = m.id
         WHERE m."threadId" = $1
         ORDER BY m."processedAt" ASC`,
        [threadId],
      );

      expect(thread).toEqual({
        title,
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      });
      expect(messages).toEqual([
        {
          role: 'system',
          textContent:
            'The "Welcome new deal owners" workflow started this conversation. Its messages follow.',
        },
        {
          role: 'assistant',
          textContent: 'You now own the **Acme renewal**.',
        },
      ]);
    } finally {
      if (threadId !== undefined) {
        await destroyInboxThread({ threadId });
      }
    }
  }, 120000);

  it('mentions a member its text names through a variable', async () => {
    await setAiChatInboxEnabled(true);

    let threadId: string | undefined;

    try {
      const { status, stepStatus, stepResult, stepError } =
        await runWorkflowActionStep({
          name: 'Ask for a review',
          stepType: 'SEND_CHAT_MESSAGE',
          input: {
            workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
            title: `Review requested ${uuidv4()}`,
            text: '{{trigger.comment}}',
          },
          payload: {
            comment: `${formatRecordReference({
              objectNameSingular: 'workspaceMember',
              recordId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
              displayName: 'Jony',
            })}, can you review the deck?`,
          },
        });

      const stepThreadId = stepResult?.threadId;

      threadId = isString(stepThreadId) ? stepThreadId : undefined;

      expect({ status, stepStatus, stepError }).toEqual({
        status: 'COMPLETED',
        stepStatus: 'SUCCESS',
        stepError: undefined,
      });
      expect(
        await findMyParticipant(threadId!, APPLE_JONY_MEMBER_ACCESS_TOKEN),
      ).toMatchObject({
        lastMentionedAt: expect.any(String),
        mentionsResolvedAt: null,
      });
    } finally {
      if (isDefined(threadId)) {
        await destroyInboxThread({ threadId });
      }
    }
  }, 120000);

  describe('with an assignee', () => {
    const { JANE, JONY, SCOTT } = WORKSPACE_MEMBER_DATA_SEED_IDS;

    const readThreadsTitled = (title: string) =>
      global.testDataSource.query(
        `SELECT id, "assigneeId" FROM "${SCHEMA}"."inboxThread" WHERE title = $1`,
        [title],
      );

    it('assigns the conversation it opens to the member it names', async () => {
      await setAiChatInboxEnabled(true);

      const { status, stepStatus, stepResult, stepError } =
        await runWorkflowActionStep({
          name: 'Route new deals',
          stepType: 'SEND_CHAT_MESSAGE',
          input: {
            workspaceMemberId: JANE,
            assigneeWorkspaceMemberId: '{{trigger.reviewerId}}',
            title: `Deal to review ${uuidv4()}`,
            text: 'Please review the **Acme renewal**.',
          },
          payload: { reviewerId: JONY },
        });
      const threadIdResult = stepResult?.threadId;
      const threadId = isString(threadIdResult) ? threadIdResult : undefined;

      try {
        expect({ status, stepStatus, stepError }).toEqual({
          status: 'COMPLETED',
          stepStatus: 'SUCCESS',
          stepError: undefined,
        });
        expect(
          await global.testDataSource.query(
            `SELECT "workspaceMemberId", "assigneeId" FROM "${SCHEMA}"."inboxThread" WHERE id = $1`,
            [threadId],
          ),
        ).toEqual([{ workspaceMemberId: JANE, assigneeId: JONY }]);
        expect(
          await findMyParticipant(threadId!, APPLE_JONY_MEMBER_ACCESS_TOKEN),
        ).toMatchObject({ isSubscribed: true, lastReadAt: null });
      } finally {
        if (isDefined(threadId)) {
          await destroyInboxThread({ threadId });
        }
      }
    }, 120000);

    it('fails the step without opening a conversation when its assignee cannot reply', async () => {
      await setAiChatInboxEnabled(true);

      const title = `Deal to review ${uuidv4()}`;
      const { stepStatus, stepError } = await runWorkflowActionStep({
        name: 'Route new deals to a member without AI',
        stepType: 'SEND_CHAT_MESSAGE',
        input: {
          workspaceMemberId: JANE,
          assigneeWorkspaceMemberId: SCOTT,
          title,
          text: 'Please review the **Acme renewal**.',
        },
      });

      expect(stepStatus).toBe('FAILED');
      expect(stepError).toContain('assignee cannot reply');
      expect(await readThreadsTitled(title)).toEqual([]);
    }, 120000);

    it('fails the step when its assignee is not a member id', async () => {
      await setAiChatInboxEnabled(true);

      const title = `Deal to review ${uuidv4()}`;
      const { stepStatus, stepError } = await runWorkflowActionStep({
        name: 'Route new deals to a name',
        stepType: 'SEND_CHAT_MESSAGE',
        input: {
          workspaceMemberId: JANE,
          assigneeWorkspaceMemberId: 'Jony',
          title,
          text: 'Please review the **Acme renewal**.',
        },
      });

      expect(stepStatus).toBe('FAILED');
      expect(stepError).toBe('Assignee must be a workspace member');
      expect(await readThreadsTitled(title)).toEqual([]);
    }, 120000);
  });

  describe('with an action to approve', () => {
    let companyId: string;

    const readEmployees = async (): Promise<number | null> => {
      const [company] = await global.testDataSource.query(
        `SELECT employees FROM "${SCHEMA}"."company" WHERE id = $1`,
        [companyId],
      );

      return company?.employees ?? null;
    };

    // set as soon as the step posts, so a failing test still removes its conversation
    let postedThreadId: string | undefined;

    // the step waits on the recipient, who answers the call it posted to their inbox
    const answerPostedCall = async ({
      workflowRunId,
      stepId,
      response,
      expectedProposal = {
        template: 'recordUpdate',
        recordId: companyId,
        currentValues: { employees: 10 },
      },
    }: {
      workflowRunId: string;
      stepId: string;
      response: Record<string, unknown>;
      expectedProposal?: Record<string, unknown>;
    }) => {
      await waitForWorkflowRunStepStatus(workflowRunId, stepId, 'PENDING');

      const [{ threadId }] = await global.testDataSource.query(
        `SELECT condition->>'threadId' AS "threadId" FROM core."pendingWakeUp" WHERE "ownerType" = 'WORKFLOW_STEP' AND "ownerId" = $1 AND "ownerKey" = $2 AND condition->>'type' = 'ANSWER'`,
        [workflowRunId, stepId],
      );

      postedThreadId = threadId;

      const [part] = await global.testDataSource.query(
        `SELECT p."toolCallId", p."toolOutput"
         FROM "${SCHEMA}"."inboxMessagePart" p
         JOIN "${SCHEMA}"."inboxMessage" m ON m.id = p."messageId"
         WHERE m."threadId" = $1 AND p."toolName" = 'propose_tool_call'
           AND p."toolOutput"->'result'->>'status' = 'pending'`,
        [threadId],
      );

      expect(part.toolOutput.result).toMatchObject({
        status: 'pending',
        isPostedByWorkflow: true,
        proposal: expectedProposal,
      });

      const answer = await answerToolCall({
        toolCall: { threadId, toolCallId: part.toolCallId },
        response,
      });

      expect(answer.body.errors).toBeUndefined();
    };

    beforeEach(async () => {
      await setAiChatInboxEnabled(true);

      const response = await makeGraphqlApiRequest({
        query: gql`
          mutation CreateCompany($data: CompanyCreateInput!) {
            createCompany(data: $data) {
              id
            }
          }
        `,
        variables: {
          data: { name: `Approval ${uuidv4()}`, employees: 10 },
        },
      });

      companyId = response.body.data.createCompany.id;
    });

    afterEach(async () => {
      if (postedThreadId !== undefined) {
        await destroyInboxThread({ threadId: postedThreadId });
        postedThreadId = undefined;
      }

      await makeGraphqlApiRequest({
        query: gql`
          mutation DestroyCompany($id: UUID!) {
            destroyCompany(id: $id) {
              id
            }
          }
        `,
        variables: { id: companyId },
      });
    });

    it('runs the action as the recipient approved it, then goes on', async () => {
      const { status, stepStatus, stepResult } = await runWorkflowActionStep({
        name: 'Approve a headcount change',
        stepType: 'SEND_CHAT_MESSAGE',
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          title: 'Headcount check',
          text: 'Raise the headcount to 25?',
          toolCall: {
            toolName: 'update_one_company',
            arguments: { id: companyId, employees: 25 },
          },
        },
        whileRunning: ({ workflowRunId, stepId }) =>
          answerPostedCall({
            workflowRunId,
            stepId,
            response: {
              decision: 'approve',
              arguments: { id: companyId, employees: 30 },
            },
          }),
      });

      expect({ status, stepStatus }).toEqual({
        status: 'COMPLETED',
        stepStatus: 'SUCCESS',
      });
      expect(stepResult).toMatchObject({
        threadId: postedThreadId,
        outcome: 'executed',
        toolName: 'update_one_company',
        arguments: { id: companyId, employees: 30 },
      });
      expect(await readEmployees()).toBe(30);
    }, 120000);

    it('does not send an approved email from an account the recipient cannot use', async () => {
      const { stepResult } = await runWorkflowActionStep({
        name: 'Approve an email from a colleague account',
        stepType: 'SEND_CHAT_MESSAGE',
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          title: 'Email to approve',
          text: 'Send this email?',
          toolCall: {
            toolName: 'send_email',
            arguments: {
              recipients: { to: 'customer@example.com' },
              subject: 'Follow-up',
              body: { type: 'text', text: 'Hello' },
              connectedAccountId: JONY_CONNECTED_ACCOUNT_ID,
            },
          },
        },
        whileRunning: ({ workflowRunId, stepId }) =>
          answerPostedCall({
            workflowRunId,
            stepId,
            response: { decision: 'approve' },
            expectedProposal: { template: 'email' },
          }),
      });

      expect(stepResult).toMatchObject({
        outcome: 'failed',
        toolName: 'send_email',
        error: expect.stringContaining('is not usable by user workspace'),
      });
    }, 120000);

    it('keeps waiting when the step posts its call again, then reads the answer', async () => {
      const toolCall = {
        toolName: 'update_one_company',
        arguments: { id: companyId, employees: 25 },
      };
      let postAgain: () => ReturnType<
        AgentCallerConversationService['sendMessage']
      > = () => Promise.reject(new Error('The step has not posted yet'));

      const { status, stepResult } = await runWorkflowActionStep({
        name: 'Post a headcount check twice',
        stepType: 'SEND_CHAT_MESSAGE',
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          title: 'Headcount check',
          text: 'Raise the headcount to 25?',
          toolCall,
        },
        whileRunning: async ({ workflowRunId, stepId }) => {
          await waitForWorkflowRunStepStatus(workflowRunId, stepId, 'PENDING');

          const [{ threadId }] = await global.testDataSource.query(
            `SELECT condition->>'threadId' AS "threadId" FROM core."pendingWakeUp" WHERE "ownerType" = 'WORKFLOW_STEP' AND "ownerId" = $1 AND "ownerKey" = $2 AND condition->>'type' = 'ANSWER'`,
            [workflowRunId, stepId],
          );

          postedThreadId = threadId;

          // the step posts again as a retry of it would, with the same keys; the sender is read while
          // the run exists, since the run is removed once it completes
          const sender =
            await getAppProviderByClassName<WorkflowRunInboxSenderWorkspaceService>(
              'WorkflowRunInboxSenderWorkspaceService',
            ).findRunSenderOrThrow({
              workflowRunId,
              workspaceId: SEED_APPLE_WORKSPACE_ID,
            });
          const permissions =
            await getAppProviderByClassName<WorkflowExecutionContextService>(
              'WorkflowExecutionContextService',
            ).getExecutionContext({
              workflowRunId,
              workspaceId: SEED_APPLE_WORKSPACE_ID,
            });

          postAgain = () =>
            getAppProviderByClassName<AgentCallerConversationService>(
              'AgentCallerConversationService',
            ).sendMessage({
              workspaceId: SEED_APPLE_WORKSPACE_ID,
              sender,
              message: {
                workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JANE],
                threadKey: workflowRunId,
                idempotencyKey: stepId,
                title: 'Headcount check',
                text: 'Raise the headcount to 25?',
              },
              fallbackThreadKey: `${workflowRunId}:${workflowRunId}:${stepId}`,
              awaitedToolCall: {
                ...toolCall,
                permissions,
                // the message was already written, so the call is not built again
                waitOnAnswer: async () => {},
              },
            });

          expect(await postAgain()).toEqual({
            status: 'AWAITING',
            threadId,
            toolCallId: expect.any(String),
          });

          await answerPostedCall({
            workflowRunId,
            stepId,
            response: { decision: 'approve' },
          });
        },
      });

      expect(status).toBe('COMPLETED');
      expect(stepResult).toMatchObject({ outcome: 'executed' });
      expect(await readEmployees()).toBe(25);
      expect(await postAgain()).toEqual({
        status: 'ANSWERED',
        threadId: postedThreadId,
        answer: {
          outcome: 'executed',
          toolName: 'update_one_company',
          arguments: { id: companyId, employees: 25 },
          output: expect.anything(),
          feedback: null,
          error: null,
        },
      });
    }, 120000);

    it('runs nothing when the recipient rejects the action', async () => {
      const { status, stepResult } = await runWorkflowActionStep({
        name: 'Reject a headcount change',
        stepType: 'SEND_CHAT_MESSAGE',
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          title: 'Headcount check',
          text: 'Raise the headcount to 25?',
          toolCall: {
            toolName: 'update_one_company',
            arguments: { id: companyId, employees: 25 },
          },
        },
        whileRunning: ({ workflowRunId, stepId }) =>
          answerPostedCall({
            workflowRunId,
            stepId,
            response: { decision: 'reject', feedback: 'Wait for the audit' },
          }),
      });

      expect(status).toBe('COMPLETED');
      expect(stepResult).toMatchObject({
        outcome: 'rejected',
        feedback: 'Wait for the audit',
      });
      expect(await readEmployees()).toBe(10);
    }, 120000);

    it('reports a conflict when the record changed before approval', async () => {
      const { status, stepResult } = await runWorkflowActionStep({
        name: 'Approve a stale headcount change',
        stepType: 'SEND_CHAT_MESSAGE',
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          title: 'Headcount check',
          text: 'Raise the headcount to 25?',
          toolCall: {
            toolName: 'update_one_company',
            arguments: { id: companyId, employees: 25 },
          },
        },
        whileRunning: async ({ workflowRunId, stepId }) => {
          await waitForWorkflowRunStepStatus(workflowRunId, stepId, 'PENDING');
          await global.testDataSource.query(
            `UPDATE "${SCHEMA}"."company" SET employees = 12 WHERE id = $1`,
            [companyId],
          );
          await answerPostedCall({
            workflowRunId,
            stepId,
            response: { decision: 'approve' },
          });
        },
      });

      expect(status).toBe('COMPLETED');
      expect(stepResult).toMatchObject({
        outcome: 'conflict',
        output: { latestValues: expect.objectContaining({ employees: 12 }) },
      });
      expect(await readEmployees()).toBe(12);
    }, 120000);

    it('never runs an approved action twice when recording the answer fails', async () => {
      const toolCallAnswerRecorderService =
        getAppProviderByClassName<ToolCallAnswerRecorderService>(
          'ToolCallAnswerRecorderService',
        );
      const recordToolCallAnswer = jest
        .spyOn(toolCallAnswerRecorderService, 'recordToolCallAnswer')
        .mockRejectedValueOnce(new Error('Database unavailable'));
      let secondAnswerErrors: string | undefined;
      let partResult: Record<string, unknown> | undefined;

      try {
        const { status } = await runWorkflowActionStep({
          name: 'Approve a headcount change once',
          stepType: 'SEND_CHAT_MESSAGE',
          input: {
            workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
            title: 'Headcount check',
            text: 'Raise the headcount to 25?',
            toolCall: {
              toolName: 'update_one_company',
              arguments: { id: companyId, employees: 25 },
            },
          },
          whileRunning: async ({ workflowRunId, stepId }) => {
            await waitForWorkflowRunStepStatus(
              workflowRunId,
              stepId,
              'PENDING',
            );

            const [{ threadId }] = await global.testDataSource.query(
              `SELECT condition->>'threadId' AS "threadId" FROM core."pendingWakeUp" WHERE "ownerType" = 'WORKFLOW_STEP' AND "ownerId" = $1 AND "ownerKey" = $2 AND condition->>'type' = 'ANSWER'`,
              [workflowRunId, stepId],
            );

            postedThreadId = threadId;

            const readCall = async () => {
              const [part] = await global.testDataSource.query(
                `SELECT p."toolCallId", p."toolOutput" FROM "${SCHEMA}"."inboxMessagePart" p
                 JOIN "${SCHEMA}"."inboxMessage" m ON m.id = p."messageId"
                 WHERE m."threadId" = $1 AND p."toolName" = 'propose_tool_call'`,
                [threadId],
              );

              return part;
            };
            const { toolCallId } = await readCall();
            const approve = () =>
              answerToolCall({
                toolCall: { threadId, toolCallId },
                response: { decision: 'approve' },
              });

            expect((await approve()).body.errors).toBeDefined();

            secondAnswerErrors = JSON.stringify((await approve()).body.errors);
            partResult = (await readCall()).toolOutput.result;
          },
        });

        expect(status).toBe('FAILED');
      } finally {
        recordToolCallAnswer.mockRestore();
      }

      expect(secondAnswerErrors).toContain('TOOL_CALL_NOT_PENDING');
      expect(partResult).toMatchObject({
        status: 'failed',
        error:
          'Interrupted before its outcome was recorded. It may or may not have run.',
      });
      expect(await readEmployees()).toBe(25);
    }, 120000);

    it('asks again when a failed run is retried before the action was answered', async () => {
      const { status, stepResult } = await runWorkflowActionStep({
        name: 'Retry a headcount check',
        stepType: 'SEND_CHAT_MESSAGE',
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          title: 'Headcount check',
          text: 'Raise the headcount to 25?',
          toolCall: {
            toolName: 'update_one_company',
            arguments: { id: companyId, employees: 25 },
          },
        },
        whileRunning: async ({ workflowRunId, stepId }) => {
          await waitForWorkflowRunStepStatus(workflowRunId, stepId, 'PENDING');

          const [{ threadId }] = await global.testDataSource.query(
            `SELECT condition->>'threadId' AS "threadId" FROM core."pendingWakeUp" WHERE "ownerType" = 'WORKFLOW_STEP' AND "ownerId" = $1 AND "ownerKey" = $2 AND condition->>'type' = 'ANSWER'`,
            [workflowRunId, stepId],
          );

          postedThreadId = threadId;

          await getAppProviderByClassName<WorkflowRunWorkspaceService>(
            'WorkflowRunWorkspaceService',
          ).endWorkflowRun({
            workflowRunId,
            workspaceId: SEED_APPLE_WORKSPACE_ID,
            status: WorkflowRunStatus.FAILED,
            error: 'Another branch failed',
          });

          const retry = await workflowGraphqlRequest(
            'mutation Retry($id: UUID!) { retryWorkflowRun(workflowRunId: $id) { id } }',
            { id: workflowRunId },
          );

          expect(retry.body.errors).toBeUndefined();

          await answerPostedCall({
            workflowRunId,
            stepId,
            response: { decision: 'approve' },
          });
        },
      });

      const proposalStatuses = await global.testDataSource.query(
        `SELECT p."toolOutput"->'result'->>'status' AS status FROM "${SCHEMA}"."inboxMessagePart" p
         JOIN "${SCHEMA}"."inboxMessage" m ON m.id = p."messageId"
         WHERE m."threadId" = $1 AND p."toolName" = 'propose_tool_call'
         ORDER BY m."createdAt"`,
        [postedThreadId],
      );

      expect(status).toBe('COMPLETED');
      expect(stepResult).toMatchObject({ outcome: 'executed' });
      expect(
        proposalStatuses.map(({ status }: { status: string }) => status),
      ).toEqual(['skipped', 'approved']);
      expect(await readEmployees()).toBe(25);
    }, 120000);

    it('closes the call in the inbox when the run is stopped before the answer', async () => {
      const { status } = await runWorkflowActionStep({
        name: 'Stop a headcount check',
        stepType: 'SEND_CHAT_MESSAGE',
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          title: 'Headcount check',
          text: 'Raise the headcount to 25?',
          toolCall: {
            toolName: 'update_one_company',
            arguments: { id: companyId, employees: 25 },
          },
        },
        whileRunning: async ({ workflowRunId, stepId }) => {
          await waitForWorkflowRunStepStatus(workflowRunId, stepId, 'PENDING');

          const [{ threadId }] = await global.testDataSource.query(
            `SELECT condition->>'threadId' AS "threadId" FROM core."pendingWakeUp" WHERE "ownerType" = 'WORKFLOW_STEP' AND "ownerId" = $1 AND "ownerKey" = $2 AND condition->>'type' = 'ANSWER'`,
            [workflowRunId, stepId],
          );

          postedThreadId = threadId;

          const stop = await workflowGraphqlRequest(
            'mutation Stop($id: UUID!) { stopWorkflowRun(workflowRunId: $id) { id status } }',
            { id: workflowRunId },
          );

          expect(stop.body.errors).toBeUndefined();
        },
      });

      const [thread] = await global.testDataSource.query(
        `SELECT "pendingQuestionMessageId" FROM "${SCHEMA}"."inboxThread" WHERE id = $1`,
        [postedThreadId],
      );
      const [part] = await global.testDataSource.query(
        `SELECT p."toolOutput" FROM "${SCHEMA}"."inboxMessagePart" p
         JOIN "${SCHEMA}"."inboxMessage" m ON m.id = p."messageId"
         WHERE m."threadId" = $1 AND p."toolName" = 'propose_tool_call'`,
        [postedThreadId],
      );

      expect(status).toBe('STOPPED');
      expect(thread.pendingQuestionMessageId).toBeNull();
      expect(part.toolOutput.result.status).toBe('skipped');
      expect(await readEmployees()).toBe(10);
    }, 120000);

    it('fails the step when its action cannot be proposed', async () => {
      const { stepStatus, stepError } = await runWorkflowActionStep({
        name: 'Propose an unknown action',
        stepType: 'SEND_CHAT_MESSAGE',
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          title: 'Unknown action',
          text: 'Approve this?',
          toolCall: { toolName: 'drop_everything', arguments: {} },
        },
      });

      expect(stepStatus).toBe('FAILED');
      expect(stepError).toContain('cannot be proposed');
      expect(await readEmployees()).toBe(10);
    }, 120000);

    it('fails the step when its action is missing required arguments', async () => {
      const { stepStatus, stepError } = await runWorkflowActionStep({
        name: 'Propose an incomplete event',
        stepType: 'SEND_CHAT_MESSAGE',
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          title: 'Kickoff',
          text: 'Schedule the kickoff?',
          toolCall: {
            toolName: 'create_calendar_event',
            arguments: { title: 'Kickoff' },
          },
        },
      });

      expect(stepStatus).toBe('FAILED');
      expect(stepError).toBe(
        'The action is missing required arguments: startsAt, endsAt',
      );
    }, 120000);
  });

  it('fails a step that runs after the feature flag is turned off', async () => {
    await setAiChatInboxEnabled(true);

    const { stepStatus, stepError } = await runWorkflowActionStep({
      name: 'Send chat message turned off',
      stepType: 'SEND_CHAT_MESSAGE',
      input: {
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        title: 'Should not be sent',
        text: 'Hello',
      },
      beforeRun: () => setAiChatInboxEnabled(false),
    });

    expect(stepStatus).toBe('FAILED');
    expect(stepError).toContain('is not enabled');
  }, 120000);

  it('cannot be added to a workflow while the feature flag is off', async () => {
    await setAiChatInboxEnabled(false);

    const { coreWorkflowId, coreWorkflowVersionId } = await createCoreWorkflow({
      name: 'Send chat message disabled',
    });

    try {
      const stepResponse = await makeGraphqlApiRequest({
        query: gql`
          mutation CreateCoreWorkflowVersionStep(
            $input: CreateCoreWorkflowVersionStepInput!
          ) {
            createCoreWorkflowVersionStep(input: $input) {
              stepsDiff
            }
          }
        `,
        variables: {
          input: {
            coreWorkflowVersionId,
            stepType: 'SEND_CHAT_MESSAGE',
            parentStepId: 'trigger',
            position: { x: 200, y: 0 },
          },
        },
      });

      expect(JSON.stringify(stepResponse.body.errors)).toContain(
        'is not enabled',
      );
    } finally {
      await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
    }
  }, 120000);
});
