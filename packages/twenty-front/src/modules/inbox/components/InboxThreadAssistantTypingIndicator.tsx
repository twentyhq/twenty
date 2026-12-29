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

const StyledLoaderIcon = styled(ThinkingOrbitLoaderIcon)`
  color: ${themeCssVariables.font.color.tertiary};
  flex-shrink: 0;

  @media (prefers-reduced-motion: reduce) {
    display: none;
  }
`;

const StyledLabel = styled(ShimmeringText)`
  min-width: 0;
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
      <StyledLoaderIcon size={theme.icon.size.sm} />
      <StyledLabel>{t`${assistantDisplayName} is typing`}</StyledLabel>
    </StyledContainer>
  );
};
