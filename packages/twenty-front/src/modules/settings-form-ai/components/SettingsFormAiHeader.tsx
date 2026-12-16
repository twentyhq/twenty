import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconMinus } from 'twenty-ui/icon';
import { Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatAssistantAvatar } from '@/ai-chat/components/AiChatAssistantAvatar';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { ThinkingStepsStatus } from '@/ai-chat/thinking-steps/components/ThinkingStepsStatus';
import { THINKING_STEPS_THINKING_LABEL_KEY } from '@/ai-chat/thinking-steps/constants/ThinkingStepsThinkingLabelKey';
import { SettingsFormAiStopButton } from '@/settings-form-ai/components/SettingsFormAiStopButton';

const StyledHeader = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  height: ${themeCssVariables.spacing[10]};
  line-height: ${themeCssVariables.spacing[4]};
  padding: 0 ${themeCssVariables.spacing[2]} 0 ${themeCssVariables.spacing[3]};
`;

const StyledIdentity = styled.div`
  align-items: center;
  display: flex;
  flex: 1;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

type SettingsFormAiHeaderProps = {
  isRunning: boolean;
  onMinimize: () => void;
  onStop: () => void;
};

export const SettingsFormAiHeader = ({
  isRunning,
  onMinimize,
  onStop,
}: SettingsFormAiHeaderProps) => {
  const { t } = useLingui();
  const { displayName } = useAiChatAssistantProfile();

  return (
    <StyledHeader>
      <AiChatAssistantAvatar
        size={16}
        activity={isRunning ? 'busy' : 'static'}
      />
      <StyledIdentity role="status">
        <Text
          render={<span />}
          size="md"
          color="primary"
          weight="semibold"
          truncate
        >
          {displayName}
        </Text>
        {isRunning && (
          <ThinkingStepsStatus
            labelKey={THINKING_STEPS_THINKING_LABEL_KEY}
            label={t`Thinking`}
          />
        )}
      </StyledIdentity>
      {isRunning ? (
        <SettingsFormAiStopButton onStop={onStop} />
      ) : (
        <LightIconButton
          size="sm"
          aria-label={t`Minimize`}
          tooltip={t`Minimize`}
          onClick={onMinimize}
        >
          <IconMinus />
        </LightIconButton>
      )}
    </StyledHeader>
  );
};
