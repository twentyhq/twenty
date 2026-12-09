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

const StyledHeader = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  height: ${themeCssVariables.spacing[10]};
  line-height: ${themeCssVariables.spacing[4]};
  padding: 0 ${themeCssVariables.spacing[2]} 0 ${themeCssVariables.spacing[3]};
`;

const StyledSeparator = styled.span`
  color: ${themeCssVariables.font.color.light};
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
  hasReply: boolean;
  onMinimize: () => void;
};

export const SettingsFormAiHeader = ({
  isRunning,
  hasReply,
  onMinimize,
}: SettingsFormAiHeaderProps) => {
  const { t } = useLingui();
  const { displayName } = useAiChatAssistantProfile();

  const shouldShowInvitation = !isRunning && !hasReply;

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
        {shouldShowInvitation && (
          <>
            <StyledSeparator aria-hidden>·</StyledSeparator>
            <Text render={<span />} size="md" color="tertiary" truncate>
              {t`Describe it, I'll fill it in`}
            </Text>
          </>
        )}
        {isRunning && (
          <ThinkingStepsStatus
            labelKey={THINKING_STEPS_THINKING_LABEL_KEY}
            label={t`Thinking`}
          />
        )}
      </StyledIdentity>
      <LightIconButton size="sm" aria-label={t`Minimize`} onClick={onMinimize}>
        <IconMinus />
      </LightIconButton>
    </StyledHeader>
  );
};
