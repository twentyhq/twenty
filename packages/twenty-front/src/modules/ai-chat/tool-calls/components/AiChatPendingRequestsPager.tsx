import { useLingui } from '@lingui/react/macro';
import { CountPager } from 'twenty-ui/components/navigation';
import { Tooltip } from 'twenty-ui/primitives/surfaces';

import { useAiChatRecordApprovalNavigation } from '@/ai-chat/tool-calls/hooks/useAiChatRecordApprovalNavigation';
import { useAiChatRequestCardNavigation } from '@/ai-chat/tool-calls/hooks/useAiChatRequestCardNavigation';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';

export const AiChatPendingRequestsPager = () => {
  const { t } = useLingui();
  const recordApprovalNavigation = useAiChatRecordApprovalNavigation();
  const requestCardNavigation = useAiChatRequestCardNavigation();
  const { isReviewingRecordApprovals, isAnsweringRecordApprovals } =
    recordApprovalNavigation;
  const { currentIndex, cardCount, selectCard } = isReviewingRecordApprovals
    ? recordApprovalNavigation
    : requestCardNavigation;

  const pager = (
    <CountPager
      isCompact
      aria-label={isReviewingRecordApprovals ? undefined : t`Requests`}
      index={currentIndex}
      count={cardCount}
      disabled={isReviewingRecordApprovals && isAnsweringRecordApprovals}
      onIndexChange={selectCard}
      positionText={`${currentIndex + 1}/${cardCount}`}
      previousLabel={
        isReviewingRecordApprovals ? t`Previous approval` : t`Previous request`
      }
      nextLabel={
        isReviewingRecordApprovals ? t`Next approval` : t`Next request`
      }
    />
  );

  if (isReviewingRecordApprovals) {
    return pager;
  }

  return (
    <Tooltip
      content={
        requestCardNavigation.isLastRequestOfQueuedBatch
          ? t`Approved requests run once this one is answered`
          : t`Nothing runs until every request is answered`
      }
      delay={TooltipDelay.shortDelay}
      side="top"
    >
      {pager}
    </Tooltip>
  );
};
