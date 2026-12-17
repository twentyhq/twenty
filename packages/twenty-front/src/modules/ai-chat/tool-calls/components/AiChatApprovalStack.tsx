import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

import { APPROVAL_STACK_HEIGHT_LIMIT } from '@/ai-chat/tool-calls/constants/ApprovalStackHeightLimit';
import { useAiChatApprovalDrag } from '@/ai-chat/tool-calls/hooks/useAiChatApprovalDrag';
import { type AiChatApprovalStackCard } from '@/ai-chat/tool-calls/types/AiChatApprovalStackCard';
import { getAiChatApprovalPendingIndexes } from '@/ai-chat/tool-calls/utils/getAiChatApprovalPendingIndexes';
import { getAiChatApprovalStackEdgeIndexes } from '@/ai-chat/tool-calls/utils/getAiChatApprovalStackEdgeIndexes';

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

  [data-dragging] & {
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
`;

const StyledCardScroller = styled.div`
  &[data-height-limited] {
    max-height: ${APPROVAL_STACK_HEIGHT_LIMIT};
    overflow-y: auto;
  }
`;

type AiChatApprovalStackProps = {
  isHeightLimited?: boolean;
  activeIndex: number;
  cards: readonly AiChatApprovalStackCard[];
  onCardSelect: (index: number) => void;
  disabled?: boolean;
  children: ReactNode;
};

export const AiChatApprovalStack = ({
  isHeightLimited = false,
  activeIndex,
  cards,
  onCardSelect,
  disabled = false,
  children,
}: AiChatApprovalStackProps) => {
  const { t } = useLingui();
  const pendingIndexes = getAiChatApprovalPendingIndexes({
    activeIndex,
    cards,
  });
  const canDrag = !disabled && pendingIndexes.length > 0;
  const {
    grabbedIndex,
    isDragging,
    handleDragStart,
    handlePointerMove,
    handleDragEnd,
    handleClickCapture,
  } = useAiChatApprovalDrag({
    activeIndex,
    pendingIndexes: canDrag ? pendingIndexes : [],
    onSelect: onCardSelect,
  });
  const edgeIndexes = getAiChatApprovalStackEdgeIndexes({
    pendingIndexes,
    grabbedIndex,
  });

  return (
    <StyledStack
      onPointerMove={handlePointerMove}
      onPointerUp={handleDragEnd}
      onPointerCancel={handleDragEnd}
      onLostPointerCapture={handleDragEnd}
      onClickCapture={handleClickCapture}
      count={edgeIndexes.length}
      data-dragging={isDragging || undefined}
    >
      {edgeIndexes.map((index, position) => (
        <StyledStackEdge
          key={index}
          data-grabbed={index === grabbedIndex || undefined}
          type="button"
          aria-label={t`Show request ${index + 1} of ${cards.length}`}
          disabled={disabled}
          depth={position + 1}
          tabIndex={-1}
          onMouseDown={(event) => event.preventDefault()}
          onPointerDown={(event) => handleDragStart(event, index)}
          onClick={() => onCardSelect(index)}
        />
      ))}
      <StyledCardSurface>
        <StyledCardScroller data-height-limited={isHeightLimited || undefined}>
          <ApprovalCard.HeaderDrag
            disabled={!canDrag}
            isGrabbed={grabbedIndex === activeIndex}
            onPointerDown={(event) => handleDragStart(event, activeIndex)}
          >
            {children}
          </ApprovalCard.HeaderDrag>
        </StyledCardScroller>
      </StyledCardSurface>
    </StyledStack>
  );
};
