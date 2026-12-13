import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode, type Ref, useRef } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatApprovalStackEffect } from '@/ai-chat/tool-calls/components/AiChatApprovalStackEffect';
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
    --duration: calc(${themeCssVariables.animation.duration.fast} * 1s);

    transition:
      height var(--duration) ease-out,
      inset-inline var(--duration) ease-out;

    @starting-style {
      height: ${STACK_CARD_RADIUS};
      inset-inline: 0;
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
`;

const StyledCardScroller = styled.div`
  [data-pending-tool-calls] & {
    --approval-card-content-overflow: auto;
    --approval-card-max-height: calc(50dvh / var(--t-zoom, 1));

    max-height: var(--approval-card-max-height);
    overflow-y: auto;
  }
`;

type AiChatApprovalStackProps = {
  ref: Ref<HTMLDivElement>;
  activeCardId: string | undefined;
  activeIndex: number;
  cards: readonly (AiChatApprovalReviewCard | AiChatToolCallRequest)[];
  onIndexChange: (index: number) => void;
  disabled?: boolean;
  children: ReactNode;
};

export const AiChatApprovalStack = ({
  ref,
  activeCardId,
  activeIndex,
  cards,
  onIndexChange,
  disabled = false,
  children,
}: AiChatApprovalStackProps) => {
  const { t } = useLingui();
  const scrollerRef = useRef<HTMLDivElement>(null);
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
      <AiChatApprovalStackEffect
        activeCardId={activeCardId}
        isPaged={cards.length > 1}
        scrollerRef={scrollerRef}
      />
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
      <StyledCardSurface ref={ref}>
        <StyledCardScroller ref={scrollerRef}>{children}</StyledCardScroller>
      </StyledCardSurface>
    </StyledStack>
  );
};
