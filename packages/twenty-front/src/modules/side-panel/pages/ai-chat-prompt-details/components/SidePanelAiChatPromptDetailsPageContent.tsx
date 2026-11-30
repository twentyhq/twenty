import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useNavigate } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { IconArrowUpRight } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { getAgentTriggerRecordLogEvent } from '@/ai-chat/messages/utils/getAgentTriggerRecordLogEvent';
import { getAiChatAgentTriggerPromptDetails } from '@/ai-chat/messages/utils/getAiChatAgentTriggerPromptDetails';
import { getAiChatMessageText } from '@/ai-chat/messages/utils/getAiChatMessageText';
import { aiChatThreadMessageFamilySelector } from '@/ai-chat/states/selectors/aiChatThreadMessageFamilySelector';
import { ChatReferenceChip } from '@/ai-chat/message-content/components/ChatReferenceChip';
import { LogConsoleRecordChangeFields } from '@/log-console/components/LogConsoleRecordChangeFields';
import { getLogConsoleRecordChangeFieldDiffs } from '@/log-console/utils/getLogConsoleRecordChangeFieldDiffs';
import { objectMetadataItemsByNameSingularMapSelector } from '@/object-metadata/states/objectMetadataItemsByNameSingularMapSelector';
import { CORE_AGENT_SHOW_PAGE_TABS } from '@/object-core/agents/constants/CoreAgentShowPageTabs';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { DetailFieldRow } from '@/ui/layout/details/components/DetailFieldRow';
import { DetailMessageCard } from '@/ui/layout/details/components/DetailMessageCard';
import { SidePanelFooter } from '@/ui/layout/side-panel/components/SidePanelFooter';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { splitWorkflowTriggerEventName } from '@/workflow/utils/splitWorkflowTriggerEventName';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const StyledListContainer = styled.div`
  flex: 1;
  min-height: 0;
`;

const StyledRecordChanges = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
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
  const navigate = useNavigate();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { getIcon } = useIcons();
  const objectMetadataItemsByNameSingularMap = useAtomStateValue(
    objectMetadataItemsByNameSingularMapSelector,
  );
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

  const isDatabaseEvent = triggerDetails.type === 'DATABASE_EVENT';
  const records = isDatabaseEvent ? triggerDetails.records : [];
  const eventAction = isDatabaseEvent
    ? splitWorkflowTriggerEventName(triggerDetails.eventName).event
    : undefined;
  const objectMetadataItem = isDatabaseEvent
    ? objectMetadataItemsByNameSingularMap.get(
        triggerDetails.objectNameSingular,
      )
    : undefined;
  const recordChanges = !isDefined(objectMetadataItem)
    ? []
    : records.flatMap((record) => {
        const logEvent = getAgentTriggerRecordLogEvent({
          eventAction,
          hasDiff: isDefined(record.diff),
        });

        if (!isDefined(logEvent)) {
          return [];
        }

        const { before, after, diff } = record;
        const entry = { event: logEvent, properties: { before, after, diff } };
        const hasVisibleChanges = isNonEmptyArray(
          getLogConsoleRecordChangeFieldDiffs({ entry, objectMetadataItem }),
        );

        return hasVisibleChanges ? [{ record, entry }] : [];
      });

  const handleEditTrigger = () => {
    closeSidePanelMenu();
    navigate({
      pathname: getAppPath(AppPath.AgentShowPage, {
        agentId: triggerDetails.agentId,
      }),
      hash: `#${CORE_AGENT_SHOW_PAGE_TABS.TAB_IDS.SETTINGS}`,
    });
  };

  return (
    <StyledContainer>
      <StyledListContainer>
        <SidePanelList selectableItemIds={[]}>
          <StyledContent>
            {isDefined(objectMetadataItem) &&
              isNonEmptyArray(recordChanges) && (
                <StyledRecordChanges>
                  {recordChanges.map(
                    ({ record: { recordId, displayName }, entry }, index) => (
                      <LogConsoleRecordChangeFields
                        key={recordId}
                        entry={entry}
                        objectMetadataItem={objectMetadataItem}
                        isTitleShown={
                          index === 0 ||
                          recordChanges[index - 1].entry.event !== entry.event
                        }
                        leadingRow={
                          <DetailFieldRow
                            Icon={getIcon(objectMetadataItem.icon)}
                            label={objectMetadataItem.labelSingular}
                          >
                            <ChatReferenceChip
                              reference={{
                                kind: 'record',
                                objectNameSingular:
                                  objectMetadataItem.nameSingular,
                                recordId,
                                displayName,
                              }}
                            />
                          </DetailFieldRow>
                        }
                        shouldShowPreviousValues
                      />
                    ),
                  )}
                </StyledRecordChanges>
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
      <SidePanelFooter
        actions={[
          <Button
            key="edit-trigger"
            size="sm"
            variant="outline"
            startIcon={<IconArrowUpRight />}
            onClick={handleEditTrigger}
          >{t`Edit trigger`}</Button>,
        ]}
      />
    </StyledContainer>
  );
};
