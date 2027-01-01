import { randomUUID } from 'node:crypto';

import gql from 'graphql-tag';
import {
  answerWith,
  mockScriptedAiModel,
} from 'test/integration/ai/utils/mock-scripted-ai-model.util';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const schema = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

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

  return response.body.data.sendChatMessage.queued;
};

const findTurnStatuses = async (threadId: string) =>
  (
    await global.testDataSource.query(
      `SELECT status FROM "${schema}"."agentTurn" WHERE "threadId" = $1 ORDER BY "createdAt"`,
      [threadId],
    )
  ).map(({ status }: { status: string }) => status);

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

describe('sending a queued chat message now (integration)', () => {
  const threadId = randomUUID();
  let releaseFirstReply: () => void = () => {};

  afterAll(async () => {
    releaseFirstReply();
    jest.restoreAllMocks();
    await destroyInboxThread({ threadId });
  });

  it('stops the reply in progress and starts on the queued message', async () => {
    let modelCallCount = 0;

    mockScriptedAiModel(async ({ callIndex }) => {
      modelCallCount += 1;

      if (callIndex === 0) {
        await new Promise<void>((resolve) => {
          releaseFirstReply = resolve;
        });
      }

      return answerWith(callIndex === 0 ? 'Too late' : 'On it');
    });
    jest
      .spyOn(
        getAppProviderByClassName<AiModelRegistryService>(
          'AiModelRegistryService',
        ),
        'getAvailableModels',
      )
      .mockReturnValue([{ modelId: TEST_AI_MODEL_ID }] as never);

    expect(await sendChatMessage(threadId, 'Draft the long report')).toBe(
      false,
    );
    await expectEventually(async () => {
      expect(modelCallCount).toBe(1);
    });
    expect(await sendChatMessage(threadId, 'Stop, do this first')).toBe(true);

    const response = await makeMetadataApiRequest({
      query: gql`
        mutation SendQueuedChatMessagesNow($threadId: UUID!) {
          sendQueuedChatMessagesNow(threadId: $threadId)
        }
      `,
      variables: { threadId },
    });

    expect(response.body.errors).toBeUndefined();
    await expectEventually(async () => {
      expect(await findAssistantTexts(threadId)).toEqual(['On it']);
      expect(await findTurnStatuses(threadId)).toEqual([
        'cancelled',
        'completed',
      ]);
    });
  });
});
