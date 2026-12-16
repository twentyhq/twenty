import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatApprovalStackEffect } from '@/ai-chat/tool-calls/components/AiChatApprovalStackEffect';
import { APPROVAL_STACK_HEIGHT_LIMIT } from '@/ai-chat/tool-calls/constants/ApprovalStackHeightLimit';
import { useAiChatApprovalDrag } from '@/ai-chat/tool-calls/hooks/useAiChatApprovalDrag';
import { useAiChatApprovalLeavingCard } from '@/ai-chat/tool-calls/hooks/useAiChatApprovalLeavingCard';
import { type AiChatApprovalStackCard } from '@/ai-chat/tool-calls/types/AiChatApprovalStackCard';

const MAX_VISIBLE_CARDS = 10;
const STACK_CARD_RADIUS = `calc(${themeCssVariables.border.radius.md} + ${themeCssVariables.spacing[1]})`;

const getStackOffset = (depth: number) =>
  2 * depth + Math.min(depth, 3) + Math.min(depth, 6);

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
  bottom: calc(100% - var(--edge-height) - ${STACK_CARD_RADIUS});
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
  padding-top: var(--edge-height);
  position: relative;

  &[data-dragging],
  &[data-dragging] * {
    cursor: grabbing;
  }
`;

const StyledCardSurface = styled.div`
  background: ${themeCssVariables.background.primary};
  border-radius: ${STACK_CARD_RADIUS};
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

  &[data-turn] {
    height: var(--approval-drag-height);
    overflow: clip;
  }
`;

const StyledCardScroller = styled.div`
  &[data-height-limited] {
    max-height: ${APPROVAL_STACK_HEIGHT_LIMIT};
    overflow-y: auto;
  }
`;

type AiChatApprovalStackProps = {
  shouldKeepCardsMounted?: boolean;
  hasApprovalComposer?: boolean;
  isHeightLimited?: boolean;
  activeIndex: number;
  cards: readonly AiChatApprovalStackCard[];
  onCardSelect: (index: number) => void;
  disabled?: boolean;
  children: (state: {
    index: number;
    isCurrent: boolean;
    isPreview: boolean;
  }) => ReactNode;
};

export const AiChatApprovalStack = ({
  shouldKeepCardsMounted = false,
  hasApprovalComposer = false,
  isHeightLimited = false,
  activeIndex,
  cards,
  onCardSelect,
  disabled = false,
  children,
}: AiChatApprovalStackProps) => {
  const { t } = useLingui();
  // Inline reviews share one surface to preserve pager focus and the live status region.
  const shouldReuseSurface = !shouldKeepCardsMounted && !hasApprovalComposer;
  const scrollerRef = useRef<HTMLDivElement>(null);
  const leavingRef = useRef<HTMLDivElement>(null);
  const activeCardId = cards[activeIndex]?.id;
  const pendingIndexes: number[] = [];

  for (let offset = 1; offset < cards.length; offset++) {
    const index = (activeIndex + offset) % cards.length;

    if (cards[index].isPending) {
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
    onSelect: onCardSelect,
  });
  const { leavingCardId, clearLeavingCard } = useAiChatApprovalLeavingCard({
    cards,
    activeCardId,
    isEnabled: hasApprovalComposer && !isDefined(dragHeight),
  });

  const activeHeaderDragState =
    activeIndex === grabbedIndex ? 'grabbed' : 'available';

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
      data-dragging={isDragging || undefined}
      data-turning={isDefined(dragHeight) || undefined}
    >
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
          onClick={() => onCardSelect(index)}
        />
      ))}
      {cards.map((card, index) => {
        const cardId = card.id;
        const isCurrent = index === activeIndex;
        const isLeaving =
          !shouldReuseSurface && !isCurrent && cardId === leavingCardId;

        const isPreview = index === fadingIndex;

        if (!shouldKeepCardsMounted && !isCurrent && !isLeaving && !isPreview) {
          return null;
        }

        const incomingTurn =
          isCurrent && isDefined(dragHeight) ? 'to' : undefined;
        const turn = isPreview ? 'from' : incomingTurn;
        const headerDragState =
          isCurrent && canDrag ? activeHeaderDragState : undefined;

        return (
          <StyledCardSurface
            key={
              shouldReuseSurface && isCurrent && !isDefined(dragHeight)
                ? 'inline'
                : cardId
            }
            data-turn={turn}
            hidden={!isCurrent && !isLeaving && !isPreview}
            inert={!isCurrent}
            aria-hidden={!isCurrent}
            ref={isLeaving ? leavingRef : undefined}
          >
            <StyledCardScroller
              ref={isCurrent ? scrollerRef : undefined}
              data-height-limited={isHeightLimited || undefined}
            >
              <ApprovalCard.HeaderDragContext value={headerDragState}>
                {children({ index, isCurrent, isPreview })}
              </ApprovalCard.HeaderDragContext>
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
        onLeaveComplete={clearLeavingCard}
      />
    </StyledStack>
  );
};
