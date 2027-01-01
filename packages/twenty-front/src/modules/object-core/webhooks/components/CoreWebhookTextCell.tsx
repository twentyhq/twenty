import { styled } from '@linaria/react';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  min-width: 0;
  overflow: hidden;
`;

type CoreWebhookTextCellProps = {
  text: string;
};

export const CoreWebhookTextCell = ({ text }: CoreWebhookTextCellProps) => (
  <StyledContainer>
    <OverflowingTextWithTooltip text={text} />
  </StyledContainer>
);
