import { randomUUID } from 'node:crypto';

import { type LanguageModelV4CallOptions } from '@ai-sdk/provider';
import gql from 'graphql-tag';
import {
  answerWith,
  mockScriptedAiModel,
  SCRIPTED_MODEL_USAGE,
} from 'test/integration/ai/utils/mock-scripted-ai-model.util';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';
import { answerToolCall } from 'test/integration/graphql/suites/workflow/utils/answer-tool-call.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { removePendingWakeUpJobs } from 'test/integration/utils/remove-pending-wake-up-jobs.util';
import { type ScriptedModelResponse } from 'test/utils/scripted-model-response.type';
import { FeatureFlagKey } from 'twenty-shared/types';

import { type FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type PendingWakeUpResolverService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up-resolver.service';
import { type PendingWakeUpService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up.service';
import { type BrowsingContextType } from 'src/engine/metadata-modules/ai/ai-agent/types/browsing-context.type';
import { type AgentRunnerService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-runner.service';
import { type AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const workspaceId = SEED_APPLE_WORKSPACE_ID;
const schema = getWorkspaceSchemaName(workspaceId);

const WAIT_FOR_DELETION: ScriptedModelResponse = {
  content: [
    {
      type: 'tool-call',
      toolCallId: 'wait-1',
      toolName: 'wait_for_event',
      input: JSON.stringify({
        objectName: 'opportunity',
        action: 'deleted',
        recordId: randomUUID(),
        timeoutInMinutes: 60,
      }),
    },
  ],
  finishReason: { unified: 'tool-calls', raw: undefined },
  usage: SCRIPTED_MODEL_USAGE,
};

const ASK_WHICH_PLAN: ScriptedModelResponse = {
  content: [
    {
      type: 'tool-call',
      toolCallId: 'question-1',
      toolName: 'ask_question',
      input: JSON.stringify({
        header: 'Plan',
        question: 'Which plan should I quote?',
        options: [{ label: 'Pro' }, { label: 'Team' }],
      }),
    },
  ],
  finishReason: { unified: 'tool-calls', raw: undefined },
  usage: SCRIPTED_MODEL_USAGE,
};

const runResearcher = (agentId: string): ScriptedModelResponse => ({
  content: [
    {
      type: 'tool-call',
      toolCallId: 'run-1',
      toolName: 'run_agent',
      input: JSON.stringify({ agentId, input: 'Find three leads' }),
    },
  ],
  finishReason: { unified: 'tool-calls', raw: undefined },
  usage: SCRIPTED_MODEL_USAGE,
});

const sendChatMessage = async ({
  threadId,
  text,
  browsingContext,
}: {
  threadId: string;
  text: string;
  browsingContext?: BrowsingContextType;
}) => {
  const response = await makeMetadataApiRequest({
    query: gql`
      mutation SendChatMessage(
        $threadId: UUID!
        $text: String!
        $messageId: UUID!
        $browsingContext: JSON
      ) {
        sendChatMessage(
          threadId: $threadId
          text: $text
          messageId: $messageId
          browsingContext: $browsingContext
        ) {
          queued
        }
      }
    `,
    variables: { threadId, text, messageId: randomUUID(), browsingContext },
  });

  expect(response.body.errors).toBeUndefined();
};

const findSuspensions = (threadId: string) =>
  global.testDataSource.query(
    `SELECT id, condition->>'type' AS "conditionType", payload->'caller' AS caller,
       payload->'runSpec'->'assistant' AS assistant
     FROM core."pendingWakeUp" WHERE "ownerType" = 'AGENT_RUN' AND "ownerId" = $1`,
    [threadId],
  );

const findTurns = (threadId: string) =>
  global.testDataSource.query(
    `SELECT status, "createdByWorkspaceMemberId" AS "workspaceMemberId",
       "createdByContext"->>'isBuiltInAssistant' AS "isBuiltInAssistant"
     FROM "${schema}"."agentTurn" WHERE "threadId" = $1 ORDER BY "createdAt"`,
    [threadId],
  );

const findAssistantTexts = async (threadId: string) =>
  (
    await global.testDataSource.query(
      `SELECT part."textContent" AS text FROM "${schema}"."inboxMessagePart" part
       JOIN "${schema}"."inboxMessage" message ON message.id = part."messageId"
       WHERE message."threadId" = $1 AND message.role = 'assistant' AND part.type = 'text'
       ORDER BY message."createdAt"`,
      [threadId],
    )
  ).map(({ text }: { text: string }) => text);

const findWaitCallStatus = async (threadId: string) => {
  const [part] = await global.testDataSource.query(
    `SELECT part."toolOutput"->'result'->>'status' AS status FROM "${schema}"."inboxMessagePart" part
     JOIN "${schema}"."inboxMessage" message ON message.id = part."messageId"
     WHERE message."threadId" = $1 AND part."toolName" IN ('wait_for_event', 'run_agent')`,
    [threadId],
  );

  return part?.status;
};

const readToolResults = ({
  prompt,
}: Pick<LanguageModelV4CallOptions, 'prompt'>) =>
  prompt.flatMap((message) =>
    message.role === 'tool'
      ? message.content.filter((part) => part.type === 'tool-result')
      : [],
  );

describe('the assistant waiting in a chat (integration)', () => {
  let featureFlagService: FeatureFlagService;
  let wasInboxEnabled: boolean;
  const threadIds: string[] = [];
  const wakeUpIds: string[] = [];
  let offeredToolNamesByCall: string[][] = [];

  const startWaitingChat = async (
    respond: Parameters<typeof mockScriptedAiModel>[0],
  ) => {
    const threadId = randomUUID();

    threadIds.push(threadId);
    offeredToolNamesByCall = mockScriptedAiModel(respond);
    jest
      .spyOn(
        getAppProviderByClassName<AiModelRegistryService>(
          'AiModelRegistryService',
        ),
        'getAvailableModels',
      )
      .mockReturnValue([{ modelId: TEST_AI_MODEL_ID }] as never);

    await sendChatMessage({ threadId, text: 'Check on this in an hour' });
    await expectEventually(async () => {
      expect(await findSuspensions(threadId)).toHaveLength(1);
    });

    const [suspension] = await findSuspensions(threadId);

    wakeUpIds.push(suspension.id);

    return { threadId, suspension };
  };

  beforeAll(async () => {
    featureFlagService =
      getAppProviderByClassName<FeatureFlagService>('FeatureFlagService');
    wasInboxEnabled = await featureFlagService.isFeatureEnabled(
      FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
      workspaceId,
    );
    await featureFlagService.upsertWorkspaceFeatureFlag({
      workspaceId,
      featureFlag: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
      value: true,
    });
  });

  afterAll(async () => {
    await featureFlagService.upsertWorkspaceFeatureFlag({
      workspaceId,
      featureFlag: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
      value: wasInboxEnabled,
    });
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    // the hour the assistant asked for outlasts the test
    await removePendingWakeUpJobs({ wakeUpIds: wakeUpIds.splice(0) });

    for (const threadId of threadIds.splice(0)) {
      await destroyInboxThread({ threadId });
    }
  });

  it('shows the turn a message starts what its member has open', async () => {
    const calls: LanguageModelV4CallOptions[] = [];
    const threadId = randomUUID();

    threadIds.push(threadId);
    mockScriptedAiModel(({ options }) => {
      calls.push(options);

      return answerWith('Noted');
    });
    jest
      .spyOn(
        getAppProviderByClassName<AiModelRegistryService>(
          'AiModelRegistryService',
        ),
        'getAvailableModels',
      )
      .mockReturnValue([{ modelId: TEST_AI_MODEL_ID }] as never);

    await sendChatMessage({
      threadId,
      text: 'What can I change here?',
      browsingContext: { type: 'settingsPage', path: '/settings/roles' },
    });

    await expectEventually(async () => {
      expect(await findAssistantTexts(threadId)).toEqual(['Noted']);
    });
    expect(JSON.stringify(calls[0].prompt)).toContain('<browsing_context');
  });

  it('leaves no pause behind for a conversation deleted while its turn ran', async () => {
    const threadId = randomUUID();
    let releaseModel: () => void = () => {};
    let modelCallCount = 0;

    threadIds.push(threadId);
    mockScriptedAiModel(async () => {
      modelCallCount += 1;
      await new Promise<void>((resolve) => {
        releaseModel = resolve;
      });

      return WAIT_FOR_DELETION;
    });
    jest
      .spyOn(
        getAppProviderByClassName<AiModelRegistryService>(
          'AiModelRegistryService',
        ),
        'getAvailableModels',
      )
      .mockReturnValue([{ modelId: TEST_AI_MODEL_ID }] as never);

    const runTurn = jest.spyOn(
      getAppProviderByClassName<AgentRunnerService>('AgentRunnerService'),
      'runTurn',
    );

    await sendChatMessage({ threadId, text: 'Check back in an hour' });
    await expectEventually(async () => {
      expect(modelCallCount).toBe(1);
    });
    await global.testDataSource.query(
      `UPDATE "${schema}"."inboxThread" SET "deletedAt" = now() WHERE id = $1`,
      [threadId],
    );
    releaseModel();

    const { outcome } = await runTurn.mock.results[0].value;
    const suspensions = await findSuspensions(threadId);

    wakeUpIds.push(...suspensions.map(({ id }: { id: string }) => id));
    expect(suspensions).toEqual([]);
    expect(outcome).toEqual({ status: 'FAILED', error: 'The run was stopped' });
  });

  it('continues the conversation as its member once the wait is over', async () => {
    const calls: LanguageModelV4CallOptions[] = [];
    const { threadId, suspension } = await startWaitingChat(
      ({ callIndex, options }) => {
        calls.push(options);

        return callIndex === 0
          ? WAIT_FOR_DELETION
          : answerWith('The hour is over');
      },
    );

    expect(suspension).toMatchObject({
      conditionType: 'EVENT',
      caller: { type: 'INBOX_MEMBER_CONVERSATION', ref: { threadId } },
      assistant: { modelId: null },
    });
    expect(await findTurns(threadId)).toMatchObject([
      { status: 'waiting_for_input' },
    ]);
    expect(await findAssistantTexts(threadId)).toEqual([]);

    await getAppProviderByClassName<PendingWakeUpResolverService>(
      'PendingWakeUpResolverService',
    ).resolve({ workspaceId, wakeUpId: suspension.id });

    await expectEventually(async () => {
      expect(await findAssistantTexts(threadId)).toEqual(['The hour is over']);
    });
    await expectEventually(async () => {
      expect(await findSuspensions(threadId)).toEqual([]);
      expect((await findTurns(threadId)).at(-1)?.status).toBe('completed');
    });

    const [waitingTurn, continuedTurn] = await findTurns(threadId);

    expect(waitingTurn.status).toBe('completed');
    expect(continuedTurn).toEqual({
      status: 'completed',
      workspaceMemberId: waitingTurn.workspaceMemberId,
      isBuiltInAssistant: 'true',
    });
    expect(calls).toHaveLength(2);
    expect(readToolResults(calls[1])).toMatchObject([
      {
        toolCallId: 'wait-1',
        output: { value: { result: { status: 'expired' } } },
      },
    ]);
  });

  it('goes on with the paused turn when a member writes', async () => {
    const calls: LanguageModelV4CallOptions[] = [];
    const { threadId } = await startWaitingChat(({ callIndex, options }) => {
      calls.push(options);

      return callIndex === 0
        ? WAIT_FOR_DELETION
        : answerWith('Here is the update');
    });

    await sendChatMessage({ threadId, text: 'Any update?' });

    await expectEventually(async () => {
      expect(await findAssistantTexts(threadId)).toEqual([
        'Here is the update',
      ]);
    });
    await expectEventually(async () => {
      expect(await findSuspensions(threadId)).toEqual([]);
      expect(await findTurns(threadId)).toMatchObject([
        { status: 'completed' },
        { status: 'completed', isBuiltInAssistant: 'true' },
      ]);
    });

    expect(calls).toHaveLength(2);
    expect(readToolResults(calls[1])).toMatchObject([
      {
        toolCallId: 'wait-1',
        output: { value: { result: { status: 'cancelled' } } },
      },
    ]);
    expect(await findWaitCallStatus(threadId)).toBe('cancelled');
  });

  describe('handing work to an agent', () => {
    let researcherAgentId: string;

    beforeAll(async () => {
      const { data } = await createOneAgent({
        expectToFail: false,
        input: {
          label: 'Lead researcher',
          description: 'Finds leads',
          prompt: 'Research leads',
          modelId: TEST_AI_MODEL_ID,
        },
      });

      researcherAgentId = data.createOneAgent.id;
    });

    afterAll(async () => {
      await deleteOneAgent({
        expectToFail: false,
        input: { id: researcherAgentId },
      });
    });

    it('pauses the chat on the agent and continues with its result', async () => {
      const assistantCalls: LanguageModelV4CallOptions[] = [];
      const { threadId, suspension } = await startWaitingChat(({ options }) => {
        const isAssistant = (options.tools ?? []).some(
          ({ name }) => name === 'run_agent',
        );

        if (!isAssistant) {
          return answerWith('Three leads found');
        }

        assistantCalls.push(options);

        return assistantCalls.length === 1
          ? runResearcher(researcherAgentId)
          : answerWith('The researcher found three leads');
      });

      expect(suspension.conditionType).toBe('RUN');
      expect(
        offeredToolNamesByCall[0].filter((name) => name === 'run_agent'),
      ).toHaveLength(1);

      await expectEventually(async () => {
        expect(await findAssistantTexts(threadId)).toEqual([
          'The researcher found three leads',
        ]);
      });

      expect(JSON.stringify(readToolResults(assistantCalls[1]))).toContain(
        'Three leads found',
      );
      expect(await findWaitCallStatus(threadId)).toBe('completed');
    });
  });

  it('goes on with the paused turn when its question is answered', async () => {
    const calls: LanguageModelV4CallOptions[] = [];
    const { threadId, suspension } = await startWaitingChat(
      ({ callIndex, options }) => {
        calls.push(options);

        return callIndex === 0 ? ASK_WHICH_PLAN : answerWith('Quoting Team');
      },
    );

    expect(suspension.conditionType).toBe('ANSWER');

    const answer = await answerToolCall({
      toolCall: { threadId, toolCallId: 'question-1' },
      response: { selectedOptionIndices: [1] },
    });

    expect(answer.body.errors).toBeUndefined();
    await expectEventually(async () => {
      expect(await findAssistantTexts(threadId)).toEqual(['Quoting Team']);
      expect(await findSuspensions(threadId)).toEqual([]);
    });

    const [askingTurn, continuedTurn] = await findTurns(threadId);

    expect(continuedTurn).toMatchObject({
      workspaceMemberId: askingTurn.workspaceMemberId,
      isBuiltInAssistant: 'true',
    });
    expect(readToolResults(calls[1])).toMatchObject([
      { toolCallId: 'question-1' },
    ]);
  });

  it('goes on as the member who answers a question no run waits on', async () => {
    const { threadId } = await startWaitingChat(({ callIndex }) =>
      callIndex === 0 ? ASK_WHICH_PLAN : answerWith('Quoting Pro'),
    );

    await getAppProviderByClassName<PendingWakeUpService>(
      'PendingWakeUpService',
    ).cancel({ workspaceId, owner: { type: 'AGENT_RUN', id: threadId } });
    expect(await findSuspensions(threadId)).toEqual([]);

    const answer = await answerToolCall({
      toolCall: { threadId, toolCallId: 'question-1' },
      response: { selectedOptionIndices: [0] },
    });

    expect(answer.body.errors).toBeUndefined();
    await expectEventually(async () => {
      expect(await findAssistantTexts(threadId)).toEqual(['Quoting Pro']);
      expect(await findSuspensions(threadId)).toEqual([]);
    });
  });
});
