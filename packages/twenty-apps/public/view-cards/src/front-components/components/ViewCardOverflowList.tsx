import styled from '@emotion/styled';
import { type ReactNode } from 'react';
import { Chip } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';

type ViewCardOverflowListProps = {
  items: ReactNode[];
};

const StyledOverflowList = styled.span`
  align-items: center;
  display: flex;
  gap: ${() => themeCssVariables.spacing[1]};
  min-width: 0;

  & > :first-of-type {
    min-width: 0;
  }
`;

// Counted rather than fitted: a cell is too narrow to measure chips reliably before paint
export const ViewCardOverflowList = ({ items }: ViewCardOverflowListProps) => (
  <StyledOverflowList>
    {items[0]}
    {items.length > 1 && (
      <Chip clickable={false} variant="soft">{`+${items.length - 1}`}</Chip>
    )}
  </StyledOverflowList>
);
