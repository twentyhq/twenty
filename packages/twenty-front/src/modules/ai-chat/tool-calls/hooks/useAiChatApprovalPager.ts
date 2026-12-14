import { type ReactElement, useContext } from 'react';
import { createPortal } from 'react-dom';
import { isDefined } from 'twenty-shared/utils';

import { AiChatApprovalPagerContext } from '@/ai-chat/tool-calls/contexts/AiChatApprovalPagerContext';

export const useAiChatApprovalPager = () => {
  const composerPager = useContext(AiChatApprovalPagerContext);
  const pagerProps = {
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

  return { pagerProps, placePager };
};
