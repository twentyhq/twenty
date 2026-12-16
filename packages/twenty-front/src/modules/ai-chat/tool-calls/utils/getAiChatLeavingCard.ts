import { isDefined } from 'twenty-shared/utils';
import { ANIMATION } from 'twenty-ui/theme';

import { type AiChatLeavingCard } from '@/ai-chat/tool-calls/types/AiChatLeavingCard';

export const getAiChatLeavingCard = ({
  previous,
  activeCardId,
  now,
}: {
  previous: AiChatLeavingCard | undefined;
  activeCardId: string;
  now: number;
}): AiChatLeavingCard => {
  // A second click can arrive before the intermediate card has faded in.
  if (
    isDefined(previous) &&
    now - previous.startedAt < ANIMATION.duration.fast * 1000
  ) {
    return previous;
  }

  return { id: activeCardId, startedAt: now };
};
