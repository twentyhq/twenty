import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledPagerChip = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.spacing[5]};
  box-shadow: 0 0 ${themeCssVariables.spacing[5]} 0
    ${themeCssVariables.boxShadow.color};
  corner-shape: round;
  display: flex;
  margin: ${themeCssVariables.spacing[3]} auto 0;
  padding: calc(${themeCssVariables.spacing[2]} - 1px);
  width: fit-content;
`;

type AiChatApprovalPagerChipProps = {
  children: ReactNode;
};

export const AiChatApprovalPagerChip = ({
  children,
}: AiChatApprovalPagerChipProps) => (
  <StyledPagerChip>{children}</StyledPagerChip>
);
