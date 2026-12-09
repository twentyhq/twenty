import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatAssistantAvatar } from '@/ai-chat/components/AiChatAssistantAvatar';

const StyledLauncher = styled.button`
  background: none;
  border: none;
  border-radius: ${themeCssVariables.border.radius.rounded};
  cursor: pointer;
  display: flex;
  filter: drop-shadow(0 2px 4px ${themeCssVariables.boxShadow.color})
    drop-shadow(0 4px 12px ${themeCssVariables.boxShadow.color});
  padding: 0;
  pointer-events: auto;

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 2px;
  }
`;

type SettingsFormAiLauncherProps = {
  isRunning: boolean;
  shouldFocus: boolean;
  onOpen: () => void;
};

export const SettingsFormAiLauncher = ({
  isRunning,
  shouldFocus,
  onOpen,
}: SettingsFormAiLauncherProps) => {
  const { t } = useLingui();

  return (
    <StyledLauncher
      type="button"
      autoFocus={shouldFocus}
      aria-label={t`Open the form assistant`}
      onClick={onOpen}
    >
      <AiChatAssistantAvatar
        size={40}
        activity={isRunning ? 'busy' : 'idle'}
        followsPointer
      />
    </StyledLauncher>
  );
};
