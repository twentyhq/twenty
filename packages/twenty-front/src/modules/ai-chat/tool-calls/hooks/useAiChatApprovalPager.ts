import { useReducedMotion } from 'framer-motion';
import { type ReactElement, useCallback, useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { isDefined } from 'twenty-shared/utils';

import { AiChatApprovalPagerContext } from '@/ai-chat/tool-calls/contexts/AiChatApprovalPagerContext';

export const useAiChatApprovalPager = (
  onIndexChange: (index: number) => void,
  activeCardId: string | undefined,
) => {
  const [leavingCardId, setLeavingCardId] = useState<string>();
  const shouldReduceMotion = useReducedMotion();
  const composerPager = useContext(AiChatApprovalPagerContext);

  const selectCard = (index: number) => {
    if (isDefined(composerPager) && !shouldReduceMotion) {
      setLeavingCardId(activeCardId);
    }

    onIndexChange(index);
  };

  const clearLeavingCard = useCallback(() => setLeavingCardId(undefined), []);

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

  return { pagerProps, placePager, leavingCardId, clearLeavingCard };
};
