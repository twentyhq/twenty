import { isDefined } from 'twenty-shared/utils';

import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';

type AiChatToolCallRequestPosition = Pick<
  AiChatToolCallRequest,
  'status' | 'toolCallId'
>;

// an answered request stays shown only when it was picked to review, so answering one moves on to the next
export const getCurrentAiChatToolCallRequestIndex = ({
  toolCallRequests,
  selectedToolCallId,
  isSelectedRequestAnsweredWhenPicked,
}: {
  toolCallRequests: AiChatToolCallRequestPosition[];
  selectedToolCallId: string | null;
  isSelectedRequestAnsweredWhenPicked: boolean;
}): number => {
  const isSelected = ({ toolCallId }: AiChatToolCallRequestPosition) =>
    toolCallId === selectedToolCallId;
  const selectedIndex = toolCallRequests.findIndex(isSelected);
  const selectedRequest = toolCallRequests.find(isSelected);

  if (
    isDefined(selectedRequest) &&
    (selectedRequest.status === 'pending' ||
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
