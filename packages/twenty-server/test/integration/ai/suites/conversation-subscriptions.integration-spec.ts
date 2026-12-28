import { randomUUID } from 'node:crypto';

import { type LanguageModelV4CallOptions } from '@ai-sdk/provider';
import gql from 'graphql-tag';
import { answerToolCall } from 'test/integration/graphql/suites/workflow/utils/answer-tool-call.util';
import {
  answerWith,
  mockScriptedAiModel,
  SCRIPTED_MODEL_USAGE,
} from 'test/integration/ai/utils/mock-scripted-ai-model.util';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { updateOneOperationFactory } from 'test/integration/graphql/utils/update-one-operation-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type ScriptedModelResponse } from 'test/utils/scripted-model-response.type';
import { FeatureFlagKey } from 'twenty-shared/types';

import { type FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type TriggerDispatchWorkspaceService } from 'src/engine/core-modules/trigger/services/trigger-dispatch.workspace-service';
import { type InboxStreamingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-streaming.service';
import { type ConversationTriggerRunnerService } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/services/conversation-trigger-runner.service';
import { type AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const workspaceId = SEED_APPLE_WORKSPACE_ID;
const schema = getWorkspaceSchemaName(workspaceId);
const HOUR_IN_MS = 60 * 60 * 1000;
const INSTRUCTIONS = 'Tell the member whether Acme replied';

const callTool = (
  toolName: string,
  input: Record<string, unknown>,
): ScriptedModelResponse => ({
  content: [
    {
      type: 'tool-call',
      toolCallId: `call-${randomUUID()}`,
      toolName,
      input: JSON.stringify(input),
    },
  ],
  finishReason: { unified: 'tool-calls', raw: undefined },
  usage: SCRIPTED_MODEL_USAGE,
});

const SUBSCRIBE_IN_AN_HOUR = callTool('subscribe', {
  instructions: INSTRUCTIONS,
  schedule: { type: 'delay', delayInMinutes: 60 },
});

const SUBSCRIBE_EVERY_MONDAY = callTool('subscribe', {
  instructions: INSTRUCTIONS,
  schedule: { type: 'repeat', cronPattern: '0 9 * * 1' },
});

const sendChatMessage = async (threadId: string, text: string) => {
  const response = await makeMetadataApiRequest({
    query: gql`
      mutation SendChatMessage(
        $threadId: UUID!
        $text: String!
        $messageId: UUID!
      ) {
        sendChatMessage(
          threadId: $threadId
          text: $text
          messageId: $messageId
        ) {
          queued
        }
      }
    `,
    variables: { threadId, text, messageId: randomUUID() },
  });

  expect(response.body.errors).toBeUndefined();
};

const findTriggers = (threadId: string) =>
  global.testDataSource.query(
    `SELECT id, "universalIdentifier", type, "expiresAt" FROM core."trigger" WHERE "inboxThreadId" = $1`,
    [threadId],
  );

const findTexts = async (threadId: string, role: 'assistant' | 'user') =>
  (
    await global.testDataSource.query(
      `SELECT part."textContent" AS text FROM "${schema}"."inboxMessagePart" part
       JOIN "${schema}"."inboxMessage" message ON message.id = part."messageId"
       WHERE message."threadId" = $1 AND message.role = $2 AND part.type = 'text'
       ORDER BY message."createdAt"`,
      [threadId, role],
    )
  ).map(({ text }: { text: string }) => text);

const findTurnStatuses = async (threadId: string) =>
  (
    await global.testDataSource.query(
      `SELECT status FROM "${schema}"."agentTurn" WHERE "threadId" = $1 ORDER BY "createdAt"`,
      [threadId],
    )
  ).map(({ status }: { status: string }) => status);

const findListedSubscriptions = async (threadId: string, token: string) => {
  const { body } = await makeMetadataApiRequest(
    {
      query: gql`
        query ChatFollowUps($threadId: UUID!) {
          chatFollowUps(threadId: $threadId) {
            id
            instructions
            cronPattern
            runsOnceAt
            recordEventName
          }
        }
      `,
      variables: { threadId },
    },
    token,
  );

  return body.data.chatFollowUps;
};

const deleteListedSubscription = async (
  variables: { threadId: string; id: string },
  token: string,
) => {
  const { body } = await makeMetadataApiRequest(
    {
      query: gql`
        mutation DeleteChatFollowUp($threadId: UUID!, $id: UUID!) {
          deleteChatFollowUp(threadId: $threadId, id: $id)
        }
      `,
      variables,
    },
    token,
  );

  return body.data.deleteChatFollowUp;
};

const fireSubscriptions = (firedAt: Date) =>
  getAppProviderByClassName<TriggerDispatchWorkspaceService>(
    'TriggerDispatchWorkspaceService',
  ).dispatchDueCronTriggers({
    workspaceId,
    firedAt,
    targetTypes: ['CONVERSATION'],
  });

const runTrigger = (triggerUniversalIdentifier: string, occurredAt: string) =>
  getAppProviderByClassName<ConversationTriggerRunnerService>(
    'ConversationTriggerRunnerService',
  ).run({ workspaceId, triggerUniversalIdentifier, occurredAt });

const inTwoHours = () => new Date(Date.now() + 2 * HOUR_IN_MS);

describe('a conversation subscribing (integration)', () => {
  let featureFlagService: FeatureFlagService;
  let wasInboxEnabled: boolean;
  let calls: LanguageModelV4CallOptions[] = [];
  const threadIds: string[] = [];

  const startChat = async (responses: ScriptedModelResponse[]) => {
    const threadId = randomUUID();

    threadIds.push(threadId);
    calls = [];
    mockScriptedAiModel(({ callIndex, options }) => {
      calls.push(options);

      return responses[callIndex] ?? answerWith('Nothing left to say');
    });
    jest
      .spyOn(
        getAppProviderByClassName<AiModelRegistryService>(
          'AiModelRegistryService',
        ),
        'getAvailableModels',
      )
      .mockReturnValue([{ modelId: TEST_AI_MODEL_ID }] as never);
    await sendChatMessage(threadId, 'Tell me if Acme replies');

    return threadId;
  };

  const expectAnswers = async (threadId: string, texts: string[]) =>
    expectEventually(async () => {
      expect(await findTexts(threadId, 'assistant')).toEqual(texts);
      expect((await findTurnStatuses(threadId)).at(-1)).toBe('completed');
    });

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

    for (const threadId of threadIds.splice(0)) {
      const triggers = await findTriggers(threadId);

      await destroyInboxThread({ threadId });

      // a trigger goes on its next run once its conversation is gone
      for (const { universalIdentifier } of triggers) {
        await runTrigger(universalIdentifier, new Date().toISOString());
      }

      expect(await findTriggers(threadId)).toEqual([]);
    }
  });

  it('answers right away, then comes back once', async () => {
    const threadId = await startChat([
      SUBSCRIBE_IN_AN_HOUR,
      answerWith('I will check in an hour'),
      answerWith('Acme replied'),
    ]);

    await expectAnswers(threadId, ['I will check in an hour']);
    expect(await findTriggers(threadId)).toMatchObject([
      { type: 'ONCE', expiresAt: null },
    ]);

    await fireSubscriptions(new Date());
    await fireSubscriptions(inTwoHours());
    await expectAnswers(threadId, ['I will check in an hour', 'Acme replied']);
    await expectEventually(async () => {
      expect(await findTriggers(threadId)).toEqual([]);
    });

    await fireSubscriptions(inTwoHours());

    const memberTexts = await findTexts(threadId, 'user');

    expect(memberTexts).toHaveLength(2);
    expect(memberTexts[1]).toContain(INSTRUCTIONS);
    expect(JSON.stringify(calls[2].prompt)).toContain(
      'A subscription of this conversation fired',
    );
  });

  it('starts the turn of a message whose first attempt stopped after saving it', async () => {
    const threadId = await startChat([
      SUBSCRIBE_IN_AN_HOUR,
      answerWith('I will check in an hour'),
      answerWith('Acme replied'),
    ]);

    await expectAnswers(threadId, ['I will check in an hour']);

    const [{ universalIdentifier }] = await findTriggers(threadId);
    const occurredAt = inTwoHours().toISOString();
    const flush = jest
      .spyOn(
        getAppProviderByClassName<InboxStreamingService>(
          'InboxStreamingService',
        ),
        'flushNextQueuedMessage',
      )
      .mockRejectedValueOnce(new Error('connection reset'));

    await expect(runTrigger(universalIdentifier, occurredAt)).rejects.toThrow(
      'connection reset',
    );
    flush.mockRestore();
    expect(await findTriggers(threadId)).toHaveLength(1);

    await runTrigger(universalIdentifier, occurredAt);
    await expectAnswers(threadId, ['I will check in an hour', 'Acme replied']);
    expect(await findTexts(threadId, 'user')).toHaveLength(2);
    expect(await findTriggers(threadId)).toEqual([]);
  });

  it('comes back on every occurrence, once each', async () => {
    const threadId = await startChat([
      SUBSCRIBE_EVERY_MONDAY,
      answerWith('Every Monday then'),
      answerWith('First review'),
      answerWith('Second review'),
    ]);

    await expectAnswers(threadId, ['Every Monday then']);

    const [{ universalIdentifier }] = await findTriggers(threadId);

    await runTrigger(universalIdentifier, '2026-01-05T09:00:00.000Z');
    await expectAnswers(threadId, ['Every Monday then', 'First review']);
    await runTrigger(universalIdentifier, '2026-01-05T09:00:00.000Z');
    await runTrigger(universalIdentifier, '2026-01-12T09:00:00.000Z');
    await expectAnswers(threadId, [
      'Every Monday then',
      'First review',
      'Second review',
    ]);

    expect(await findTexts(threadId, 'user')).toHaveLength(3);
    expect(await findTriggers(threadId)).toHaveLength(1);
  });

  it('leaves a question open, and is read once it is answered', async () => {
    const question = callTool('ask_question', {
      header: 'Plan',
      question: 'Which plan should I quote?',
      options: [{ label: 'Pro' }, { label: 'Team' }],
    });
    const [questionCall] = question.content;
    const threadId = await startChat([
      SUBSCRIBE_EVERY_MONDAY,
      question,
      answerWith('Quoting Team, and Acme replied'),
    ]);

    await expectEventually(async () => {
      expect(await findTurnStatuses(threadId)).toEqual(['waiting_for_input']);
    });

    const [{ universalIdentifier }] = await findTriggers(threadId);

    await runTrigger(universalIdentifier, '2026-01-05T09:00:00.000Z');

    expect(await findTurnStatuses(threadId)).toEqual(['waiting_for_input']);
    expect(calls).toHaveLength(2);

    const answer = await answerToolCall({
      toolCall: {
        threadId,
        toolCallId:
          questionCall.type === 'tool-call' ? questionCall.toolCallId : '',
      },
      response: { selectedOptionIndices: [1] },
    });

    expect(answer.body.errors).toBeUndefined();
    await expectAnswers(threadId, ['Quoting Team, and Acme replied']);
    expect(JSON.stringify(calls[2].prompt)).toContain(INSTRUCTIONS);
  });

  it('stops once the assistant unsubscribes', async () => {
    const threadId = await startChat([
      SUBSCRIBE_EVERY_MONDAY,
      answerWith('Every Monday then'),
    ]);

    await expectAnswers(threadId, ['Every Monday then']);

    const [{ id, universalIdentifier }] = await findTriggers(threadId);

    mockScriptedAiModel(({ callIndex, options }) => {
      calls.push(options);

      return (
        [
          callTool('list_subscriptions', {}),
          callTool('unsubscribe', { subscriptionId: id }),
        ][callIndex] ?? answerWith('Stopped')
      );
    });
    calls = [];
    await sendChatMessage(threadId, 'Stop that');
    await expectAnswers(threadId, ['Every Monday then', 'Stopped']);

    expect(JSON.stringify(calls[1].prompt)).toContain(id);
    expect(await findTriggers(threadId)).toEqual([]);

    await runTrigger(universalIdentifier, '2026-01-05T09:00:00.000Z');
    expect(await findTexts(threadId, 'user')).toHaveLength(2);
  });

  it('is listed for and removed by the member who asked for it only', async () => {
    const threadId = await startChat([
      SUBSCRIBE_EVERY_MONDAY,
      answerWith('Every Monday then'),
    ]);

    await expectAnswers(threadId, ['Every Monday then']);

    const [{ id }] = await findTriggers(threadId);
    const own = APPLE_JANE_ADMIN_ACCESS_TOKEN;
    const other = APPLE_JONY_MEMBER_ACCESS_TOKEN;

    expect(await findListedSubscriptions(threadId, own)).toEqual([
      {
        id,
        instructions: INSTRUCTIONS,
        cronPattern: '0 9 * * 1',
        runsOnceAt: null,
        recordEventName: null,
      },
    ]);
    expect(await findListedSubscriptions(threadId, other)).toEqual([]);

    expect(await deleteListedSubscription({ threadId, id }, other)).toBe(false);
    expect(await findTriggers(threadId)).toHaveLength(1);

    expect(await deleteListedSubscription({ threadId, id }, own)).toBe(true);
    expect(await findTriggers(threadId)).toEqual([]);
  });

  describe('to record changes', () => {
    const WON_OPPORTUNITY = {
      type: 'recordEvent',
      objectName: 'opportunity',
      action: 'updated',
      updatedFields: ['stage'],
    };
    const opportunityIds: string[] = [];

    const subscribeTo = (schedule: Record<string, unknown>) =>
      callTool('subscribe', { instructions: INSTRUCTIONS, schedule });

    const createOpportunity = async (stage: string) => {
      const id = randomUUID();

      opportunityIds.push(id);

      const { body } = await makeGraphqlApiRequest(
        createOneOperationFactory({
          objectMetadataSingularName: 'opportunity',
          gqlFields: 'id',
          data: { id, name: `Deal ${id}`, stage },
        }),
      );

      expect(body.errors).toBeUndefined();

      return id;
    };

    const moveTo = async (recordId: string, stage: string) => {
      const { body } = await makeGraphqlApiRequest(
        updateOneOperationFactory({
          objectMetadataSingularName: 'opportunity',
          gqlFields: 'id',
          recordId,
          data: { stage },
        }),
      );

      expect(body.errors).toBeUndefined();
    };

    afterEach(async () => {
      for (const recordId of opportunityIds.splice(0)) {
        await makeGraphqlApiRequest(
          destroyOneOperationFactory({
            objectMetadataSingularName: 'opportunity',
            gqlFields: 'id',
            recordId,
          }),
        );
      }
    });

    it('comes back when the record it follows meets its condition', async () => {
      const followedId = await createOpportunity('NEW');
      const otherId = await createOpportunity('NEW');
      const threadId = await startChat([
        subscribeTo({
          ...WON_OPPORTUNITY,
          condition: `id == '${followedId}' and stage == 'CUSTOMER'`,
        }),
        callTool('list_subscriptions', {}),
        answerWith('I will tell you'),
        answerWith('It is won'),
      ]);

      await expectAnswers(threadId, ['I will tell you']);
      expect(await findTriggers(threadId)).toMatchObject([
        { type: 'DATABASE_EVENT', expiresAt: expect.anything() },
      ]);
      expect(
        await findListedSubscriptions(threadId, APPLE_JANE_ADMIN_ACCESS_TOKEN),
      ).toMatchObject([{ recordEventName: 'opportunity.updated' }]);

      const listedPrompt = JSON.stringify(calls[2].prompt);

      expect(listedPrompt).toContain('"updatedFields":["stage"]');
      expect(listedPrompt).toContain(`id == '${followedId}'`);

      await moveTo(otherId, 'CUSTOMER');
      await moveTo(followedId, 'MEETING');
      await moveTo(followedId, 'CUSTOMER');
      await expectAnswers(threadId, ['I will tell you', 'It is won']);

      const memberTexts = await findTexts(threadId, 'user');

      expect(memberTexts).toHaveLength(2);
      expect(memberTexts[1]).toContain(followedId);
      expect(memberTexts[1]).toContain(INSTRUCTIONS);
      expect(await findTriggers(threadId)).toHaveLength(1);
    });

    it('is not woken by what the assistant changes for the member', async () => {
      const recordId = await createOpportunity('NEW');
      const threadId = await startChat([
        subscribeTo(WON_OPPORTUNITY),
        callTool('update_record', {
          objectName: 'opportunity',
          id: recordId,
          data: { stage: 'MEETING' },
        }),
        answerWith('Moved to meeting'),
        answerWith('Someone won it'),
      ]);

      await expectAnswers(threadId, ['Moved to meeting']);

      const [{ stage }] = await global.testDataSource.query(
        `SELECT stage FROM "${schema}"."opportunity" WHERE id = $1`,
        [recordId],
      );

      expect(stage).toBe('MEETING');

      await moveTo(recordId, 'CUSTOMER');
      await expectAnswers(threadId, ['Moved to meeting', 'Someone won it']);
      expect(await findTexts(threadId, 'user')).toHaveLength(2);
    });

    it.each([
      ['an unknown object', { objectName: 'deal' }, 'was not found'],
      [
        'an unknown field',
        { updatedFields: ['stage', 'color'] },
        'has no field',
      ],
      ['an invalid condition', { condition: 'color == 1' }, 'is invalid'],
    ])('tells the assistant why %s is refused', async (_, change, reason) => {
      const threadId = await startChat([
        subscribeTo({ ...WON_OPPORTUNITY, ...change }),
        answerWith('I cannot follow that'),
      ]);

      await expectAnswers(threadId, ['I cannot follow that']);
      expect(JSON.stringify(calls[1].prompt)).toContain(reason);
      expect(await findTriggers(threadId)).toEqual([]);
    });
  });

  it('tells the assistant why a schedule is refused', async () => {
    const threadId = await startChat([
      callTool('subscribe', {
        instructions: INSTRUCTIONS,
        schedule: { type: 'repeat', cronPattern: '*/5 * * * *' },
      }),
      answerWith('Once an hour at most'),
    ]);

    await expectAnswers(threadId, ['Once an hour at most']);
    expect(JSON.stringify(calls[1].prompt)).toContain(
      'cannot fire more than once an hour',
    );
    expect(await findTriggers(threadId)).toEqual([]);
  });
});
