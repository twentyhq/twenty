import { styled } from '@linaria/react';
import { type ReactNode } from 'react';

import { mediaUp } from '@/tokens';

import { cssVariableStyle } from './css-variable-style';

const Box = styled.div`
  ${mediaUp('md')} {
    max-width: var(--measure);
  }

  &[data-from='base'] {
    max-width: var(--measure);
    width: 100%;
  }
`;

type MeasureProps = {
  children: ReactNode;
  className?: string;
  from?: 'base' | 'md';
  maxPx: number;
};

export function Measure({
  children,
  className,
  from = 'md',
  maxPx,
}: MeasureProps) {
  return (
    <Box
      className={className}
      data-from={from}
      style={cssVariableStyle({ '--measure': `${maxPx}px` })}
    >
      {children}
    </Box>
  );
}
