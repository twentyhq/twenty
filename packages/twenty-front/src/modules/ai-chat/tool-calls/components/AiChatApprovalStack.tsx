import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode, useContext, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatApprovalStackEffect } from '@/ai-chat/tool-calls/components/AiChatApprovalStackEffect';
import { AiChatApprovalPagerContext } from '@/ai-chat/tool-calls/contexts/AiChatApprovalPagerContext';
import { useAiChatApprovalDrag } from '@/ai-chat/tool-calls/hooks/useAiChatApprovalDrag';
import { type AiChatApprovalReviewCard } from '@/ai-chat/tool-calls/types/AiChatApprovalReviewCard';
import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';

const MAX_VISIBLE_CARDS = 10;
const STACK_CARD_RADIUS = `calc(${themeCssVariables.border.radius.md} + ${themeCssVariables.spacing[1]})`;

// The first three edges expose 4px each, the next three 3px and the last three 2px.
const getStackOffset = (depth: number) =>
  2 * depth + Math.min(depth, 3) + Math.min(depth, 6);

const StyledStackEdges = styled.div`
  height: var(--edge-height);
  pointer-events: none;
  position: relative;
`;

const StyledStackEdge = styled.button<{ depth: number }>`
  --contrast: calc(100% - (var(--depth) * var(--depth) - 1) * 1%);
  --depth: ${({ depth }) => depth};
  --offset: ${({ depth }) => getStackOffset(depth)}px;

  background: color-mix(
    in srgb,
    ${themeCssVariables.background.secondary} var(--contrast),
    ${themeCssVariables.background.primary}
  );
  border: 1px solid
    color-mix(
      in srgb,
      ${themeCssVariables.border.color.medium} var(--contrast),
      ${themeCssVariables.background.primary}
    );
  border-bottom: 0;
  border-radius: ${STACK_CARD_RADIUS} ${STACK_CARD_RADIUS} 0 0;
  bottom: calc(-1 * ${STACK_CARD_RADIUS});
  box-sizing: border-box;
  cursor: grab;
  height: calc(${STACK_CARD_RADIUS} + var(--offset));
  inset-inline: calc(2 * var(--offset));
  padding: 0;
  pointer-events: auto;
  position: absolute;
  touch-action: none;
  user-select: none;
  z-index: calc(-2 * var(--depth));

  &:active {
    cursor: grabbing;
  }

  [data-turning] & {
    transition: none;
  }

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

  &:enabled:hover,
  &:enabled[data-grabbed] {
    background: ${themeCssVariables.background.tertiary};
    border-color: ${themeCssVariables.border.color.strong};
  }

  &:disabled {
    cursor: default;
  }
`;

const StyledStack = styled.div<{ count: number }>`
  --edge-height: ${({ count }) => getStackOffset(count)}px;
  --shadow-strength: ${({ count }) => (count >= 6 ? 80 : 100)}%;
  isolation: isolate;
  position: relative;

  &[data-dragging],
  &[data-dragging] * {
    cursor: grabbing;
  }

  &[data-can-drag] [data-approval-card-header] {
    cursor: grab;
    touch-action: none;
    user-select: none;

    &:active {
      cursor: grabbing;
    }
  }
`;

const StyledCardSurface = styled.div`
  --stack-surface-radius: ${STACK_CARD_RADIUS} ${STACK_CARD_RADIUS}
    var(--dock-bottom-radius, ${STACK_CARD_RADIUS})
    var(--dock-bottom-radius, ${STACK_CARD_RADIUS});
  background: ${themeCssVariables.background.primary};
  border-radius: var(--stack-surface-radius);
  box-shadow: 0 0 ${themeCssVariables.spacing[5]} 0
    color-mix(
      in srgb,
      ${themeCssVariables.boxShadow.color} var(--shadow-strength),
      transparent
    );
  position: relative;

  &:not([inert]) {
    z-index: 1;
  }

  &[inert] {
    bottom: 0;
    inset-inline: 0;
    opacity: 0;
    pointer-events: none;
    position: absolute;
    z-index: 2;
  }

  &[data-grabbed] [data-approval-card-header] {
    background: ${themeCssVariables.background.tertiary};
    border-color: ${themeCssVariables.border.color.strong};
  }

  &[data-turn] {
    height: var(--approval-drag-height);
    overflow: clip;

    [data-approval-card-content] {
      height: var(--body-height);
      overflow-y: hidden;
    }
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
  onDragSelect: (index: number) => void;
  disabled?: boolean;
  children: (
    index: number,
    isCurrent: boolean,
    isPreview: boolean,
  ) => ReactNode;
};

export const AiChatApprovalStack = ({
  leavingCardId,
  onLeaveComplete,
  keepCardsMounted = false,
  activeIndex,
  cards,
  onIndexChange,
  onDragSelect,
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
      pendingIndexes.push(index);
    }
  }

  const visibleIndexes = pendingIndexes.slice(0, MAX_VISIBLE_CARDS - 1);
  const canDrag = !disabled && pendingIndexes.length > 0;
  const {
    dragHeight,
    fadingIndex,
    onFadeComplete,
    grabbedIndex,
    isDragging,
    onPointerDown,
    onPointerMove,
    finishDrag,
    onClickCapture,
  } = useAiChatApprovalDrag({
    activeIndex,
    scrollerRef,
    pendingIndexes: canDrag ? pendingIndexes : [],
    onSelect: onDragSelect,
  });

  // Reserve the back edge for the held card when it passes the visible stack limit.
  if (
    isDefined(grabbedIndex) &&
    pendingIndexes.indexOf(grabbedIndex) >= MAX_VISIBLE_CARDS - 1
  ) {
    visibleIndexes[visibleIndexes.length - 1] = grabbedIndex;
  }

  return (
    <StyledStack
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onLostPointerCapture={finishDrag}
      onClickCapture={onClickCapture}
      count={visibleIndexes.length}
      data-can-drag={canDrag || undefined}
      data-dragging={isDragging || undefined}
      data-turning={isDefined(dragHeight) || undefined}
    >
      <StyledStackEdges>
        {visibleIndexes.map((index, position) => (
          <StyledStackEdge
            key={index}
            data-stack-index={index}
            data-grabbed={index === grabbedIndex || undefined}
            type="button"
            aria-label={t`Show request ${index + 1} of ${cards.length}`}
            disabled={disabled}
            depth={position + 1}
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

        const isPreview = index === fadingIndex;

        if (!keepCardsMounted && !isCurrent && !isLeaving && !isPreview) {
          return null;
        }

        return (
          <StyledCardSurface
            key={
              reuseSurface && isCurrent && !isDefined(dragHeight)
                ? 'inline'
                : cardId
            }
            data-turn={
              isPreview
                ? 'from'
                : isCurrent && isDefined(dragHeight)
                  ? 'to'
                  : undefined
            }
            data-grabbed={(isCurrent && index === grabbedIndex) || undefined}
            hidden={!isCurrent && !isLeaving && !isPreview}
            inert={!isCurrent}
            aria-hidden={!isCurrent}
            ref={isLeaving ? leavingRef : undefined}
          >
            <StyledCardScroller ref={isCurrent ? scrollerRef : undefined}>
              {children(index, isCurrent, isPreview)}
            </StyledCardScroller>
          </StyledCardSurface>
        );
      })}
      <AiChatApprovalStackEffect
        activeCardId={activeCardId}
        dragHeight={dragHeight}
        fadingIndex={fadingIndex}
        onFadeComplete={onFadeComplete}
        isPaged={cards.length > 1 && activeCardId !== leavingCardId}
        scrollerRef={scrollerRef}
        leavingRef={leavingRef}
        onLeaveComplete={onLeaveComplete}
      />
    </StyledStack>
  );
};
