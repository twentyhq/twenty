import { useLingui } from '@lingui/react/macro';
import {
  CountPager,
  type CountPagerProps,
} from 'twenty-ui/components/navigation';
import { Tooltip } from 'twenty-ui/primitives/surfaces';

import { type useAiChatPendingRequestNavigation } from '@/ai-chat/tool-calls/hooks/useAiChatPendingRequestNavigation';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';

type AiChatPendingRequestsPagerProps = Pick<
  CountPagerProps,
  'orientation' | 'isFocusableAtBoundary'
> & {
  navigation: ReturnType<typeof useAiChatPendingRequestNavigation>;
};

export const AiChatPendingRequestsPager = ({
  navigation,
  orientation,
  isFocusableAtBoundary,
}: AiChatPendingRequestsPagerProps) => {
  const { t } = useLingui();
  const { currentIndex, cardCount, isReviewingRecordApprovals } = navigation;

  const pager = (
    <CountPager
      isCompact
      isFocusableAtBoundary={isFocusableAtBoundary}
      orientation={orientation}
      aria-label={isReviewingRecordApprovals ? undefined : t`Requests`}
      index={currentIndex}
      count={cardCount}
      disabled={
        isReviewingRecordApprovals && navigation.isAnsweringRecordApprovals
      }
      onIndexChange={navigation.selectCard}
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
        navigation.isLastRequestOfQueuedBatch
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
