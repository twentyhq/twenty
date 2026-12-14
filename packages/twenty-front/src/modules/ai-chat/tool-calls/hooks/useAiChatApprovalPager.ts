import { useReducedMotion } from 'framer-motion';
import { type ReactElement, useCallback, useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { isDefined } from 'twenty-shared/utils';
import { ANIMATION } from 'twenty-ui/theme';

import { AiChatApprovalPagerContext } from '@/ai-chat/tool-calls/contexts/AiChatApprovalPagerContext';

export const useAiChatApprovalPager = (
  onIndexChange: (index: number) => void,
  activeCardId: string | undefined,
) => {
  const [leavingCard, setLeavingCard] = useState<{
    id: string;
    startedAt: number;
  }>();
  const shouldReduceMotion = useReducedMotion();
  const composerPager = useContext(AiChatApprovalPagerContext);

  const selectCard = (index: number) => {
    if (
      isDefined(composerPager) &&
      isDefined(activeCardId) &&
      !shouldReduceMotion
    ) {
      const now = performance.now();

      // A second click can arrive before the intermediate card has faded in.
      setLeavingCard((previous) =>
        isDefined(previous) &&
        now - previous.startedAt < ANIMATION.duration.fast * 1000
          ? previous
          : { id: activeCardId, startedAt: now },
      );
    }

    onIndexChange(index);
  };

  const clearLeavingCard = useCallback(() => setLeavingCard(undefined), []);

  const pagerProps = {
    onIndexChange: selectCard,
    isCompact: isDefined(composerPager),
    isFocusableAtBoundary: isDefined(composerPager),
    orientation: composerPager?.isCompact === false ? 'vertical' : 'horizontal',
  } as const;

  const placePager = (pager: ReactElement | null) => {
    if (!isDefined(composerPager) || !isDefined(pager)) {
      return { inlinePager: pager, composerPortal: null };
    }

    return {
      inlinePager: null,
      composerPortal: createPortal(pager, composerPager.container),
    };
  };

  return {
    pagerProps,
    placePager,
    leavingCardId: leavingCard?.id,
    clearLeavingCard,
  };
};
