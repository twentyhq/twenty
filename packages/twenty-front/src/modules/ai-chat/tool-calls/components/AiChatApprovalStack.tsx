import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { APPROVAL_STACK_HEIGHT_LIMIT } from '@/ai-chat/tool-calls/constants/ApprovalStackHeightLimit';

const STACK_CARD_RADIUS = `calc(${themeCssVariables.border.radius.md} + ${themeCssVariables.spacing[1]})`;
const STACK_EDGE_VISIBLE_HEIGHTS_PX = [4, 4, 4, 3, 3, 3, 2, 2, 2];
const STACK_TALL_PILE_EDGE_COUNT = 6;

const getStackEdgeOffset = (depth: number) =>
  STACK_EDGE_VISIBLE_HEIGHTS_PX.slice(0, depth).reduce(
    (offset, height) => offset + height,
    0,
  );

const StyledStackEdge = styled.div<{ depth: number }>`
  --contrast: ${({ depth }) => 100 - (depth * depth - 1)}%;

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
  box-sizing: border-box;
  height: calc(
    ${STACK_CARD_RADIUS} +
      ${({ depth }) => STACK_EDGE_VISIBLE_HEIGHTS_PX[depth - 1]}px
  );
  margin: 0 ${({ depth }) => 2 * getStackEdgeOffset(depth)}px
    calc(-1 * ${STACK_CARD_RADIUS});

  @media (prefers-reduced-motion: no-preference) {
    transition: opacity
      calc(${themeCssVariables.animation.duration.normal} * 1s) ease-out;

    @starting-style {
      opacity: 0.4;
    }
  }
`;

const StyledStack = styled.div`
  isolation: isolate;
`;

const StyledCardSurface = styled.div<{ edgeCount: number }>`
  background: ${themeCssVariables.background.primary};
  border-radius: ${STACK_CARD_RADIUS};
  box-shadow: 0 0 ${themeCssVariables.spacing[5]} 0
    color-mix(
      in srgb,
      ${themeCssVariables.boxShadow.color}
        ${({ edgeCount }) =>
            edgeCount >= STACK_TALL_PILE_EDGE_COUNT ? 80 : 100}%,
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
  backCardCount: number;
  isHeightLimited?: boolean;
  children: ReactNode;
};

export const AiChatApprovalStack = ({
  backCardCount,
  isHeightLimited = false,
  children,
}: AiChatApprovalStackProps) => {
  const edgeCount = Math.min(
    backCardCount,
    STACK_EDGE_VISIBLE_HEIGHTS_PX.length,
  );

  return (
    <StyledStack>
      {Array.from({ length: edgeCount }, (_, position) => (
        <StyledStackEdge
          key={edgeCount - position}
          depth={edgeCount - position}
        />
      ))}
      <StyledCardSurface edgeCount={edgeCount}>
        <StyledCardScroller data-height-limited={isHeightLimited || undefined}>
          {children}
        </StyledCardScroller>
      </StyledCardSurface>
    </StyledStack>
  );
};
