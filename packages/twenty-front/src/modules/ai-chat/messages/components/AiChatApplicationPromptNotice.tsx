import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { useLingui } from '@lingui/react/macro';
import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconTerminal } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { AiChatApplicationPromptSentence } from '@/ai-chat/messages/components/AiChatApplicationPromptSentence';
import { getAiChatAgentTriggerPromptDetails } from '@/ai-chat/messages/utils/getAiChatAgentTriggerPromptDetails';
import { getAiChatMessageText } from '@/ai-chat/messages/utils/getAiChatMessageText';
import { useOpenAiChatPromptDetailsInSidePanel } from '@/side-panel/hooks/useOpenAiChatPromptDetailsInSidePanel';

const StyledNotice = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  column-gap: ${themeCssVariables.spacing[1]};
  display: grid;
  font-size: ${themeCssVariables.font.size.sm};
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
`;

const StyledSentence = styled.span`
  align-items: center;
  display: inline-flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[1]};
  grid-column: 2;
  justify-content: center;
`;

const StyledAction = styled.div`
  display: flex;
  grid-column: 3;
  justify-self: start;
  opacity: 0;
  transition: opacity calc(${themeCssVariables.animation.duration.fast} * 1s)
    ease-in-out;

  [data-application-prompt-notice]:hover &,
  [data-application-prompt-notice]:focus-within & {
    opacity: 1;
  }
`;

type AiChatApplicationPromptNoticeProps = {
  message: ExtendedUIMessage;
};

export const AiChatApplicationPromptNotice = ({
  message,
}: AiChatApplicationPromptNoticeProps) => {
  const { t } = useLingui();
  const { threadId } = useAiChatInstanceOrThrow();
  const { openAiChatPromptDetailsInSidePanel } =
    useOpenAiChatPromptDetailsInSidePanel();
  const triggerDetails = getAiChatAgentTriggerPromptDetails(message);
  const hasDetails =
    isDefined(triggerDetails) ||
    isNonEmptyString(getAiChatMessageText(message));
  const showDetailsLabel = t`Show details`;

  return (
    <StyledNotice
      data-application-prompt-notice
      data-agent-chat-message-id={message.id}
    >
      <StyledSentence>
        <AiChatApplicationPromptSentence triggerDetails={triggerDetails} />
      </StyledSentence>
      {hasDetails && (
        <StyledAction>
          <LightIconButton
            size="xs"
            aria-label={showDetailsLabel}
            tooltip={showDetailsLabel}
            onClick={() =>
              openAiChatPromptDetailsInSidePanel({
                threadId,
                messageId: message.id,
                title: isDefined(triggerDetails) ? t`Trigger` : t`Prompt`,
                Icon: IconTerminal,
              })
            }
          >
            <IconTerminal />
          </LightIconButton>
        </StyledAction>
      )}
    </StyledNotice>
  );
};
