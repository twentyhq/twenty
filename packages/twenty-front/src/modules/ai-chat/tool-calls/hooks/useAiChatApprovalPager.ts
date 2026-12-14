import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { AiChatApprovalPagerContext } from '@/ai-chat/tool-calls/contexts/AiChatApprovalPagerContext';

export const useAiChatApprovalPager = () => {
  const composerPager = useContext(AiChatApprovalPagerContext);
  const pagerProps = {
    isCompact: isDefined(composerPager),
    isFocusableAtBoundary: isDefined(composerPager),
    orientation: composerPager?.isCompact === false ? 'vertical' : 'horizontal',
  } as const;

  return { pagerProps };
};
