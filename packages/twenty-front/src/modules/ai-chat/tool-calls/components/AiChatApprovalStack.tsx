import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

const STACK_CARD_RADIUS = `calc(${themeCssVariables.border.radius.md} + ${themeCssVariables.spacing[1]})`;
const STACK_EDGE_VISIBLE_HEIGHT_PX = 4;
const STACK_BACK_EDGE_INSET_PX = 16;
const STACK_MIDDLE_EDGE_INSET_PX = 8;

const StyledStackEdge = styled.div<{ inset: number }>`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-bottom: 0;
  border-radius: ${STACK_CARD_RADIUS} ${STACK_CARD_RADIUS} 0 0;
  box-sizing: border-box;
  height: calc(${STACK_CARD_RADIUS} + ${STACK_EDGE_VISIBLE_HEIGHT_PX}px);
  margin: 0 ${({ inset }) => inset}px calc(-1 * ${STACK_CARD_RADIUS});
`;

const StyledStack = styled.div`
  isolation: isolate;
`;

const StyledCardSurface = styled.div`
  --stack-surface-radius: ${STACK_CARD_RADIUS} ${STACK_CARD_RADIUS}
    var(--dock-bottom-radius, ${STACK_CARD_RADIUS})
    var(--dock-bottom-radius, ${STACK_CARD_RADIUS});
  border-radius: var(--stack-surface-radius);
  position: relative;

  &::before {
    border-radius: var(--stack-surface-radius);
    box-shadow: 0 0 20px 0 ${themeCssVariables.boxShadow.color};
    content: '';
    inset: 0;
    pointer-events: none;
    position: absolute;
    z-index: -1;
  }
`;

type AiChatApprovalStackProps = {
  cardCount: number;
  children: ReactNode;
};

export const AiChatApprovalStack = ({
  cardCount,
  children,
}: AiChatApprovalStackProps) => (
  <StyledStack>
    {cardCount > 2 && <StyledStackEdge inset={STACK_BACK_EDGE_INSET_PX} />}
    {cardCount > 1 && <StyledStackEdge inset={STACK_MIDDLE_EDGE_INSET_PX} />}
    <StyledCardSurface>{children}</StyledCardSurface>
  </StyledStack>
);
