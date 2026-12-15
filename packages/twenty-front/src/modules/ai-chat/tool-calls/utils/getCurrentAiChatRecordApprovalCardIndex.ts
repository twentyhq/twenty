import { type AiChatRecordApprovalCardSelection } from '@/ai-chat/tool-calls/types/AiChatRecordApprovalCardSelection';

// An answered record card leaves the deck, so the selection is a position that only holds for the batch it was picked in.
export const getCurrentAiChatRecordApprovalCardIndex = ({
  selection,
  pendingToolCallIds,
  cardCount,
}: {
  selection: AiChatRecordApprovalCardSelection;
  pendingToolCallIds: string[];
  cardCount: number;
}): number => {
  const isSelectionFromPendingBatch = pendingToolCallIds.some((toolCallId) =>
    selection.pendingToolCallIdsWhenPicked.includes(toolCallId),
  );

  if (!isSelectionFromPendingBatch) {
    return 0;
  }

  return Math.min(selection.index, cardCount - 1);
};
