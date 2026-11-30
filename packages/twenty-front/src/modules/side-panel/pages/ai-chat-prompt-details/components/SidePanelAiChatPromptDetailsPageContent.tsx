import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { getAiChatAgentTriggerPromptDetails } from '@/ai-chat/messages/utils/getAiChatAgentTriggerPromptDetails';
import { getAiChatMessageText } from '@/ai-chat/messages/utils/getAiChatMessageText';
import { aiChatThreadMessageFamilySelector } from '@/ai-chat/states/selectors/aiChatThreadMessageFamilySelector';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { SidePanelAiChatPromptDetailsEditTriggerFooter } from '@/side-panel/pages/ai-chat-prompt-details/components/SidePanelAiChatPromptDetailsEditTriggerFooter';
import { SidePanelAiChatPromptDetailsRecordChanges } from '@/side-panel/pages/ai-chat-prompt-details/components/SidePanelAiChatPromptDetailsRecordChanges';
import { DetailMessageCard } from '@/ui/layout/details/components/DetailMessageCard';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const StyledListContainer = styled.div`
  flex: 1;
  min-height: 0;
`;

const StyledContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[6]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[1]}
    ${themeCssVariables.spacing[3]};
`;

type SidePanelAiChatPromptDetailsPageContentProps = {
  threadId: string;
  messageId: string;
};

export const SidePanelAiChatPromptDetailsPageContent = ({
  threadId,
  messageId,
}: SidePanelAiChatPromptDetailsPageContentProps) => {
  const { t } = useLingui();
  const aiChatMessage = useAtomFamilySelectorValue(
    aiChatThreadMessageFamilySelector,
    { threadId, messageId },
  );

  if (!isDefined(aiChatMessage)) {
    return null;
  }

  const triggerDetails = getAiChatAgentTriggerPromptDetails(aiChatMessage);

  if (!isDefined(triggerDetails)) {
    return (
      <SidePanelList selectableItemIds={[]}>
        <StyledContent>
          <DetailMessageCard
            title={t`Prompt`}
            message={getAiChatMessageText(aiChatMessage)}
          />
        </StyledContent>
      </SidePanelList>
    );
  }

  // the trigger runner sends its prompt as the agent's application
  const agentApplicationId = aiChatMessage.metadata?.senderApplicationId;

  return (
    <StyledContainer>
      <StyledListContainer>
        <SidePanelList selectableItemIds={[]}>
          <StyledContent>
            {triggerDetails.type === 'DATABASE_EVENT' && (
              <SidePanelAiChatPromptDetailsRecordChanges
                eventName={triggerDetails.eventName}
                objectNameSingular={triggerDetails.objectNameSingular}
                records={triggerDetails.records}
              />
            )}
            {isNonEmptyString(triggerDetails.instructions) && (
              <DetailMessageCard
                title={t`Instructions`}
                message={triggerDetails.instructions}
              />
            )}
          </StyledContent>
        </SidePanelList>
      </StyledListContainer>
      <SidePanelAiChatPromptDetailsEditTriggerFooter
        agentId={triggerDetails.agentId}
        agentApplicationId={agentApplicationId}
      />
    </StyledContainer>
  );
};
