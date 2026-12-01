import { SEND_CHAT_MESSAGE_MUTATION } from '../../constants/AGENT_CHAT_DOCUMENTS';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';

export const sendChatMessage = async ({
  threadId,
  messageId,
  text,
  modelId,
}: {
  threadId: string;
  messageId: string;
  text: string;
  modelId: string;
}): Promise<{ queued: boolean; streamId: string | null }> => {
  const data = await requestGraphql<{
    sendChatMessage: { queued: boolean; streamId: string | null };
  }>({
    session: await requireFreshSession(),
    endpoint: 'metadata',
    query: SEND_CHAT_MESSAGE_MUTATION,
    variables: { threadId, messageId, text, modelId },
  });

  return data.sendChatMessage;
};
