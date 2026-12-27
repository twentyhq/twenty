import { randomUUID } from 'node:crypto';

import gql from 'graphql-tag';
import { configureChatParticipationModels } from 'test/integration/ai/utils/configure-chat-participation-models.util';
import { createChatParticipationTestContext } from 'test/integration/ai/utils/create-chat-participation-test-context.util';
import { writeChatMemberMessage } from 'test/integration/ai/utils/write-chat-member-message.util';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { updateOneAgent } from 'test/integration/metadata/suites/agent/utils/update-one-agent.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import {
  buildAgentExecutionResult,
  buildWaitingAgentExecutionResult,
  mockAgentRunTurns,
} from 'test/utils/mock-agent-run-turns.util';
import { buildApplicationAuthContext } from 'src/engine/core-modules/auth/utils/build-application-auth-context.util';
import { type AgentTrigger } from 'twenty-shared/application';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { type ApplicationLookupService } from 'src/engine/core-modules/application/application-lookup/application-lookup.service';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { type PendingWakeUpResolverService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up-resolver.service';
import { type PendingWakeUpService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up.service';
import { AiChatAssistantMode } from 'src/engine/core-modules/workspace/enums/ai-chat-assistant-mode.enum';
import { fromWorkspaceEntityToFlat } from 'src/engine/core-modules/workspace/utils/from-workspace-entity-to-flat.util';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { RUN_AGENT_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/run-agent-job-name.constant';
import { type AgentRunService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run.service';
import { type AgentRunConversationService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-conversation.service';
import { type AgentRunContinuationService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-continuation.service';
import { type AgentRunSuspensionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-suspension.service';
import { type AgentRunSettlementService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-settlement.service';
import { type AgentExecutionResult } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-execution-result.type';
import { type AgentRunContinuationCompletion } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-continuation-completion.type';
import { type AgentRunSuspension } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-suspension.type';
import { buildAgentRunThreadId } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-thread-id.util';
import { buildAgentRunContinuationTurnId } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-continuation-turn-id.util';
import { readAgentRunSuspensionOrThrow } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/read-agent-run-suspension-or-throw.util';
import { INBOX_WAITING_RUN_OWNER_TYPE } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-waiting-run-owner-type.constant';
import { InboxMemberMessagePlacement } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-member-message-placement.enum';
import { FLUSH_QUEUED_INBOX_MESSAGES_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/flush-queued-inbox-messages-job-name.constant';
import { type InboxQueueService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-queue.service';
import { type InboxReplyContinuationPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-reply-continuation-policy.service';
import { type InboxStreamHeartbeatService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-heartbeat.service';
import { type InboxStreamRecoveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-recovery.service';
import { type InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { type InboxThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-access.service';
import { type StreamInboxJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/stream-inbox-job.types';
import { AGENT_TURN_INTERRUPTED_ERROR } from 'src/engine/metadata-modules/ai/ai-history/constants/agent-turn-interrupted-error.constant';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { type AgentTurnRecorderService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-turn-recorder.service';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { type AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { type AgentTriggerRunnerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-runner.service';
import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { API_KEY_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/api-key-data-seeds.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

const workspaceId = SEED_APPLE_WORKSPACE_ID;
const schema = getWorkspaceSchemaName(workspaceId);

const replyingResult = buildAgentExecutionResult({
  isPaused: false,
  result: { response: 'Followed up' },
  steps: [
    { content: [{ type: 'text', text: 'Followed up' }] },
  ] as AgentExecutionResult['steps'],
});

const mockAgent = (...results: AgentExecutionResult[]) =>
  mockAgentRunTurns(...results);

const findSuspensions = (callerType: string, agentId: string) =>
  global.testDataSource.query(
    `SELECT id, "ownerId" AS "threadId", "ownerType", condition FROM core."pendingWakeUp"
     WHERE "ownerType" = 'AGENT_RUN' AND payload->'caller'->>'type' = $1
       AND payload->'caller'->'ref'->>'agentId' = $2`,
    [callerType, agentId],
  );

// the turn stops running before the run's wake-up is armed, so the suspension is read until it shows
const findSuspensionEventually = async (
  callerType: string,
  agentId: string,
) => {
  await expectEventually(async () => {
    expect(await findSuspensions(callerType, agentId)).toHaveLength(1);
  });

  const [suspension] = await findSuspensions(callerType, agentId);

  return suspension;
};

const findWaitCallStatus = async (threadId: string) => {
  const [part] = await global.testDataSource.query(
    `SELECT part."toolOutput"->'result'->>'status' AS status FROM "${schema}"."inboxMessagePart" part
     JOIN "${schema}"."inboxMessage" message ON message.id = part."messageId"
     WHERE message."threadId" = $1 AND part."toolName" IN ('wait_for_duration', 'wait_for_event')`,
    [threadId],
  );

  return part?.status;
};

const findTurnStatuses = async (threadId: string) =>
  (
    await global.testDataSource.query(
      `SELECT status FROM "${schema}"."agentTurn" WHERE "threadId" = $1 ORDER BY "createdAt"`,
      [threadId],
    )
  ).map(({ status }: { status: string }) => status);

const findWaiters = async (threadId: string) =>
  global.testDataSource.query(
    `SELECT id FROM core."pendingWakeUp"
     WHERE "ownerId" = $1 AND "ownerType" = $2 ORDER BY "createdAt"`,
    [threadId, INBOX_WAITING_RUN_OWNER_TYPE],
  );

const findUserMessageTexts = async (threadId: string) =>
  (
    await global.testDataSource.query(
      `SELECT part."textContent" AS text FROM "${schema}"."inboxMessagePart" part
       JOIN "${schema}"."inboxMessage" message ON message.id = part."messageId"
       WHERE message."threadId" = $1 AND message.role = 'user' AND part.type = 'text'
       ORDER BY message."createdAt"`,
      [threadId],
    )
  ).map(({ text }: { text: string }) => text);

const getStoredThread = async (threadId: string) => {
  const [thread]: InboxThreadWorkspaceEntity[] =
    await global.testDataSource.query(
      `SELECT * FROM "${schema}"."inboxThread" WHERE id = $1`,
      [threadId],
    );

  return thread;
};

const giveThreadToMember = async (threadId: string): Promise<void> => {
  await getAppProviderByClassName<WorkspaceOrmManager>(
    'WorkspaceOrmManager',
  ).executeTransactionInWorkspaceContext(
    async (transactionScope) => {
      await transactionScope.executeRawQuery(
        `UPDATE "${schema}"."inboxThread" SET "workspaceMemberId" = $2
         WHERE id = $1 AND "workspaceMemberId" IS NULL`,
        [threadId, WORKSPACE_MEMBER_DATA_SEED_IDS.JANE],
      );

      await getAppProviderByClassName<InboxThreadAccessService>(
        'InboxThreadAccessService',
      ).recomputeThreadsAccess({
        workspaceId,
        threadIds: [threadId],
        participantIds: [],
        transactionScope,
      });
    },
    buildSystemAuthContext(workspaceId),
    { lite: true },
  );
};

const holdConversation = async (threadId: string): Promise<string> => {
  const streamId = randomUUID();

  await getAppProviderByClassName<InboxStreamHeartbeatService>(
    'InboxStreamHeartbeatService',
  ).markClaimed(streamId);
  await global.testDataSource.query(
    `UPDATE "${schema}"."inboxThread" SET "activeStreamId" = $2 WHERE id = $1`,
    [threadId, streamId],
  );

  return streamId;
};

const releaseConversation = (threadId: string, streamId: string) =>
  getAppProviderByClassName<InboxStreamRecoveryService>(
    'InboxStreamRecoveryService',
  ).release({ threadId, workspaceId, streamId, shouldFlush: true });

describe('agent runs that wait (integration)', () => {
  const triggerId = randomUUID();
  const trigger: AgentTrigger = {
    id: triggerId,
    type: 'CRON',
    isActive: true,
    instructions: 'Follow up with new leads',
    settings: { pattern: '0 9 * * *' },
  };
  let agentId: string;
  let agentUniversalIdentifier: string;
  let agentApplicationId: string;

  beforeAll(async () => {
    const { data } = await createOneAgent({
      expectToFail: false,
      input: {
        label: 'Waiting Agent',
        prompt: 'Follow up with leads',
        modelId: TEST_AI_MODEL_ID,
        triggers: [trigger],
      },
    });

    agentId = data.createOneAgent.id;

    const [agent] = await global.testDataSource.query(
      `SELECT "universalIdentifier", "applicationId" FROM core.agent WHERE id = $1`,
      [agentId],
    );

    agentUniversalIdentifier = agent.universalIdentifier;
    agentApplicationId = agent.applicationId;
  });

  afterEach(() => jest.restoreAllMocks());

  afterAll(async () => {
    await deleteOneAgent({ expectToFail: false, input: { id: agentId } });
  });

  // a trigger starts its run in a job, so the run is awaited until its first turn is no longer running
  const runTrigger = async () => {
    const [{ startedAt }] = await global.testDataSource.query(
      `SELECT now() AS "startedAt"`,
    );

    await getAppProviderByClassName<AgentTriggerRunnerService>(
      'AgentTriggerRunnerService',
    ).run({
      workspaceId,
      agentId,
      triggerId,
      payload: { type: 'CRON', firedAt: new Date().toISOString() },
    });

    await expectEventually(async () => {
      const [turn] = await global.testDataSource.query(
        `SELECT status FROM "${schema}"."agentTurn"
         WHERE "agentId" = $1 AND "createdAt" >= $2 ORDER BY "createdAt" LIMIT 1`,
        [agentId, startedAt],
      );

      expect(turn?.status ?? 'running').not.toBe('running');
    });
  };

  const buildRunOnThread = async ({
    threadKey = `lead:${randomUUID()}`,
    waitForCompletion,
  }: {
    threadKey?: string;
    waitForCompletion?: boolean;
  } = {}) => {
    const agentRunService =
      getAppProviderByClassName<AgentRunService>('AgentRunService');
    const workspace = fromWorkspaceEntityToFlat(
      await getCoreRepository<WorkspaceEntity>(WorkspaceEntity).findOneByOrFail(
        { id: workspaceId },
      ),
    );
    const callerApplication =
      await getAppProviderByClassName<ApplicationLookupService>(
        'ApplicationLookupService',
      ).findById({ id: agentApplicationId, workspaceId });

    assertIsDefinedOrThrow(callerApplication);

    return (content: string) =>
      agentRunService.run({
        authContext: buildApplicationAuthContext({
          workspace,
          application: callerApplication,
        }),
        workspace,
        requestUserWorkspaceId: null,
        requestWorkspaceMemberId: null,
        callerApplication,
        input: {
          agentUniversalIdentifier,
          input: [{ role: 'user', content }],
          thread: { key: threadKey },
          waitForCompletion,
        },
      });
  };

  it('lets a triggered agent wait for a duration and go on once the wake-up resolves', async () => {
    const runTurn = mockAgent(
      buildWaitingAgentExecutionResult(),
      replyingResult,
    );

    await runTrigger();

    const suspension = await findSuspensionEventually('AGENT_TRIGGER', agentId);

    expect(suspension).toMatchObject({
      ownerType: 'AGENT_RUN',
      condition: { type: 'TIME' },
    });

    expect(runTurn.mock.calls[0][0].baseSystemPrompt).toContain(
      'wait_for_duration',
    );
    expect(Object.keys(runTurn.mock.calls[0][0].pausingTools ?? {})).toEqual([
      'wait_for_event',
      'wait_for_duration',
    ]);

    // the wake-up goes once the run went on, just after its turn closes
    await expectEventually(async () => {
      expect(await findTurnStatuses(suspension.threadId)).toEqual([
        'completed',
        'completed',
      ]);
      expect(await findSuspensions('AGENT_TRIGGER', agentId)).toEqual([]);
    });

    expect(runTurn).toHaveBeenCalledTimes(2);
    expect(runTurn.mock.calls[1][0].messages).toEqual([]);
    expect(JSON.stringify(runTurn.mock.calls[1][0].priorMessages)).toContain(
      'The wait is over.',
    );
  });

  it('counts a run that paused and went on as one run', async () => {
    const readRuns = async () => {
      const { body } = await makeMetadataApiRequest({
        query: gql`
          query AgentRunsOfWaitingAgent($agentId: UUID!) {
            agentRuns(agentId: $agentId) {
              id
              status
              inputTokens
            }
            agentRunInsights(agentId: $agentId, timeZone: "UTC") {
              runCount
              dailyRunCounts {
                completedRunCount
                otherRunCount
              }
            }
            agentRunSummaries {
              agentId
              runCountLast14Days
            }
          }
        `,
        variables: { agentId },
      });

      expect(body.errors).toBeUndefined();

      const {
        agentRuns,
        agentRunInsights,
        agentRunSummaries,
      }: {
        agentRuns: { id: string; status: string; inputTokens: number }[];
        agentRunInsights: {
          runCount: number;
          dailyRunCounts: {
            completedRunCount: number;
            otherRunCount: number;
          }[];
        };
        agentRunSummaries: { agentId: string; runCountLast14Days: number }[];
      } = body.data;
      const { dailyRunCounts } = agentRunInsights;
      const today = dailyRunCounts[dailyRunCounts.length - 1];

      return {
        runs: agentRuns,
        runCount: agentRunInsights.runCount,
        completedRunCountToday: today?.completedRunCount ?? 0,
        otherRunCountToday: today?.otherRunCount ?? 0,
        summaryRunCount:
          agentRunSummaries.find((summary) => summary.agentId === agentId)
            ?.runCountLast14Days ?? 0,
      };
    };

    const before = await readRuns();

    mockAgent(buildWaitingAgentExecutionResult(), replyingResult);

    await runTrigger();

    const { threadId } = await findSuspensionEventually(
      'AGENT_TRIGGER',
      agentId,
    );

    await expectEventually(async () => {
      expect(await findTurnStatuses(threadId)).toEqual([
        'completed',
        'completed',
      ]);
      expect(await findSuspensions('AGENT_TRIGGER', agentId)).toEqual([]);
    });

    const [firstTurn, continuationTurn] = await global.testDataSource.query(
      `SELECT id, "runId", "inputTokens" FROM "${schema}"."agentTurn"
       WHERE "threadId" = $1 ORDER BY "createdAt"`,
      [threadId],
    );

    expect(firstTurn.runId).toBeNull();
    expect(continuationTurn.runId).toBe(firstTurn.id);

    const after = await readRuns();
    const newRuns = after.runs.filter(
      ({ id }) => !before.runs.some((run) => run.id === id),
    );

    expect(newRuns).toEqual([
      {
        id: firstTurn.id,
        status: 'COMPLETED',
        inputTokens: firstTurn.inputTokens + continuationTurn.inputTokens,
      },
    ]);
    expect(after.runCount - before.runCount).toBe(1);
    expect(after.summaryRunCount - before.summaryRunCount).toBe(1);
    expect(after.completedRunCountToday - before.completedRunCountToday).toBe(
      1,
    );
    expect(after.otherRunCountToday).toBe(before.otherRunCountToday);
  });

  it.each([
    { title: 'with its identity', hasIdentity: true },
    { title: 'suspended before identities were recorded', hasIdentity: false },
  ])(
    'resumes a triggered run $title as the agent of its application',
    async ({ hasIdentity }) => {
      const runTurn = mockAgent(
        buildWaitingAgentExecutionResult({
          toolName: 'wait_for_event',
          wait: {
            type: 'EVENT',
            eventName: 'opportunity.deleted',
            recordId: randomUUID(),
          },
        }),
        replyingResult,
      );

      await runTrigger();

      const { id: wakeUpId, threadId } = await findSuspensionEventually(
        'AGENT_TRIGGER',
        agentId,
      );
      const [{ identity }] = await global.testDataSource.query(
        `SELECT payload->'caller'->'ref'->'identity' AS identity
         FROM core."pendingWakeUp" WHERE id = $1`,
        [wakeUpId],
      );

      expect(identity).toEqual({
        authority: { type: 'application' },
        limits: [],
      });

      if (!hasIdentity) {
        await global.testDataSource.query(
          `UPDATE core."pendingWakeUp" SET payload = payload #- '{caller,ref,identity}' WHERE id = $1`,
          [wakeUpId],
        );
      }

      await getAppProviderByClassName<PendingWakeUpResolverService>(
        'PendingWakeUpResolverService',
      ).resolve({ workspaceId, wakeUpId });

      await expectEventually(async () => {
        expect((await findTurnStatuses(threadId)).at(-1)).toBe('completed');
      });

      expect(runTurn).toHaveBeenCalledTimes(2);

      for (const [{ executionContext }] of runTurn.mock.calls) {
        expect(executionContext.authContext).toMatchObject({
          type: 'application',
          agentId,
          actingAgent: { id: agentId },
        });
      }
    },
  );

  it('continues one conversation across the firings of a trigger scoped to it', async () => {
    const runTurn = mockAgent(replyingResult, replyingResult);
    const threadId = buildAgentRunThreadId({
      applicationId: agentApplicationId,
      agentId,
      threadKey: `trigger:${triggerId}`,
    });

    await updateOneAgent({
      expectToFail: false,
      input: {
        id: agentId,
        triggers: [{ ...trigger, conversation: { scope: 'TRIGGER' } }],
      },
    });

    try {
      await runTrigger();
      await expectEventually(async () => {
        expect(await findTurnStatuses(threadId)).toEqual(['completed']);
      });

      await runTrigger();
      await expectEventually(async () => {
        expect(await findTurnStatuses(threadId)).toEqual([
          'completed',
          'completed',
        ]);
      });

      expect(JSON.stringify(runTurn.mock.calls[1][0].priorMessages)).toContain(
        'Followed up',
      );
    } finally {
      await updateOneAgent({
        expectToFail: false,
        input: { id: agentId, triggers: [trigger] },
      });
    }
  });

  it('starts a conversation of its own for a firing that finds the one of its trigger waiting on an earlier run', async () => {
    const runTurn = mockAgent(
      buildWaitingAgentExecutionResult({
        toolName: 'wait_for_event',
        wait: {
          type: 'EVENT',
          eventName: 'opportunity.deleted',
          recordId: randomUUID(),
        },
      }),
      replyingResult,
    );
    const scopedTriggerId = randomUUID();

    await updateOneAgent({
      expectToFail: false,
      input: {
        id: agentId,
        triggers: [
          {
            ...trigger,
            id: scopedTriggerId,
            conversation: { scope: 'TRIGGER' },
          },
        ],
      },
    });

    const fire = () =>
      getAppProviderByClassName<AgentTriggerRunnerService>(
        'AgentTriggerRunnerService',
      ).run({
        workspaceId,
        agentId,
        triggerId: scopedTriggerId,
        payload: { type: 'CRON', firedAt: new Date().toISOString() },
      });

    try {
      await fire();

      const { id: wakeUpId, threadId } = await findSuspensionEventually(
        'AGENT_TRIGGER',
        agentId,
      );

      await fire();

      await expectEventually(() => {
        expect(runTurn).toHaveBeenCalledTimes(2);
      });

      const ownThreadId = runTurn.mock.calls[1][0].threadId;

      assertIsDefinedOrThrow(ownThreadId);
      expect(ownThreadId).not.toBe(threadId);
      await expectEventually(async () => {
        expect(await findTurnStatuses(ownThreadId)).toEqual(['completed']);
      });
      expect(await findTurnStatuses(threadId)).toEqual(['waiting_for_input']);
      expect(await findSuspensions('AGENT_TRIGGER', agentId)).toEqual([
        expect.objectContaining({ id: wakeUpId }),
      ]);
    } finally {
      await updateOneAgent({
        expectToFail: false,
        input: { id: agentId, triggers: [trigger] },
      });

      // its trigger is gone, so resolving the wake-up drops the waiting run
      for (const { id } of await findSuspensions('AGENT_TRIGGER', agentId)) {
        await getAppProviderByClassName<PendingWakeUpResolverService>(
          'PendingWakeUpResolverService',
        ).resolve({ workspaceId, wakeUpId: id });
      }
    }

    expect(await findSuspensions('AGENT_TRIGGER', agentId)).toEqual([]);
  });

  it('drops a waiting triggered run once its trigger is turned off', async () => {
    // an event that never happens, so only the explicit resolution below wakes the run up
    const runTurn = mockAgent(
      buildWaitingAgentExecutionResult({
        toolName: 'wait_for_event',
        wait: {
          type: 'EVENT',
          eventName: 'opportunity.deleted',
          recordId: randomUUID(),
        },
      }),
      replyingResult,
    );

    await runTrigger();

    const { id: wakeUpId, threadId } = await findSuspensionEventually(
      'AGENT_TRIGGER',
      agentId,
    );

    expect(await findWaitCallStatus(threadId)).toBe('pending');
    expect(await findTurnStatuses(threadId)).toEqual(['waiting_for_input']);

    await updateOneAgent({
      expectToFail: false,
      input: {
        id: agentId,
        triggers: [{ ...trigger, isActive: false }],
      },
    });

    await getAppProviderByClassName<PendingWakeUpResolverService>(
      'PendingWakeUpResolverService',
    ).resolve({ workspaceId, wakeUpId });

    expect(await findSuspensions('AGENT_TRIGGER', agentId)).toEqual([]);

    expect(runTurn).toHaveBeenCalledTimes(1);
    expect(await findWaitCallStatus(threadId)).toBe('cancelled');
    expect(await findTurnStatuses(threadId)).toEqual(['cancelled']);

    await updateOneAgent({
      expectToFail: false,
      input: { id: agentId, triggers: [trigger] },
    });
  });

  it('keeps a triggered run waiting when queued input is blocked and resumes it for a later allowed message', async () => {
    const context = await createChatParticipationTestContext();
    const runTurn = mockAgent(
      buildWaitingAgentExecutionResult({
        toolName: 'wait_for_event',
        wait: {
          type: 'EVENT',
          eventName: 'opportunity.deleted',
          recordId: randomUUID(),
        },
      }),
      replyingResult,
    );
    const queueService =
      getAppProviderByClassName<InboxQueueService>('InboxQueueService');

    try {
      await runTrigger();

      const { id: wakeUpId, threadId } = await findSuspensionEventually(
        'AGENT_TRIGGER',
        agentId,
      );

      context.registerThread(threadId);
      await giveThreadToMember(threadId);

      const thread = await getStoredThread(threadId);

      const queueMemberMessage = async ({
        text,
        isAssistantMentioned,
      }: {
        text: string;
        isAssistantMentioned: boolean;
      }) => {
        const streamId = await holdConversation(threadId);

        await writeChatMemberMessage({
          actor: {
            workspaceId,
            userWorkspaceId: context.userWorkspaceId,
            workspaceMemberId: context.workspaceMemberId,
          },
          thread,
          message: { text },
          placement: InboxMemberMessagePlacement.QUEUED,
          assistantReplyContext: {
            isAssistantMentioned,
            isDirectAssistantChat: false,
          },
        });

        return streamId;
      };
      const blockedMessageText = 'Continue with the queued update';
      const blockedStreamId = await queueMemberMessage({
        text: blockedMessageText,
        isAssistantMentioned: false,
      });

      await context.setAssistantModes({
        aiChatInboxAssistantMode: AiChatAssistantMode.NEVER,
      });
      await releaseConversation(threadId, blockedStreamId);

      await expectEventually(async () => {
        expect(
          await queueService.getQueuedMessages({ workspaceId, threadId }),
        ).toEqual([]);
        expect(await findTurnStatuses(threadId)).toEqual([
          'waiting_for_input',
          'cancelled',
        ]);
        expect((await context.readThread(threadId)).activeStreamId).toBeNull();
      });

      expect(runTurn).toHaveBeenCalledTimes(1);
      expect(await findWaitCallStatus(threadId)).toBe('pending');
      expect(await findSuspensions('AGENT_TRIGGER', agentId)).toEqual([
        expect.objectContaining({ id: wakeUpId }),
      ]);
      expect(await findUserMessageTexts(threadId)).toContain(
        blockedMessageText,
      );

      await context.setAssistantModes({
        aiChatInboxAssistantMode: AiChatAssistantMode.MENTION_ONLY,
      });

      const conversationService =
        getAppProviderByClassName<AgentRunConversationService>(
          'AgentRunConversationService',
        );
      const openTurn = conversationService.openTurn.bind(conversationService);

      jest
        .spyOn(conversationService, 'openTurn')
        .mockImplementationOnce(async (queuedMessageClaim) => {
          assertIsDefinedOrThrow(queuedMessageClaim.queuedMessageIds);

          for (const messageId of queuedMessageClaim.queuedMessageIds) {
            await queueService.deleteQueuedMessage({ workspaceId, messageId });
          }

          return openTurn(queuedMessageClaim);
        });

      const removedStreamId = await queueMemberMessage({
        text: 'Marcel, disregard this cancelled queued message',
        isAssistantMentioned: true,
      });

      await releaseConversation(threadId, removedStreamId);

      await expectEventually(async () => {
        expect((await context.readThread(threadId)).activeStreamId).toBeNull();
        expect(
          await queueService.getQueuedMessages({ workspaceId, threadId }),
        ).toEqual([]);
        expect(await findTurnStatuses(threadId)).toEqual([
          'waiting_for_input',
          'cancelled',
        ]);
      });
      expect(runTurn).toHaveBeenCalledTimes(1);
      expect(await findWaitCallStatus(threadId)).toBe('pending');
      expect(await findSuspensions('AGENT_TRIGGER', agentId)).toEqual([
        expect.objectContaining({ id: wakeUpId }),
      ]);

      const allowedStreamId = await queueMemberMessage({
        text: 'Marcel, continue with this update',
        isAssistantMentioned: true,
      });

      await releaseConversation(threadId, allowedStreamId);

      await expectEventually(async () => {
        expect(runTurn).toHaveBeenCalledTimes(2);
        expect(await findSuspensions('AGENT_TRIGGER', agentId)).toEqual([]);
        expect((await findTurnStatuses(threadId)).at(-1)).toBe('completed');
        expect((await context.readThread(threadId)).activeStreamId).toBeNull();
      });
    } finally {
      await getAppProviderByClassName<AgentRunSuspensionService>(
        'AgentRunSuspensionService',
      ).releaseForCaller({
        workspaceId,
        caller: { type: 'AGENT_TRIGGER', ref: { agentId, triggerId } },
      });
      await context.cleanup();
    }
  });

  it.each([
    {
      outcome: { type: 'MESSAGE_RECEIVED' as const },
      hasAllowedQueuedMessage: true,
    },
    {
      outcome: { type: 'TIME_ELAPSED' as const },
      hasAllowedQueuedMessage: false,
    },
    {
      outcome: { type: 'ANSWERED' as const, answer: { result: {} } },
      hasAllowedQueuedMessage: false,
    },
  ])(
    'rechecks queued input and defers later input for $outcome.type',
    async ({ outcome, hasAllowedQueuedMessage }) => {
      const context = await createChatParticipationTestContext();
      const models = configureChatParticipationModels();
      const runTurn = mockAgent(
        buildWaitingAgentExecutionResult({
          toolName: 'wait_for_event',
          wait: {
            type: 'EVENT',
            eventName: 'opportunity.deleted',
            recordId: randomUUID(),
          },
        }),
        replyingResult,
      );
      const queueService =
        getAppProviderByClassName<InboxQueueService>('InboxQueueService');
      const continuationPolicy =
        getAppProviderByClassName<InboxReplyContinuationPolicyService>(
          'InboxReplyContinuationPolicyService',
        );

      try {
        await runTrigger();

        const { id: wakeUpId, threadId } = await findSuspensionEventually(
          'AGENT_TRIGGER',
          agentId,
        );

        context.registerThread(threadId);
        await giveThreadToMember(threadId);

        const thread = await getStoredThread(threadId);

        await writeChatMemberMessage({
          actor: {
            workspaceId,
            userWorkspaceId: context.userWorkspaceId,
            workspaceMemberId: context.workspaceMemberId,
          },
          thread,
          message: { text: 'Marcel, continue with the approved update' },
          placement: InboxMemberMessagePlacement.QUEUED,
          assistantReplyContext: {
            isAssistantMentioned: true,
            isDirectAssistantChat: false,
          },
        });

        await context.setAssistantModes({
          aiChatInboxAssistantMode: hasAllowedQueuedMessage
            ? AiChatAssistantMode.MENTION_ONLY
            : AiChatAssistantMode.NEVER,
        });

        const lateMessageText = 'A later update without mentioning Marcel';
        const findAllowedQueuedMessageIds =
          continuationPolicy.findAllowedQueuedMessageIds.bind(
            continuationPolicy,
          );

        jest
          .spyOn(continuationPolicy, 'findAllowedQueuedMessageIds')
          .mockImplementationOnce(async (replyPolicyRequest) => {
            const allowedMessageIds =
              await findAllowedQueuedMessageIds(replyPolicyRequest);

            await writeChatMemberMessage({
              actor: {
                workspaceId,
                userWorkspaceId: context.userWorkspaceId,
                workspaceMemberId: context.workspaceMemberId,
              },
              thread,
              message: { text: lateMessageText },
              placement: InboxMemberMessagePlacement.QUEUED,
              assistantReplyContext: {
                isAssistantMentioned: false,
                isDirectAssistantChat: false,
              },
            });

            return allowedMessageIds;
          });

        await getAppProviderByClassName<AgentRunContinuationService>(
          'AgentRunContinuationService',
        ).continue({ workspaceId, threadId, wakeUpId, outcome });

        await expectEventually(async () => {
          expect(runTurn).toHaveBeenCalledTimes(2);
          expect(await findSuspensions('AGENT_TRIGGER', agentId)).toEqual([]);
          expect(
            await queueService.getQueuedMessages({ workspaceId, threadId }),
          ).toEqual([]);
          expect(
            (await context.readThread(threadId)).activeStreamId,
          ).toBeNull();
          expect(await findTurnStatuses(threadId)).toEqual([
            outcome.type === 'ANSWERED' ? 'cancelled' : 'completed',
            ...(!hasAllowedQueuedMessage ? ['cancelled'] : []),
            'completed',
            'cancelled',
          ]);
        });

        const continuedMessages = JSON.stringify(
          runTurn.mock.calls[1][0].priorMessages,
        );

        expect(continuedMessages).toContain(
          'Marcel, continue with the approved update',
        );
        expect(continuedMessages).not.toContain(lateMessageText);
        expect(await findUserMessageTexts(threadId)).toContain(lateMessageText);
      } finally {
        await getAppProviderByClassName<AgentRunSuspensionService>(
          'AgentRunSuspensionService',
        ).releaseForCaller({
          workspaceId,
          caller: { type: 'AGENT_TRIGGER', ref: { agentId, triggerId } },
        });
        await context.cleanup();
        models.restore();
      }
    },
  );

  it.each([
    { title: 'an unfinished turn', hasRecordedWait: false },
    { title: 'a recorded wait', hasRecordedWait: true },
  ])(
    'recovers $title after continuation input was promoted',
    async ({ hasRecordedWait }) => {
      const context = await createChatParticipationTestContext();
      const runTurn = mockAgent(
        buildWaitingAgentExecutionResult({
          toolName: 'wait_for_event',
          wait: {
            type: 'EVENT',
            eventName: 'opportunity.deleted',
            recordId: randomUUID(),
          },
        }),
      );
      const queueService =
        getAppProviderByClassName<InboxQueueService>('InboxQueueService');
      const suspensionService =
        getAppProviderByClassName<AgentRunSuspensionService>(
          'AgentRunSuspensionService',
        );
      const caller = { type: 'AGENT_TRIGGER', ref: { agentId, triggerId } };
      const pendingWakeUpService =
        getAppProviderByClassName<PendingWakeUpService>('PendingWakeUpService');
      const nextWaitCondition = {
        type: 'EVENT' as const,
        eventName: 'opportunity.created',
        recordId: randomUUID(),
      };

      try {
        await runTrigger();

        const { id: wakeUpId, threadId } = await findSuspensionEventually(
          'AGENT_TRIGGER',
          agentId,
        );

        context.registerThread(threadId);
        await giveThreadToMember(threadId);

        const thread = await getStoredThread(threadId);

        const streamId = await holdConversation(threadId);
        const message = await writeChatMemberMessage({
          actor: {
            workspaceId,
            userWorkspaceId: context.userWorkspaceId,
            workspaceMemberId: context.workspaceMemberId,
          },
          thread,
          message: { text: 'Marcel, continue after this update' },
          placement: InboxMemberMessagePlacement.QUEUED,
          assistantReplyContext: {
            isAssistantMentioned: true,
            isDirectAssistantChat: false,
          },
        });
        const executionContext =
          await getAppProviderByClassName<AgentTriggerRunnerService>(
            'AgentTriggerRunnerService',
          ).buildExecutionContext({ workspaceId, caller });
        const turnId = buildAgentRunContinuationTurnId(wakeUpId);

        await getAppProviderByClassName<AgentRunConversationService>(
          'AgentRunConversationService',
        ).openTurn({
          workspaceId,
          threadId,
          turnId,
          agentId,
          createdBy: executionContext.turnCreatedBy,
          queuedMessageIds: [message.id],
          senderWorkspaceMemberId: null,
          senderApplicationId: null,
          messages: [],
        });
        await suspensionService.recordWaitOutcome({
          workspaceId,
          threadId,
          outcome: { type: 'MESSAGE_RECEIVED' },
        });

        if (hasRecordedWait) {
          const wakeUp = await pendingWakeUpService.find({
            workspaceId,
            wakeUpId,
          });

          assertIsDefinedOrThrow(wakeUp);

          const suspension = readAgentRunSuspensionOrThrow(wakeUp.payload);

          assertIsDefinedOrThrow(suspension.summary);

          const continuationCompletion: AgentRunContinuationCompletion = {
            turnId,
            execution: { result: {}, stopReason: null, isPaused: true },
            summary: suspension.summary,
            waitCondition: nextWaitCondition,
            isAborted: false,
            isAwaitingAnswer: false,
            questionMessageId: null,
          };

          await pendingWakeUpService.updatePayload({
            workspaceId,
            wakeUpId,
            payload: { ...suspension, continuationCompletion },
          });
          await getAppProviderByClassName<AgentTurnRecorderService>(
            'AgentTurnRecorderService',
          ).finish({
            workspaceId,
            turnId,
            status: AgentTurnStatus.WAITING_FOR_INPUT,
          });
        }

        await getAppProviderByClassName<InboxStreamHeartbeatService>(
          'InboxStreamHeartbeatService',
        ).clear(streamId);

        await getAppProviderByClassName<AgentRunContinuationService>(
          'AgentRunContinuationService',
        ).continue({
          workspaceId,
          threadId,
          wakeUpId,
          outcome: { type: 'MESSAGE_RECEIVED' },
        });

        expect(runTurn).toHaveBeenCalledTimes(1);
        expect(
          await queueService.getQueuedMessages({ workspaceId, threadId }),
        ).toEqual([]);
        expect((await context.readThread(threadId)).activeStreamId).toBeNull();

        if (hasRecordedWait) {
          const [nextSuspension] = await findSuspensions(
            'AGENT_TRIGGER',
            agentId,
          );

          expect(nextSuspension.id).not.toBe(wakeUpId);
          expect(nextSuspension.condition).toEqual(nextWaitCondition);
          expect(await findTurnStatuses(threadId)).toEqual([
            'completed',
            'waiting_for_input',
          ]);

          const nextWakeUp = await pendingWakeUpService.find({
            workspaceId,
            wakeUpId: nextSuspension.id,
          });

          assertIsDefinedOrThrow(nextWakeUp);

          expect(
            readAgentRunSuspensionOrThrow(nextWakeUp.payload)
              .continuationCompletion,
          ).toBeUndefined();

          await getAppProviderByClassName<AgentRunContinuationService>(
            'AgentRunContinuationService',
          ).continue({
            workspaceId,
            threadId,
            wakeUpId,
            outcome: { type: 'MESSAGE_RECEIVED' },
          });

          expect(await findSuspensions('AGENT_TRIGGER', agentId)).toEqual([
            expect.objectContaining({ id: nextSuspension.id }),
          ]);

          return;
        }

        expect(await findSuspensions('AGENT_TRIGGER', agentId)).toEqual([]);
        expect(await findTurnStatuses(threadId)).toEqual([
          'completed',
          'failed',
        ]);

        const [retriedTurn] = await global.testDataSource.query(
          `SELECT error FROM "${schema}"."agentTurn" WHERE id = $1`,
          [turnId],
        );

        expect(retriedTurn.error).toEqual(AGENT_TURN_INTERRUPTED_ERROR);
      } finally {
        await suspensionService.releaseForCaller({ workspaceId, caller });
        await context.cleanup();
      }
    },
  );

  it('replays a completed continuation after checkpoint and delivery failures without overwriting success', async () => {
    const context = await createChatParticipationTestContext();
    const runTurn = mockAgent(
      buildWaitingAgentExecutionResult({
        toolName: 'wait_for_event',
        wait: {
          type: 'EVENT',
          eventName: 'opportunity.deleted',
          recordId: randomUUID(),
        },
      }),
      replyingResult,
    );
    const runOnThread = await buildRunOnThread();
    const pendingWakeUpService =
      getAppProviderByClassName<PendingWakeUpService>('PendingWakeUpService');
    const continuationService =
      getAppProviderByClassName<AgentRunContinuationService>(
        'AgentRunContinuationService',
      );
    const settlementService =
      getAppProviderByClassName<AgentRunSettlementService>(
        'AgentRunSettlementService',
      );
    const suspensionService =
      getAppProviderByClassName<AgentRunSuspensionService>(
        'AgentRunSuspensionService',
      );
    let caller: AgentRunSuspension['caller'] | undefined;

    try {
      const waitingRun = await runOnThread('Wait for an update');
      const { id: wakeUpId, threadId } = await findSuspensionEventually(
        'AGENT_API_RUN',
        agentId,
      );

      context.registerThread(threadId);
      await giveThreadToMember(threadId);

      const wakeUp = await pendingWakeUpService.find({ workspaceId, wakeUpId });

      assertIsDefinedOrThrow(wakeUp);
      caller = readAgentRunSuspensionOrThrow(wakeUp.payload).caller;

      const thread = await getStoredThread(threadId);

      await writeChatMemberMessage({
        actor: {
          workspaceId,
          userWorkspaceId: context.userWorkspaceId,
          workspaceMemberId: context.workspaceMemberId,
        },
        thread,
        message: { text: 'Marcel, continue with this update' },
        placement: InboxMemberMessagePlacement.QUEUED,
        assistantReplyContext: {
          isAssistantMentioned: true,
          isDirectAssistantChat: false,
        },
      });

      const updatePayload =
        pendingWakeUpService.updatePayload.bind(pendingWakeUpService);
      const checkpointError = new Error(
        'Completed checkpoint write unavailable',
      );
      let hasRejectedFinishedCheckpoint = false;

      jest
        .spyOn(pendingWakeUpService, 'updatePayload')
        .mockImplementation(async (checkpointWrite) => {
          const completion = readAgentRunSuspensionOrThrow(
            checkpointWrite.payload,
          ).continuationCompletion;

          if (
            !hasRejectedFinishedCheckpoint &&
            isDefined(completion?.settledOutcome)
          ) {
            hasRejectedFinishedCheckpoint = true;

            throw checkpointError;
          }

          return updatePayload(checkpointWrite);
        });

      const continuation = {
        workspaceId,
        threadId,
        wakeUpId,
        outcome: { type: 'MESSAGE_RECEIVED' as const },
      };

      await expect(continuationService.continue(continuation)).rejects.toBe(
        checkpointError,
      );
      expect(await findTurnStatuses(threadId)).toEqual([
        'completed',
        'completed',
      ]);

      const persistedWakeUp = await pendingWakeUpService.find({
        workspaceId,
        wakeUpId,
      });

      assertIsDefinedOrThrow(persistedWakeUp);

      expect(
        readAgentRunSuspensionOrThrow(persistedWakeUp.payload)
          .continuationCompletion,
      ).toMatchObject({
        turnId: buildAgentRunContinuationTurnId(wakeUpId),
        execution: { result: replyingResult.result },
      });
      expect(
        await settlementService.waitFor({
          runId: waitingRun.runId,
          timeoutMs: 1000,
        }),
      ).toMatchObject({
        status: 'SUSPENDED',
      });

      const claimError = new Error(
        'Worker stopped before claiming the completed wake-up',
      );

      jest
        .spyOn(pendingWakeUpService, 'claim')
        .mockRejectedValueOnce(claimError);

      await expect(continuationService.continue(continuation)).rejects.toBe(
        claimError,
      );
      expect(
        await settlementService.waitFor({
          runId: waitingRun.runId,
          timeoutMs: 1000,
        }),
      ).toMatchObject({
        status: 'COMPLETED',
        result: replyingResult.result,
        error: null,
      });

      await continuationService.continue({
        ...continuation,
        outcome: { type: 'TIME_ELAPSED' },
      });

      expect(
        await settlementService.waitFor({
          runId: waitingRun.runId,
          timeoutMs: 1000,
        }),
      ).toMatchObject({
        status: 'COMPLETED',
        result: replyingResult.result,
        error: null,
      });
      expect(runTurn).toHaveBeenCalledTimes(2);
      expect(await findSuspensions('AGENT_API_RUN', agentId)).toEqual([]);
      expect(await findTurnStatuses(threadId)).toEqual([
        'completed',
        'completed',
      ]);
      expect((await context.readThread(threadId)).activeStreamId).toBeNull();
    } finally {
      if (isDefined(caller)) {
        await suspensionService.releaseForCaller({ workspaceId, caller });
      }
      await context.cleanup();
    }
  });

  it('starts a runAgent call without waiting when asked not to, its reply landing in its thread', async () => {
    const runTurn = mockAgent(replyingResult);

    const response = await makeMetadataApiRequest({
      query: gql`
        mutation RunAgent($input: RunAgentInput!) {
          runAgent(input: $input) {
            threadId
            status
            result
            error
            success
          }
        }
      `,
      variables: {
        input: {
          agentUniversalIdentifier,
          input: [{ role: 'user', content: 'Follow up tomorrow' }],
          waitForCompletion: false,
        },
      },
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.runAgent).toEqual({
      threadId: expect.any(String),
      status: 'RUNNING',
      result: null,
      error: null,
      success: true,
    });

    await expectEventually(async () => {
      expect(
        await findTurnStatuses(response.body.data.runAgent.threadId),
      ).toEqual(['completed']);
    });

    expect(runTurn).toHaveBeenCalledTimes(1);
  });

  it('answers a runAgent call whose agent waits as waiting, with its thread', async () => {
    const runTurn = mockAgent(
      buildWaitingAgentExecutionResult(),
      replyingResult,
    );

    const response = await makeMetadataApiRequest({
      query: gql`
        mutation RunAgent($input: RunAgentInput!) {
          runAgent(input: $input) {
            threadId
            status
            result
            error
            success
          }
        }
      `,
      variables: {
        input: {
          agentUniversalIdentifier,
          input: [{ role: 'user', content: 'Follow up tomorrow' }],
        },
      },
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.runAgent).toEqual({
      threadId: expect.any(String),
      status: 'SUSPENDED',
      result: null,
      error: null,
      success: true,
    });

    await expectEventually(async () => {
      expect(
        await findTurnStatuses(response.body.data.runAgent.threadId),
      ).toEqual(['completed', 'completed']);
      expect(await findSuspensions('AGENT_API_RUN', agentId)).toEqual([]);
    });

    expect(runTurn).toHaveBeenCalledTimes(2);
  });

  it.each([
    {
      title: 'the member whose session made it',
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      authContext: {
        type: 'user',
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      },
    },
    {
      title: 'the API key that made it',
      token: API_KEY_ACCESS_TOKEN,
      authContext: {
        type: 'apiKey',
        apiKey: expect.objectContaining({ id: API_KEY_DATA_SEED_IDS.ID_1 }),
      },
    },
  ])(
    'goes on with a waiting runAgent call as $title',
    async ({ token, authContext }) => {
      const runTurn = mockAgent(
        buildWaitingAgentExecutionResult(),
        replyingResult,
      );

      const response = await makeMetadataApiRequest(
        {
          query: gql`
            mutation RunAgent($input: RunAgentInput!) {
              runAgent(input: $input) {
                threadId
                status
              }
            }
          `,
          variables: {
            input: {
              agentUniversalIdentifier,
              input: [{ role: 'user', content: 'Follow up tomorrow' }],
            },
          },
        },
        token,
      );

      const { threadId, status } = response.body.data.runAgent;

      expect(status).toBe('SUSPENDED');

      // the wake-up goes once the run went on, just after its turn closes
      await expectEventually(async () => {
        expect(await findTurnStatuses(threadId)).toEqual([
          'completed',
          'completed',
        ]);
        expect(await findSuspensions('AGENT_API_RUN', agentId)).toEqual([]);
      });
      expect(
        runTurn.mock.calls.map(
          ([execution]) => execution.executionContext.authContext,
        ),
      ).toEqual([
        expect.objectContaining(authContext),
        expect.objectContaining(authContext),
      ]);

      const agentRunAuthContext = expect.objectContaining({
        agentId,
        application: expect.objectContaining({ id: agentApplicationId }),
      });

      expect(
        runTurn.mock.calls.map(
          ([execution]) => execution.executionContext.authContext,
        ),
      ).toEqual([agentRunAuthContext, agentRunAuthContext]);
    },
  );

  it('refuses a message to a thread whose run waits, and takes it once the run finished', async () => {
    const runTurn = mockAgent(
      buildWaitingAgentExecutionResult(),
      replyingResult,
      replyingResult,
    );
    const runOnSameThread = await buildRunOnThread();

    const waiting = await runOnSameThread('Follow up tomorrow');

    expect(waiting).toMatchObject({ success: true, status: 'SUSPENDED' });

    await expect(runOnSameThread('Any news?')).rejects.toMatchObject({
      code: AiExceptionCode.THREAD_AWAITING_ANSWER,
    });

    await expectEventually(async () => {
      expect(await findSuspensions('AGENT_API_RUN', agentId)).toEqual([]);
    });

    await expect(runOnSameThread('Any news?')).resolves.toMatchObject({
      success: true,
      status: 'COMPLETED',
      result: { response: 'Followed up' },
      threadId: waiting.threadId,
    });
    expect(runTurn).toHaveBeenCalledTimes(3);
  });

  it('waits in line for a busy conversation and starts the run once it is released', async () => {
    const runTurn = mockAgent(replyingResult, replyingResult);
    const runOnSameThread = await buildRunOnThread({
      waitForCompletion: false,
    });

    const { threadId } = await runOnSameThread('Follow up tomorrow');

    await expectEventually(async () => {
      expect(await findTurnStatuses(threadId)).toEqual(['completed']);
    });

    const streamId = await holdConversation(threadId);

    await runOnSameThread('Any news?');

    await expectEventually(async () => {
      expect(await findWaiters(threadId)).toHaveLength(1);
    });
    expect(await findTurnStatuses(threadId)).toEqual(['completed']);

    await releaseConversation(threadId, streamId);

    await expectEventually(async () => {
      expect(await findTurnStatuses(threadId)).toEqual([
        'completed',
        'completed',
      ]);
      expect(await findWaiters(threadId)).toEqual([]);
    });
    expect(runTurn).toHaveBeenCalledTimes(2);
  });

  it('starts the runs waiting on a conversation one at a time, in the order they started waiting', async () => {
    mockAgent(replyingResult, replyingResult, replyingResult);
    const runOnSameThread = await buildRunOnThread({
      waitForCompletion: false,
    });

    const { threadId } = await runOnSameThread('Follow up tomorrow');

    await expectEventually(async () => {
      expect(await findTurnStatuses(threadId)).toEqual(['completed']);
    });

    const streamId = await holdConversation(threadId);

    for (const [index, content] of [
      'First in line',
      'Second in line',
    ].entries()) {
      await runOnSameThread(content);

      await expectEventually(async () => {
        expect(await findWaiters(threadId)).toHaveLength(index + 1);
      });
    }

    await releaseConversation(threadId, streamId);

    await expectEventually(async () => {
      expect(await findTurnStatuses(threadId)).toEqual([
        'completed',
        'completed',
        'completed',
      ]);
      expect(await findWaiters(threadId)).toEqual([]);
    });
    expect(await findUserMessageTexts(threadId)).toEqual([
      'Follow up tomorrow',
      'First in line',
      'Second in line',
    ]);
  });

  it('checks a busy conversation again and reaps a holder whose worker died', async () => {
    const runTurn = mockAgent(replyingResult, replyingResult);
    const runOnSameThread = await buildRunOnThread({
      waitForCompletion: false,
    });
    const resolver = getAppProviderByClassName<PendingWakeUpResolverService>(
      'PendingWakeUpResolverService',
    );

    const { threadId } = await runOnSameThread('Follow up tomorrow');

    await expectEventually(async () => {
      expect(await findTurnStatuses(threadId)).toEqual(['completed']);
    });

    const streamId = await holdConversation(threadId);

    await runOnSameThread('Any news?');

    await expectEventually(async () => {
      expect(await findWaiters(threadId)).toHaveLength(1);
    });

    const [{ id: firstWakeUpId }] = await findWaiters(threadId);

    await resolver.resolve({ workspaceId, wakeUpId: firstWakeUpId });

    const [{ id: secondWakeUpId }] = await findWaiters(threadId);

    expect(secondWakeUpId).not.toBe(firstWakeUpId);
    expect(await findTurnStatuses(threadId)).toEqual(['completed']);

    await getAppProviderByClassName<InboxStreamHeartbeatService>(
      'InboxStreamHeartbeatService',
    ).clear(streamId);
    await resolver.resolve({ workspaceId, wakeUpId: secondWakeUpId });

    await expectEventually(async () => {
      expect(await findTurnStatuses(threadId)).toEqual([
        'completed',
        'completed',
      ]);
      expect(await findWaiters(threadId)).toEqual([]);
    });
    expect(runTurn).toHaveBeenCalledTimes(2);
  });

  it('settles a run whose worker died when its job comes back, without running the agent again', async () => {
    const runTurn = mockAgent(replyingResult);
    const aiQueue = global.app.get<MessageQueueService>(
      getQueueToken(MessageQueue.aiQueue),
    );
    const enqueueRun = jest.spyOn(aiQueue, 'add');
    const runOnThread = await buildRunOnThread({ waitForCompletion: false });

    const { threadId, runId } = await runOnThread('Follow up tomorrow');

    try {
      await expectEventually(async () => {
        expect(await findTurnStatuses(threadId)).toEqual(['completed']);
      });

      const [[, runJobData, runJobOptions]] = enqueueRun.mock.calls.filter(
        ([jobName]) => jobName === RUN_AGENT_JOB_NAME,
      );

      await global.testDataSource.query(
        `UPDATE "${schema}"."agentTurn" SET status = 'running', "endedAt" = NULL WHERE id = $1`,
        [runId],
      );
      await getAppProviderByClassName<InboxStreamHeartbeatService>(
        'InboxStreamHeartbeatService',
      ).clear(await holdConversation(threadId));

      await aiQueue.add(RUN_AGENT_JOB_NAME, runJobData, runJobOptions);

      await expectEventually(async () => {
        expect(
          await getAppProviderByClassName<AgentRunSettlementService>(
            'AgentRunSettlementService',
          ).waitFor({ runId, timeoutMs: 1000 }),
        ).toMatchObject({
          status: 'FAILED',
          error: AGENT_TURN_INTERRUPTED_ERROR.message,
        });
      });
      expect(await findTurnStatuses(threadId)).toEqual(['failed']);
      expect(await findUserMessageTexts(threadId)).toEqual([
        'Follow up tomorrow',
      ]);
      expect(runTurn).toHaveBeenCalledTimes(1);
    } finally {
      await giveThreadToMember(threadId);
      await destroyInboxThread({ threadId });
    }
  });

  it('sends the messages a member queued before a run that started waiting after them', async () => {
    const runTurn = mockAgent(replyingResult);
    const threadKey = `lead:${randomUUID()}`;
    const threadId = buildAgentRunThreadId({
      applicationId: agentApplicationId,
      agentId,
      threadKey,
    });
    const runOnSameThread = await buildRunOnThread({
      threadKey,
      waitForCompletion: false,
    });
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
    const chatQueue = global.app.get<MessageQueueService>(
      getQueueToken(MessageQueue.aiStreamQueue),
    );
    const enqueueChatJob = chatQueue.add.bind(chatQueue);
    // chat replies are only enqueued, and each one lets go of the conversation below
    const enqueueChatReply = jest
      .spyOn(chatQueue, 'add')
      .mockImplementation(((jobName, data, options) =>
        jobName === FLUSH_QUEUED_INBOX_MESSAGES_JOB_NAME
          ? enqueueChatJob(jobName, data, options)
          : Promise.resolve()) as typeof chatQueue.add);
    const findChatReply = (messageId: string) =>
      enqueueChatReply.mock.calls
        .map(([, data]) => data as Partial<StreamInboxJobData>)
        .find((data) => data.messageId === messageId);

    await getAppProviderByClassName<InboxThreadService>(
      'InboxThreadService',
    ).createThread({
      workspaceId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      id: threadId,
      title: 'Waiting line',
    });

    try {
      const holderStreamId = await holdConversation(threadId);
      const queuedMessageIds = [randomUUID(), randomUUID()];

      for (const [index, messageId] of queuedMessageIds.entries()) {
        const response = await makeMetadataApiRequest({
          query: gql`
            mutation Send($threadId: UUID!, $text: String!, $messageId: UUID!) {
              sendChatMessage(
                threadId: $threadId
                text: $text
                messageId: $messageId
              ) {
                queued
              }
            }
          `,
          variables: { threadId, text: `Queued ${index + 1}`, messageId },
        });

        expect(response.body.errors).toBeUndefined();
        expect(response.body.data.sendChatMessage.queued).toBe(true);
      }

      await runOnSameThread('From the app');

      await expectEventually(async () => {
        expect(await findWaiters(threadId)).toHaveLength(1);
      });

      let streamId = holderStreamId;

      for (const messageId of queuedMessageIds) {
        await releaseConversation(threadId, streamId);

        await expectEventually(async () => {
          expect(findChatReply(messageId)).toBeDefined();
        });

        streamId = findChatReply(messageId)?.streamId ?? '';
      }

      expect(runTurn).not.toHaveBeenCalled();
      expect(await findWaiters(threadId)).toHaveLength(1);

      await releaseConversation(threadId, streamId);

      await expectEventually(async () => {
        expect(runTurn).toHaveBeenCalledTimes(1);
        expect(await findWaiters(threadId)).toEqual([]);
        expect((await findTurnStatuses(threadId)).at(-1)).toBe('completed');
      });
      expect(await findUserMessageTexts(threadId)).toEqual([
        'Queued 1',
        'Queued 2',
        'From the app',
      ]);
    } finally {
      await destroyInboxThread({ threadId });
    }
  });
});
