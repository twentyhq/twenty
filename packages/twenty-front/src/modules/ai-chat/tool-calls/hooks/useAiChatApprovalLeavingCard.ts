import { useReducedMotion } from 'framer-motion';
import { useCallback, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type AiChatApprovalStackCard } from '@/ai-chat/tool-calls/types/AiChatApprovalStackCard';
import { type AiChatLeavingCard } from '@/ai-chat/tool-calls/types/AiChatLeavingCard';
import { getAiChatLeavingCard } from '@/ai-chat/tool-calls/utils/getAiChatLeavingCard';

export const useAiChatApprovalLeavingCard = ({
  cards,
  activeCardId,
  isEnabled,
}: {
  cards: readonly AiChatApprovalStackCard[];
  activeCardId: string | undefined;
  isEnabled: boolean;
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [shownCardId, setShownCardId] = useState(activeCardId);
  const [leavingCard, setLeavingCard] = useState<AiChatLeavingCard>();
  const clearLeavingCard = useCallback(() => setLeavingCard(undefined), []);

  // An answered card moves the selection on by itself; only a card left while still pending fades out.
  if (shownCardId !== activeCardId) {
    const isShownCardPending = cards.some(
      ({ id, isPending }) => id === shownCardId && isPending,
    );

    setShownCardId(activeCardId);
    setLeavingCard(
      isEnabled &&
        !shouldReduceMotion &&
        isDefined(shownCardId) &&
        isShownCardPending
        ? getAiChatLeavingCard({
            previous: leavingCard,
            activeCardId: shownCardId,
            now: performance.now(),
          })
        : undefined,
    );
  }

  return { leavingCardId: leavingCard?.id, clearLeavingCard };
};
