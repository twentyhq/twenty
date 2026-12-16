import request from 'supertest';
import { answerToolCall } from 'test/integration/graphql/suites/workflow/utils/answer-tool-call.util';
import { type ApplicationInboxApprovalCard } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-inbox-approval-cards.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { isDefined } from 'twenty-shared/utils';

import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { type AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';

// answered as Jane, an admin, unless another token is given; the assistant turn that follows needs a model but is not run
export const approveApplicationInboxApprovalCard = async ({
  threadId,
  toolCallId,
  accessToken,
}: Pick<ApplicationInboxApprovalCard, 'threadId' | 'toolCallId'> & {
  accessToken?: string;
}) => {
  const aiModelRegistryService =
    getAppProviderByClassName<AiModelRegistryService>('AiModelRegistryService');
  const spies = [
    jest
      .spyOn(aiModelRegistryService, 'getAvailableModels')
      .mockReturnValue([{ modelId: 'test-model' }] as never),
    jest
      .spyOn(aiModelRegistryService, 'validateModelAvailabilityOrThrow')
      .mockReturnValue(undefined as never),
    jest
      .spyOn(
        global.app.get<MessageQueueService>(
          getQueueToken(MessageQueue.aiStreamQueue),
        ),
        'add',
      )
      .mockResolvedValue(undefined as never),
  ];

  try {
    if (!isDefined(accessToken)) {
      return await answerToolCall({
        toolCall: { threadId, toolCallId },
        response: { decision: 'approve' },
      });
    }

    return await request(`http://localhost:${APP_PORT}`)
      .post('/graphql')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        query:
          'mutation Answer($input: AnswerToolCallInput!) { answerToolCall(input: $input) { streamId } }',
        variables: {
          input: { threadId, toolCallId, response: { decision: 'approve' } },
        },
      });
  } finally {
    spies.forEach((spy) => spy.mockRestore());
  }
};
