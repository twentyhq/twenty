import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { Button } from 'twenty-ui/primitives/input';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatApprovalOutcome } from '@/ai-chat/tool-calls/components/AiChatApprovalOutcome';
import { AiChatApprovalStack } from '@/ai-chat/tool-calls/components/AiChatApprovalStack';
import { type AiChatApprovalReviewCard } from '@/ai-chat/tool-calls/types/AiChatApprovalReviewCard';
import { getAiChatApprovalBackCardCount } from '@/ai-chat/tool-calls/utils/getAiChatApprovalBackCardCount';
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
  onRequestApproval: (cardIds: string[]) => void;
  onDeny: (cardId: string) => void;
  getApproveAllLabel?: (pendingCardCount: number) => string;
  disabled?: boolean;
  isHeightLimited?: boolean;
};

export const AiChatApprovalReviewDeck = ({
  cards,
  activeIndex,
  onRequestApproval,
  onDeny,
  getApproveAllLabel,
  disabled = false,
  isHeightLimited = false,
}: AiChatApprovalReviewDeckProps) => {
  const { t } = useLingui();
  const activeCard = cards[activeIndex];

  if (!isDefined(activeCard)) {
    return <StyledEmpty role="status">{t`No actions to review`}</StyledEmpty>;
  }

  const pendingCards = cards.filter((card) => card.status === 'pending');
  const pendingCardIds = pendingCards.map((card) => card.id);
  const hasSelectedItems = pendingCards.some((card) => card.selectedCount > 0);
  const isActiveCardPending = activeCard.status === 'pending';
  const canApproveActiveCard =
    !disabled && isActiveCardPending && activeCard.selectedCount > 0;
  const canApproveAll = !disabled && hasSelectedItems;
  const pendingCardCount = pendingCards.length;
  const selectionSummary = t`${activeCard.selectedCount} selected · ${activeCard.skippedCount} skipped`;

  return (
    <StyledDeck aria-label={t`Approval review`} role="region">
      <AiChatApprovalStack
        backCardCount={getAiChatApprovalBackCardCount({ activeIndex, cards })}
        isHeightLimited={isHeightLimited}
      >
        <ApprovalCard
          role="group"
          aria-label={activeCard.ariaLabel ?? activeCard.title}
          contentVariant="plain"
          icon={
            activeCard.isDestructive ? (
              <StyledDestructiveIcon>{activeCard.icon}</StyledDestructiveIcon>
            ) : (
              activeCard.icon
            )
          }
          title={
            <StyledTitleContent>
              <OverflowingTextWithTooltip
                text={activeCard.title}
                tooltipDelay={TooltipDelay.shortDelay}
                isTooltipMultiline
              />
              {activeCard.titleAccessory}
            </StyledTitleContent>
          }
          hint={activeCard.skippedCount > 0 ? selectionSummary : undefined}
          actions={
            <StyledActions>
              <Button
                size="sm"
                variant="outline"
                disabled={disabled || !isActiveCardPending}
                onClick={() => onDeny(activeCard.id)}
              >
                {activeCard.denyLabel ?? t`Deny`}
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
                color={activeCard.isDestructive ? 'danger' : 'accent'}
                variant="solid"
                disabled={!canApproveActiveCard}
                loading={activeCard.status === 'running'}
                onClick={() => onRequestApproval([activeCard.id])}
              >
                {activeCard.approveLabel}
              </Button>
            </StyledActions>
          }
        >
          {activeCard.content}
          <StyledStatus role="status" aria-atomic="true">
            {!isActiveCardPending && (
              <StyledOutcome>
                <AiChatApprovalOutcome status={activeCard.status} />
              </StyledOutcome>
            )}
          </StyledStatus>
        </ApprovalCard>
      </AiChatApprovalStack>
    </StyledDeck>
  );
};
