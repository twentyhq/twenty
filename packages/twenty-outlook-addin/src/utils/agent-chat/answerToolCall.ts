import { ANSWER_TOOL_CALL_MUTATION } from '../../constants/AGENT_CHAT_DOCUMENTS';
import { type PendingToolCallResponse } from '../../types/PendingToolCallResponse';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';

export const answerToolCall = async ({
  threadId,
  toolCallId,
  response,
  modelId,
}: {
  threadId: string;
  toolCallId: string;
  response: PendingToolCallResponse;
  modelId: string;
}): Promise<string | null> => {
  const data = await requestGraphql<{
    answerToolCall: { streamId: string | null };
  }>({
    session: await requireFreshSession(),
    endpoint: 'graphql',
    query: ANSWER_TOOL_CALL_MUTATION,
    variables: { input: { threadId, toolCallId, response, modelId } },
  });

  return data.answerToolCall.streamId;
};
