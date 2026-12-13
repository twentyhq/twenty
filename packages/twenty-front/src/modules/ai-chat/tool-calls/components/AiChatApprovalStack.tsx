import { styled } from '@linaria/react';
import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';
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
  box-shadow: 0 0 20px 0 ${themeCssVariables.boxShadow.color};
  position: relative;

  @media (prefers-reduced-motion: no-preference) {
    &[data-paged] {
      background: ${themeCssVariables.background.primary};
      display: flex;
      flex-direction: column;
      height: var(--approval-stack-height, auto);
      justify-content: flex-end;
      overflow: clip;
      transition: height calc(${themeCssVariables.animation.duration.fast} * 1s)
        ease-out;
    }
  }
`;

const StyledCardScroller = styled.div`
  flex-shrink: 0;

  [data-pending-tool-calls] & {
    max-height: calc(50dvh / var(--t-zoom, 1));
    overflow-y: auto;
  }
`;

type AiChatApprovalStackProps = {
  activeCardId: string | undefined;
  cardCount: number;
  children: ReactNode;
};

export const AiChatApprovalStack = ({
  activeCardId,
  cardCount,
  children,
}: AiChatApprovalStackProps) => {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const isPaged = cardCount > 1;

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;

    if (isDefined(scroller)) {
      scroller.scrollTop = 0;
    }
  }, [activeCardId]);

  useLayoutEffect(() => {
    const surface = surfaceRef.current;
    const scroller = scrollerRef.current;

    if (!isPaged || !isDefined(surface) || !isDefined(scroller)) {
      return;
    }

    // Observing the animated surface itself would feed each frame back into the transition.
    const observer = new ResizeObserver(([entry]) => {
      surface.style.setProperty(
        '--approval-stack-height',
        `${entry.contentRect.height}px`,
      );
    });

    observer.observe(scroller);

    return () => {
      observer.disconnect();
      surface.style.removeProperty('--approval-stack-height');
    };
  }, [isPaged]);

  return (
    <StyledStack>
      {cardCount > 2 && <StyledStackEdge inset={STACK_BACK_EDGE_INSET_PX} />}
      {cardCount > 1 && <StyledStackEdge inset={STACK_MIDDLE_EDGE_INSET_PX} />}
      <StyledCardSurface ref={surfaceRef} data-paged={isPaged || undefined}>
        <StyledCardScroller ref={scrollerRef}>{children}</StyledCardScroller>
      </StyledCardSurface>
    </StyledStack>
  );
};
