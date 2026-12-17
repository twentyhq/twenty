import { styled } from '@linaria/react';

import { MarkerCursor } from '@/icons';
import { color, EASING } from '@/tokens';
import { cssVariableStyle } from '@/ui/css-variable-style';

const CURSOR_DURATION_MS = 750;
const PRESS_FRACTION = 0.64;

const Cursor = styled.span`
  left: 50%;
  opacity: 0;
  pointer-events: none;
  position: absolute;
  top: 50%;
  transform-origin: top left;

  @media (prefers-reduced-motion: no-preference) {
    &[data-click-active] {
      animation: stepCursorClick ${CURSOR_DURATION_MS}ms ${EASING.smooth} both;
      animation-delay: calc(var(--cursor-start) - var(--scrub, 0ms));
    }
  }

  @keyframes stepCursorClick {
    from {
      opacity: 0;
      transform: translate(-32px, 22px);
    }
    45%,
    80% {
      opacity: 1;
      transform: none;
    }
    64% {
      opacity: 1;
      transform: scale(0.76);
    }
    to {
      opacity: 0;
      transform: translate(4px, 4px);
    }
  }
`;

type StepClickCursorProps = {
  active: boolean;
  clickAtMs: number;
};

export function StepClickCursor({ active, clickAtMs }: StepClickCursorProps) {
  return (
    <Cursor
      aria-hidden
      data-click-active={active ? '' : undefined}
      style={cssVariableStyle({
        '--cursor-start': `${clickAtMs - CURSOR_DURATION_MS * PRESS_FRACTION}ms`,
      })}
    >
      <MarkerCursor
        color={color('white')}
        rotation={132}
        width={19}
        height={21}
      />
    </Cursor>
  );
}
