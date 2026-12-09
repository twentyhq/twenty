import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { SettingsFormAiComposer } from '@/settings-form-ai/components/SettingsFormAiComposer';
import { SettingsFormAiEffect } from '@/settings-form-ai/components/SettingsFormAiEffect';
import { SettingsFormAiReplyCard } from '@/settings-form-ai/components/SettingsFormAiReplyCard';
import { SETTINGS_FORM_AI_EXPANDED_WIDTH } from '@/settings-form-ai/constants/SettingsFormAiExpandedWidth';
import { SETTINGS_FORM_AI_Z_INDEX } from '@/settings-form-ai/constants/SettingsFormAiZIndex';
import { useSettingsFormAi } from '@/settings-form-ai/hooks/useSettingsFormAi';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';

const StyledContainer = styled.div`
  align-items: center;
  bottom: ${themeCssVariables.spacing[8]};
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  left: 50%;
  max-width: calc(100% - 2 * ${themeCssVariables.spacing[4]});
  pointer-events: none;
  position: absolute;
  transform: translateX(-50%);
  width: ${SETTINGS_FORM_AI_EXPANDED_WIDTH};
  z-index: ${SETTINGS_FORM_AI_Z_INDEX};
`;

type SettingsFormAiPanelProps = {
  integration: SettingsFormAiIntegration;
};

export const SettingsFormAiPanel = ({
  integration,
}: SettingsFormAiPanelProps) => {
  const { reply, isRunning, sendMessage, stop, dismissReply } =
    useSettingsFormAi();

  const shouldShowReply =
    isDefined(reply) &&
    (isNonEmptyString(reply.text) ||
      isNonEmptyArray(reply.fieldUpdates) ||
      isDefined(reply.error) ||
      reply.isStopped);

  return (
    <StyledContainer>
      <SettingsFormAiEffect integration={integration} />
      {shouldShowReply && (
        <SettingsFormAiReplyCard reply={reply} onDismiss={dismissReply} />
      )}
      <SettingsFormAiComposer
        isRunning={isRunning}
        onSend={sendMessage}
        onStop={stop}
      />
    </StyledContainer>
  );
};
