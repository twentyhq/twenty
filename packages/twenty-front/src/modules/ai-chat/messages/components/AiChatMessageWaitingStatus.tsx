import { styled } from '@linaria/react';
import { Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledWaitingStatus = styled.span`
  align-items: center;
  display: inline-flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledSeparator = styled.span`
  color: ${themeCssVariables.font.color.light};
`;

type AiChatMessageWaitingStatusProps = {
  label: string;
};

export const AiChatMessageWaitingStatus = ({
  label,
}: AiChatMessageWaitingStatusProps) => (
  <StyledWaitingStatus>
    <StyledSeparator aria-hidden>·</StyledSeparator>
    <Text render={<span />} size="md" color="tertiary" truncate>
      {label}
    </Text>
  </StyledWaitingStatus>
);
