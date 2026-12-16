import { useLingui } from '@lingui/react/macro';
import { CountPager } from 'twenty-ui/components/navigation';
import { Tooltip } from 'twenty-ui/primitives/surfaces';

import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';

type AiChatPendingRequestsPagerProps = {
  currentIndex: number;
  cardCount: number;
  onIndexChange: (index: number) => void;
  isReviewingRecordApprovals: boolean;
  isAnsweringRecordApprovals: boolean;
  isLastRequestOfQueuedBatch: boolean;
};

export const AiChatPendingRequestsPager = ({
  currentIndex,
  cardCount,
  onIndexChange,
  isReviewingRecordApprovals,
  isAnsweringRecordApprovals,
  isLastRequestOfQueuedBatch,
}: AiChatPendingRequestsPagerProps) => {
  const { t } = useLingui();

  const pager = (
    <CountPager
      isCompact
      aria-label={isReviewingRecordApprovals ? undefined : t`Requests`}
      index={currentIndex}
      count={cardCount}
      disabled={isReviewingRecordApprovals && isAnsweringRecordApprovals}
      onIndexChange={onIndexChange}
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
        isLastRequestOfQueuedBatch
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
