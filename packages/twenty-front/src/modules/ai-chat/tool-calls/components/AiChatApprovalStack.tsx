import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode, useContext, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatApprovalStackEffect } from '@/ai-chat/tool-calls/components/AiChatApprovalStackEffect';
import { AiChatApprovalPagerContext } from '@/ai-chat/tool-calls/contexts/AiChatApprovalPagerContext';
import { type AiChatApprovalReviewCard } from '@/ai-chat/tool-calls/types/AiChatApprovalReviewCard';
import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';

const MAX_VISIBLE_CARDS = 10;
const STACK_CARD_RADIUS = `calc(${themeCssVariables.border.radius.md} + ${themeCssVariables.spacing[1]})`;

const StyledStackEdges = styled.div<{ count: number }>`
  height: calc(${({ count }) => count} * ${themeCssVariables.spacing[1]});
  position: relative;
`;

const StyledStackEdge = styled.button<{ depth: number }>`
  --depth: ${({ depth }) => depth};

  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-bottom: 0;
  border-radius: ${STACK_CARD_RADIUS} ${STACK_CARD_RADIUS} 0 0;
  bottom: calc(-1 * ${STACK_CARD_RADIUS});
  box-sizing: border-box;
  cursor: pointer;
  height: calc(
    ${STACK_CARD_RADIUS} + var(--depth) * ${themeCssVariables.spacing[1]}
  );
  inset-inline: calc(var(--depth) * ${themeCssVariables.spacing[2]});
  padding: 0;
  position: absolute;

  @media (prefers-reduced-motion: no-preference) {
    --duration: calc(${themeCssVariables.animation.duration.normal} * 1s);

    transition:
      opacity var(--duration) ease-out,
      height var(--duration) ease-out,
      inset-inline var(--duration) ease-out;

    @starting-style {
      opacity: 0.4;
    }
  }

  &:enabled:hover {
    background: ${themeCssVariables.background.tertiary};
    border-color: ${themeCssVariables.border.color.strong};
  }

  &:disabled {
    cursor: default;
  }
`;

const StyledStack = styled.div`
  isolation: isolate;
  position: relative;
`;

const StyledCardSurface = styled.div`
  --stack-surface-radius: ${STACK_CARD_RADIUS} ${STACK_CARD_RADIUS}
    var(--dock-bottom-radius, ${STACK_CARD_RADIUS})
    var(--dock-bottom-radius, ${STACK_CARD_RADIUS});
  background: ${themeCssVariables.background.primary};
  border-radius: var(--stack-surface-radius);
  box-shadow: 0 0 ${themeCssVariables.spacing[5]} 0
    ${themeCssVariables.boxShadow.color};
  position: relative;
  transform-origin: center bottom;

  &:not([inert]) {
    z-index: 1;
  }

  &[inert] {
    bottom: 0;
    inset-inline: 0;
    pointer-events: none;
    position: absolute;
    transform-origin: center top;
  }
`;

const StyledCardScroller = styled.div`
  [data-pending-tool-calls] & {
    --approval-card-content-overflow: auto;
    --approval-card-max-height: calc(50dvh / var(--t-zoom, 1));

    max-height: var(--approval-card-max-height);
    overflow-y: auto;
  }
`;

const getCardId = (card: AiChatApprovalReviewCard | AiChatToolCallRequest) =>
  'id' in card ? card.id : card.toolCallId;

type AiChatApprovalStackProps = {
  leavingCardId: string | undefined;
  onLeaveComplete: () => void;
  keepCardsMounted?: boolean;
  activeIndex: number;
  cards: readonly (AiChatApprovalReviewCard | AiChatToolCallRequest)[];
  onIndexChange: (index: number) => void;
  disabled?: boolean;
  children: (index: number, isCurrent: boolean) => ReactNode;
};

export const AiChatApprovalStack = ({
  leavingCardId,
  onLeaveComplete,
  keepCardsMounted = false,
  activeIndex,
  cards,
  onIndexChange,
  disabled = false,
  children,
}: AiChatApprovalStackProps) => {
  const { t } = useLingui();
  const composerPager = useContext(AiChatApprovalPagerContext);
  // Inline reviews share one surface to preserve pager focus and the live status region.
  const reuseSurface = !keepCardsMounted && !isDefined(composerPager);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const leavingRef = useRef<HTMLDivElement>(null);
  const activeCard = cards[activeIndex];
  const activeCardId = isDefined(activeCard)
    ? getCardId(activeCard)
    : undefined;
  const pendingIndexes: number[] = [];

  for (let offset = 1; offset < cards.length; offset++) {
    const index = (activeIndex + offset) % cards.length;

    if (cards[index].status === 'pending') {
      pendingIndexes.unshift(index);
    }

    if (pendingIndexes.length === MAX_VISIBLE_CARDS - 1) {
      break;
    }
  }

  return (
    <StyledStack>
      <StyledStackEdges count={pendingIndexes.length}>
        {pendingIndexes.map((index, position) => (
          <StyledStackEdge
            key={index}
            type="button"
            aria-label={t`Show request ${index + 1} of ${cards.length}`}
            disabled={disabled}
            depth={pendingIndexes.length - position}
            tabIndex={-1}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onIndexChange(index)}
          />
        ))}
      </StyledStackEdges>
      {cards.map((card, index) => {
        const cardId = getCardId(card);
        const isCurrent = index === activeIndex;
        const isLeaving =
          !reuseSurface && !isCurrent && cardId === leavingCardId;

        if (!keepCardsMounted && !isCurrent && !isLeaving) {
          return null;
        }

        return (
          <StyledCardSurface
            key={reuseSurface ? 'inline' : cardId}
            hidden={!isCurrent && !isLeaving}
            inert={!isCurrent}
            aria-hidden={!isCurrent}
            ref={isLeaving ? leavingRef : undefined}
          >
            <StyledCardScroller ref={isCurrent ? scrollerRef : undefined}>
              {children(index, isCurrent)}
            </StyledCardScroller>
          </StyledCardSurface>
        );
      })}
      <AiChatApprovalStackEffect
        activeCardId={activeCardId}
        isPaged={cards.length > 1}
        scrollerRef={scrollerRef}
        leavingRef={leavingRef}
        onLeaveComplete={onLeaveComplete}
      />
    </StyledStack>
  );
};
