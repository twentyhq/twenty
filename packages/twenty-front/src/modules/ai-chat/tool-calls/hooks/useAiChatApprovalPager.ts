import { useReducedMotion } from 'framer-motion';
import { type ReactElement, useContext, useRef } from 'react';
import { createPortal } from 'react-dom';
import { isDefined } from 'twenty-shared/utils';
import { ANIMATION } from 'twenty-ui/theme';

import { AiChatApprovalPagerContext } from '@/ai-chat/tool-calls/contexts/AiChatApprovalPagerContext';

export const useAiChatApprovalPager = (
  onIndexChange: (index: number) => void,
) => {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const composerPager = useContext(AiChatApprovalPagerContext);

  const selectCard = (index: number) => {
    const surface = surfaceRef.current;

    if (
      !isDefined(surface) ||
      !isDefined(composerPager) ||
      shouldReduceMotion ||
      surface.offsetWidth === 0
    ) {
      onIndexChange(index);
      return;
    }

    for (const animation of surface.getAnimations()) {
      animation.cancel();
    }

    const exit = surface.animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: 'translateY(-8px) scaleX(0.96)', opacity: 0.6 },
      ],
      {
        duration: ANIMATION.duration.fast * 1000 * 0.65,
        easing: 'ease-in',
        fill: 'forwards',
      },
    );

    exit.onfinish = () => {
      if (exit.playState !== 'finished') {
        return;
      }

      exit.cancel();

      if (surface === surfaceRef.current) {
        onIndexChange(index);
      }
    };
  };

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

  return { pagerProps, placePager, surfaceRef };
};
