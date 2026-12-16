import { answerToolCall } from 'test/integration/graphql/suites/workflow/utils/answer-tool-call.util';
import { type ApplicationInboxApprovalCard } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-inbox-approval-cards.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { type AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';

// answered as Jane, an admin; the assistant turn that follows an answer needs a model but is not run
export const approveApplicationInboxApprovalCard = async ({
  threadId,
  toolCallId,
}: Pick<ApplicationInboxApprovalCard, 'threadId' | 'toolCallId'>) => {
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
    return await answerToolCall({
      toolCall: { threadId, toolCallId },
      response: { decision: 'approve' },
    });
  } finally {
    spies.forEach((spy) => spy.mockRestore());
  }
};
