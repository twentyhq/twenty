import { styled } from '@linaria/react';
import { Badge } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledCount = styled.span`
  display: flex;
  padding-right: calc(${themeCssVariables.spacing[1]} - 1px);
`;

type NavigationDrawerInboxCountBadgeProps = {
  count: number;
  isNeedingYou?: boolean;
};

export const NavigationDrawerInboxCountBadge = ({
  count,
  isNeedingYou = false,
}: NavigationDrawerInboxCountBadgeProps) => (
  <StyledCount>
    <Badge color={isNeedingYou ? 'red' : undefined}>{count}</Badge>
  </StyledCount>
);
