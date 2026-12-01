import { useEffect } from 'react';

import { THINKING_GAP_BEFORE_SHOWING_MS } from '@/ai-chat/thinking-steps/constants/ThinkingGapBeforeShowingMs';

type ThinkingStepsLingeringToolPartEffectProps = {
  isLingeringToolPartExpiring: boolean;
  clearLingeringToolPart: (toolPart: undefined) => void;
};

export const ThinkingStepsLingeringToolPartEffect = ({
  isLingeringToolPartExpiring,
  clearLingeringToolPart,
}: ThinkingStepsLingeringToolPartEffectProps) => {
  useEffect(() => {
    if (!isLingeringToolPartExpiring) {
      return;
    }

    const timeout = setTimeout(
      () => clearLingeringToolPart(undefined),
      THINKING_GAP_BEFORE_SHOWING_MS,
    );

    return () => clearTimeout(timeout);
  }, [isLingeringToolPartExpiring, clearLingeringToolPart]);

  return null;
};
