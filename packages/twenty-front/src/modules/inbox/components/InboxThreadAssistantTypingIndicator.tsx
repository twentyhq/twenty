import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { ThinkingOrbitLoaderIcon } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { ShimmeringText } from '@/ai-chat/components/ShimmeringText';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';

const StyledContainer = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledLoaderIconContainer = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  flex-shrink: 0;

  @media (prefers-reduced-motion: reduce) {
    display: none;
  }
`;

const StyledLabelContainer = styled.div`
  min-width: 0;
`;

const StyledLabel = styled.div`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const InboxThreadAssistantTypingIndicator = () => {
  const { t } = useLingui();
  const theme = useTheme();
  const { displayName: assistantDisplayName } = useAiChatAssistantProfile();

  return (
    <StyledContainer>
      <StyledLoaderIconContainer>
        <ThinkingOrbitLoaderIcon size={theme.icon.size.sm} />
      </StyledLoaderIconContainer>
      <StyledLabelContainer>
        <ShimmeringText>
          <StyledLabel>{t`${assistantDisplayName} is typing`}</StyledLabel>
        </ShimmeringText>
      </StyledLabelContainer>
    </StyledContainer>
  );
};
