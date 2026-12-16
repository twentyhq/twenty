import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { CountPager } from 'twenty-ui/components/navigation';
import { Button } from 'twenty-ui/primitives/input';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatApprovalOutcome } from '@/ai-chat/tool-calls/components/AiChatApprovalOutcome';
import { AiChatApprovalPagerChip } from '@/ai-chat/tool-calls/components/AiChatApprovalPagerChip';
import { AiChatApprovalStack } from '@/ai-chat/tool-calls/components/AiChatApprovalStack';
import { type AiChatApprovalReviewCard } from '@/ai-chat/tool-calls/types/AiChatApprovalReviewCard';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';

const StyledDeck = styled.div`
  min-width: 0;
  width: 100%;
`;

const StyledTitleContent = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledDestructiveIcon = styled.span`
  color: ${themeCssVariables.font.color.danger};
  display: inline-flex;
`;

const StyledActions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledStatus = styled.div`
  display: contents;
`;

const StyledOutcome = styled.div`
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledEmpty = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  padding: ${themeCssVariables.spacing[4]};
`;

type AiChatApprovalReviewDeckProps = {
  cards: readonly AiChatApprovalReviewCard[];
  activeIndex: number;
  onActiveIndexChange?: (index: number) => void;
  onRequestApproval: (cardIds: string[]) => void;
  onDeny: (cardId: string) => void;
  getApproveAllLabel?: (pendingCardCount: number) => string;
  previousLabel?: string;
  nextLabel?: string;
  disabled?: boolean;
  isHeightLimited?: boolean;
  hasExternalPager?: boolean;
  hasApprovalComposer?: boolean;
};

export const AiChatApprovalReviewDeck = ({
  cards,
  activeIndex,
  onActiveIndexChange,
  onRequestApproval,
  onDeny,
  getApproveAllLabel,
  previousLabel,
  nextLabel,
  disabled = false,
  isHeightLimited = false,
  hasExternalPager = false,
  hasApprovalComposer = false,
}: AiChatApprovalReviewDeckProps) => {
  const { t } = useLingui();
  const activeCard = cards[activeIndex];

  if (!isDefined(activeCard)) {
    return <StyledEmpty role="status">{t`No actions to review`}</StyledEmpty>;
  }

  const pendingCards = cards.filter((card) => card.status === 'pending');
  const pendingCardIds = pendingCards.map((card) => card.id);
  const hasSelectedItems = pendingCards.some((card) => card.selectedCount > 0);
  const canApproveAll =
    !disabled &&
    hasSelectedItems &&
    pendingCards.every((card) => !card.isApprovalDisabled);
  const pendingCardCount = pendingCards.length;
  const pager =
    isDefined(onActiveIndexChange) && !hasExternalPager && cards.length > 1 ? (
      <CountPager
        isCompact
        index={activeIndex}
        count={cards.length}
        disabled={disabled}
        onIndexChange={onActiveIndexChange}
        positionText={`${activeIndex + 1}/${cards.length}`}
        previousLabel={previousLabel ?? t`Previous approval`}
        nextLabel={nextLabel ?? t`Next approval`}
      />
    ) : null;

  const renderCard = ({ index }: { index: number }) => {
    const card = cards[index];
    const isCardPending = card.status === 'pending';
    const canApproveCard =
      !disabled &&
      isCardPending &&
      !card.isApprovalDisabled &&
      card.selectedCount > 0;
    const selectionSummary = t`${card.selectedCount} selected · ${card.skippedCount} skipped`;
    const hint = card.skippedCount > 0 ? selectionSummary : card.hint;

    return (
      <ApprovalCard
        role="group"
        aria-label={card.ariaLabel ?? card.title}
        contentVariant="plain"
        icon={
          card.isDestructive ? (
            <StyledDestructiveIcon>{card.icon}</StyledDestructiveIcon>
          ) : (
            card.icon
          )
        }
        title={
          <StyledTitleContent>
            <OverflowingTextWithTooltip
              text={card.title}
              tooltipDelay={TooltipDelay.shortDelay}
              isTooltipMultiline
            />
            {card.titleAccessory}
          </StyledTitleContent>
        }
        hint={hint}
        actions={
          <StyledActions>
            <Button
              size="sm"
              variant="outline"
              disabled={disabled || !isCardPending}
              onClick={() => onDeny(card.id)}
            >
              {card.denyLabel ?? t`Deny`}
            </Button>
            {pendingCardCount > 1 && (
              <Button
                size="sm"
                variant="outline"
                disabled={!canApproveAll}
                onClick={() => onRequestApproval(pendingCardIds)}
              >
                {getApproveAllLabel?.(pendingCardCount) ??
                  t`Approve all ${pendingCardCount}`}
              </Button>
            )}
            <Button
              size="sm"
              color={card.isDestructive ? 'danger' : 'accent'}
              variant="solid"
              disabled={!canApproveCard}
              loading={card.status === 'running'}
              onClick={() => onRequestApproval([card.id])}
            >
              {card.approveLabel}
            </Button>
          </StyledActions>
        }
      >
        {card.content}
        <StyledStatus role="status" aria-atomic="true">
          {!isCardPending && (
            <StyledOutcome>
              <AiChatApprovalOutcome
                status={card.status}
                message={card.outcomeMessage}
                progress={card.progress}
              />
            </StyledOutcome>
          )}
        </StyledStatus>
      </ApprovalCard>
    );
  };

  return (
    <StyledDeck aria-label={t`Approval review`} role="region">
      <AiChatApprovalStack
        hasApprovalComposer={hasApprovalComposer}
        isHeightLimited={isHeightLimited}
        activeIndex={activeIndex}
        cards={cards.map(({ id, status }) => ({
          id,
          isPending: status === 'pending',
        }))}
        disabled={disabled || !isDefined(onActiveIndexChange)}
        onCardSelect={(index) => onActiveIndexChange?.(index)}
      >
        {renderCard}
      </AiChatApprovalStack>
      {isDefined(pager) && (
        <AiChatApprovalPagerChip>{pager}</AiChatApprovalPagerChip>
      )}
    </StyledDeck>
  );
};
