import { styled } from '@linaria/react';
import { type ReactNode } from 'react';

import { spacing } from '@/tokens';

const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${spacing(3)};
  justify-content: center;

  &[data-gap='sm'] {
    gap: ${spacing(2)};
  }

  &[data-align='start'] {
    justify-content: flex-start;
  }
`;

type ButtonRowProps = {
  align?: 'center' | 'start';
  children: ReactNode;
  className?: string;
  gap?: 'sm' | 'md';
};

export function ButtonRow({
  align = 'center',
  children,
  className,
  gap = 'md',
}: ButtonRowProps) {
  return (
    <Row className={className} data-align={align} data-gap={gap}>
      {children}
    </Row>
  );
}
