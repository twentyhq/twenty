import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';

export const getCurrentAiChatToolCallRequestIndex = ({
  toolCallRequests,
  selectedToolCallId,
  isSelectedRequestAnsweredWhenPicked,
}: {
  toolCallRequests: Pick<AiChatToolCallRequest, 'status' | 'toolCallId'>[];
  selectedToolCallId: string | null;
  isSelectedRequestAnsweredWhenPicked: boolean;
}): number => {
  const selectedIndex = toolCallRequests.findIndex(
    ({ toolCallId }) => toolCallId === selectedToolCallId,
  );

  if (
    selectedIndex >= 0 &&
    (toolCallRequests[selectedIndex].status === 'pending' ||
      isSelectedRequestAnsweredWhenPicked)
  ) {
    return selectedIndex;
  }

  const nextPendingIndex = toolCallRequests.findIndex(
    ({ status }, index) => index > selectedIndex && status === 'pending',
  );

  if (nextPendingIndex >= 0) {
    return nextPendingIndex;
  }

  return Math.max(
    toolCallRequests.findIndex(({ status }) => status === 'pending'),
    0,
  );
};
