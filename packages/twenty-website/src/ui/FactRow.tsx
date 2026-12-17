import { styled } from '@linaria/react';
import { type Icon } from '@/icons';
import { type ReactNode } from 'react';

import { color, spacing } from '@/tokens';

const FactRowFrame = styled.div`
  column-gap: ${spacing(3)};
  display: grid;
  grid-template-columns: ${spacing(4)} minmax(0, 1fr);

  & > svg {
    color: ${color('blue')};
    margin-top: ${spacing(1)};
  }
`;

type FactRowProps = {
  children: ReactNode;
  icon: Icon;
  label: string;
};

export function FactRow({ children, icon: FactIcon, label }: FactRowProps) {
  return (
    <FactRowFrame aria-label={label} role="group">
      <FactIcon aria-hidden size={16} stroke={1.5} />
      {children}
    </FactRowFrame>
  );
}
