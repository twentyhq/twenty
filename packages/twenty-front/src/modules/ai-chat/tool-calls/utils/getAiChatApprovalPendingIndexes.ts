import { type AiChatApprovalStackCard } from '@/ai-chat/tool-calls/types/AiChatApprovalStackCard';

export const getAiChatApprovalPendingIndexes = ({
  activeIndex,
  cards,
}: {
  activeIndex: number;
  cards: readonly AiChatApprovalStackCard[];
}) => {
  const pendingIndexes: number[] = [];

  for (let offset = 1; offset < cards.length; offset++) {
    const index = (activeIndex + offset) % cards.length;

    if (cards[index].isPending) {
      pendingIndexes.push(index);
    }
  }

  return pendingIndexes;
};
