import { useLingui } from '@lingui/react/macro';
import { IconArrowMerge } from 'twenty-ui/icon';

import { ChatApprovalMergeReviewContent } from '@/ai-chat/tool-calls/components/ChatApprovalMergeReviewContent';
import { ChatApprovalReviewDeck } from '@/ai-chat/tool-calls/components/ChatApprovalReviewDeck';
import { type AiChatApprovalMergePair } from '@/ai-chat/tool-calls/types/AiChatApprovalMergePair';
import { type AiChatApprovalReviewCard } from '@/ai-chat/tool-calls/types/AiChatApprovalReviewCard';

const MERGE_REVIEW_ICON_SIZE = 16;

type AiChatApprovalMergeReviewProps = {
  pairs: readonly AiChatApprovalMergePair[];
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onTabChange: (selection: {
    pairId: string;
    tab: AiChatApprovalMergePair['activeTab'];
  }) => void;
  onPriorityRecordChange: (selection: {
    pairId: string;
    priorityRecordId: string;
  }) => void;
  onRequestMerge: (pairIds: string[]) => void;
  onSkip: (pairId: string) => void;
  disabled?: boolean;
};

export const ChatApprovalMergeReview = ({
  pairs,
  activeIndex,
  onActiveIndexChange,
  onTabChange,
  onPriorityRecordChange,
  onRequestMerge,
  onSkip,
  disabled = false,
}: AiChatApprovalMergeReviewProps) => {
  const { t } = useLingui();
  const cards: AiChatApprovalReviewCard[] = pairs.map((pair) => {
    const hasValidPriorityRecord = pair.sources.some(
      (source) => source.id === pair.priorityRecordId,
    );
    const isWaitingForPriorityRecord =
      pair.status === 'pending' && !hasValidPriorityRecord;

    return {
      id: pair.id,
      title: pair.title,
      icon: <IconArrowMerge size={MERGE_REVIEW_ICON_SIZE} />,
      approveLabel: t`Merge`,
      denyLabel: t`Skip`,
      hint: isWaitingForPriorityRecord
        ? t`Choose a source record to keep`
        : t`The priority record keeps its identity`,
      selectedCount: pair.sources.length,
      isApprovalDisabled: !hasValidPriorityRecord,
      skippedCount: 0,
      status: pair.status,
      outcomeMessage: pair.outcomeMessage,
      progress: pair.progress,
      content: (
        <ChatApprovalMergeReviewContent
          pair={pair}
          onTabChange={(tab) => onTabChange({ pairId: pair.id, tab })}
          onPriorityRecordChange={(priorityRecordId) =>
            onPriorityRecordChange({ pairId: pair.id, priorityRecordId })
          }
          disabled={disabled || pair.status !== 'pending'}
        />
      ),
    };
  });

  return (
    <ChatApprovalReviewDeck
      cards={cards}
      activeIndex={activeIndex}
      onActiveIndexChange={onActiveIndexChange}
      onRequestApproval={onRequestMerge}
      onDeny={onSkip}
      getApproveAllLabel={(pendingPairCount) =>
        t`Merge all ${pendingPairCount}`
      }
      previousLabel={t`Previous pair`}
      nextLabel={t`Next pair`}
      disabled={disabled}
    />
  );
};
